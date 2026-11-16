import { Response } from 'express';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest } from '../types/auth.ts';
import { Address, CreateAddressDTO, UpdateAddressDTO } from '../types/store.ts';

// In-memory fallback addresses for offline development mode
export const fallbackAddresses = new Map<string, Address[]>();

let nextAddressId = 1;
let addressColumnsEnsured = false;

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

const ensureAddressColumns = async (): Promise<void> => {
  if (addressColumnsEnsured || isDbPlaceholder()) return;
  try {
    await pool.query(`
      ALTER TABLE addresses ADD COLUMN IF NOT EXISTS street_address TEXT;
      ALTER TABLE addresses ADD COLUMN IF NOT EXISTS house_apartment TEXT;
      ALTER TABLE addresses ADD COLUMN IF NOT EXISTS landmark TEXT;
      ALTER TABLE addresses ADD COLUMN IF NOT EXISTS province VARCHAR(100);
      ALTER TABLE addresses ADD COLUMN IF NOT EXISTS is_default BOOLEAN DEFAULT false;
    `);
    addressColumnsEnsured = true;
  } catch (err: any) {
    console.warn('⚠️ Ensure address columns notice:', err.message);
  }
};

const normVal = (val: any): string => (val ?? '').toString().trim().toLowerCase();

const composeCombinedAddress = (
  streetAddress: string,
  houseApartment: string,
  landmark: string,
  rawAddress: string
): string => {
  const parts = [streetAddress, houseApartment, landmark ? `Near ${landmark}` : '']
    .map((p) => (p || '').trim())
    .filter(Boolean);
  if (parts.length > 0) return parts.join(', ');
  return (rawAddress || '').trim();
};

const normalizeAddressRecord = (row: any): Address => {
  const isDefault = Boolean(row.is_primary ?? row.is_default);
  return {
    ...row,
    street_address: row.street_address ?? row.address ?? null,
    house_apartment: row.house_apartment ?? null,
    landmark: row.landmark ?? null,
    province: row.province ?? null,
    is_primary: isDefault,
    is_default: isDefault,
  };
};

const isExactDuplicateAddress = (existing: any, incoming: {
  full_name: string;
  phone: string;
  street_address: string;
  house_apartment: string;
  landmark: string;
  city: string;
  province: string;
  postal_code: string;
}): boolean => {
  const existingStreet = normVal(existing.street_address || existing.address);
  const incomingStreet = normVal(incoming.street_address);
  return (
    normVal(existing.full_name) === normVal(incoming.full_name) &&
    normVal(existing.phone) === normVal(incoming.phone) &&
    existingStreet === incomingStreet &&
    normVal(existing.house_apartment) === normVal(incoming.house_apartment) &&
    normVal(existing.landmark) === normVal(incoming.landmark) &&
    normVal(existing.city) === normVal(incoming.city) &&
    normVal(existing.province) === normVal(incoming.province) &&
    normVal(existing.postal_code) === normVal(incoming.postal_code)
  );
};

/**
 * GET /api/addresses
 * Protected: Fetch all shipping addresses for authenticated user, primary address first.
 */
export const getAddresses = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    if (!isDbPlaceholder()) {
      await ensureAddressColumns();
      const query = `
        SELECT id, user_id, full_name, phone, address, street_address, house_apartment, landmark,
               city, province, postal_code, country, special_instructions,
               COALESCE(is_primary, is_default, false) AS is_primary,
               COALESCE(is_default, is_primary, false) AS is_default,
               created_at, updated_at
        FROM addresses
        WHERE user_id = $1
        ORDER BY COALESCE(is_primary, is_default, false) DESC, created_at DESC
      `;

      const result = await pool.query(query, [userId]);

      res.status(200).json({
        success: true,
        data: result.rows.map(normalizeAddressRecord),
      });
    } else {
      // In-memory fallback
      const userAddresses = (fallbackAddresses.get(userId) || []).map(normalizeAddressRecord);
      userAddresses.sort((a, b) => {
        if (a.is_primary === b.is_primary) {
          return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        }
        return a.is_primary ? -1 : 1;
      });

      res.status(200).json({
        success: true,
        data: userAddresses,
      });
    }
  } catch (error: any) {
    console.error('❌ Error in getAddresses:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve addresses. Internal server error.',
    });
  }
};

/**
 * POST /api/addresses
 * Protected: Create a new shipping address.
 * Supports full-field deduplication when `deduplicate: true` is supplied.
 */
export const addAddress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const body: CreateAddressDTO = req.body || {};
    const fullName = (body.full_name ?? body.fullName ?? '').toString().trim();
    const phoneVal = (body.phone ?? '').toString().trim();
    const streetAddressVal = (body.street_address ?? body.streetAddress ?? body.address ?? '').toString().trim();
    const houseApartmentVal = (body.house_apartment ?? body.houseApartment ?? '').toString().trim();
    const landmarkVal = (body.landmark ?? '').toString().trim();
    const cityVal = (body.city ?? '').toString().trim();
    const provinceVal = (body.province ?? '').toString().trim();
    const postalCodeVal = (body.postal_code ?? body.postalCode ?? '').toString().trim();
    const countryVal = (body.country ?? 'Pakistan').toString().trim() || 'Pakistan';
    const specialInstructionsVal = (body.special_instructions ?? body.specialInstructions ?? '').toString().trim();
    const combinedAddress = composeCombinedAddress(
      streetAddressVal,
      houseApartmentVal,
      landmarkVal,
      (body.address ?? '').toString().trim()
    );
    const primaryFlag = Boolean(body.is_primary ?? body.is_default ?? body.isDefault);
    const shouldDeduplicate = Boolean(body.deduplicate);

    // Validation
    if (!fullName || !phoneVal || !combinedAddress || !cityVal) {
      res.status(400).json({
        success: false,
        message: 'Full name, phone, street address, and city are required fields.',
      });
      return;
    }

    const incomingCompare = {
      full_name: fullName,
      phone: phoneVal,
      street_address: streetAddressVal || combinedAddress,
      house_apartment: houseApartmentVal,
      landmark: landmarkVal,
      city: cityVal,
      province: provinceVal,
      postal_code: postalCodeVal,
    };

    if (!isDbPlaceholder()) {
      await ensureAddressColumns();
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const existingRes = await client.query(
          `SELECT id, user_id, full_name, phone, address, street_address, house_apartment, landmark,
                  city, province, postal_code, country, special_instructions,
                  COALESCE(is_primary, is_default, false) AS is_primary,
                  COALESCE(is_default, is_primary, false) AS is_default,
                  created_at, updated_at
           FROM addresses
           WHERE user_id = $1`,
          [userId]
        );

        if (shouldDeduplicate) {
          const exactMatch = existingRes.rows.find((row) => isExactDuplicateAddress(row, incomingCompare));
          if (exactMatch) {
            await client.query('COMMIT');
            res.status(200).json({
              success: true,
              deduplicated: true,
              message: 'Exact address already exists in your address book.',
              data: normalizeAddressRecord(exactMatch),
            });
            return;
          }
        }

        const count = existingRes.rows.length;
        const shouldBePrimary = primaryFlag || count === 0;

        if (shouldBePrimary) {
          await client.query(
            'UPDATE addresses SET is_primary = false, is_default = false WHERE user_id = $1',
            [userId]
          );
        }

        const insertQuery = `
          INSERT INTO addresses (
            user_id, full_name, phone, address, street_address, house_apartment, landmark,
            city, province, postal_code, country, special_instructions, is_primary, is_default
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $13
          ) RETURNING *
        `;

        const insertResult = await client.query(insertQuery, [
          userId,
          fullName,
          phoneVal,
          combinedAddress,
          streetAddressVal || combinedAddress,
          houseApartmentVal || null,
          landmarkVal || null,
          cityVal,
          provinceVal || null,
          postalCodeVal || null,
          countryVal,
          specialInstructionsVal || null,
          shouldBePrimary,
        ]);

        await client.query('COMMIT');

        res.status(201).json({
          success: true,
          message: 'Shipping address added successfully.',
          data: normalizeAddressRecord(insertResult.rows[0]),
        });
      } catch (err: any) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } else {
      // In-memory fallback
      const userAddresses = fallbackAddresses.get(userId) || [];

      if (shouldDeduplicate) {
        const exactMatch = userAddresses.find((row) => isExactDuplicateAddress(row, incomingCompare));
        if (exactMatch) {
          res.status(200).json({
            success: true,
            deduplicated: true,
            message: 'Exact address already exists in your address book.',
            data: normalizeAddressRecord(exactMatch),
          });
          return;
        }
      }

      const shouldBePrimary = primaryFlag || userAddresses.length === 0;

      if (shouldBePrimary) {
        userAddresses.forEach((addr) => {
          addr.is_primary = false;
          addr.is_default = false;
        });
      }

      const newAddress: Address = {
        id: nextAddressId++,
        user_id: userId,
        full_name: fullName,
        phone: phoneVal,
        address: combinedAddress,
        street_address: streetAddressVal || combinedAddress,
        house_apartment: houseApartmentVal || null,
        landmark: landmarkVal || null,
        city: cityVal,
        province: provinceVal || null,
        postal_code: postalCodeVal || null,
        country: countryVal,
        special_instructions: specialInstructionsVal || null,
        is_primary: shouldBePrimary,
        is_default: shouldBePrimary,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      userAddresses.push(newAddress);
      fallbackAddresses.set(userId, userAddresses);

      res.status(201).json({
        success: true,
        message: 'Shipping address added successfully.',
        data: normalizeAddressRecord(newAddress),
      });
    }
  } catch (error: any) {
    console.error('❌ Error in addAddress:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add shipping address. Internal server error.',
    });
  }
};

/**
 * PUT /api/addresses/:id
 * Protected: Update an existing address belonging to authenticated user.
 */
export const updateAddress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const addressId = parseInt(req.params.id, 10);
    if (isNaN(addressId) || addressId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid address ID provided.' });
      return;
    }

    const body: UpdateAddressDTO = req.body || {};
    const fullName = body.full_name ?? body.fullName;
    const phoneVal = body.phone;
    const streetAddressVal = body.street_address ?? body.streetAddress;
    const houseApartmentVal = body.house_apartment ?? body.houseApartment;
    const landmarkVal = body.landmark;
    const cityVal = body.city;
    const provinceVal = body.province;
    const postalCodeVal = body.postal_code ?? body.postalCode;
    const countryVal = body.country;
    const specialInstructionsVal = body.special_instructions ?? body.specialInstructions;
    const rawPrimary = body.is_primary ?? body.is_default ?? body.isDefault;

    if (!isDbPlaceholder()) {
      await ensureAddressColumns();
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const checkResult = await client.query(
          'SELECT * FROM addresses WHERE id = $1 AND user_id = $2',
          [addressId, userId]
        );

        if (checkResult.rows.length === 0) {
          await client.query('ROLLBACK');
          res.status(404).json({ success: false, message: 'Address not found.' });
          return;
        }

        const current = checkResult.rows[0];

        if (rawPrimary === true) {
          await client.query(
            'UPDATE addresses SET is_primary = false, is_default = false WHERE user_id = $1 AND id != $2',
            [userId, addressId]
          );
        }

        const nextStreet = streetAddressVal !== undefined
          ? streetAddressVal.trim()
          : (body.address !== undefined ? body.address.trim() : (current.street_address ?? current.address ?? ''));
        const nextHouse = houseApartmentVal !== undefined ? houseApartmentVal.trim() : (current.house_apartment ?? '');
        const nextLandmark = landmarkVal !== undefined ? landmarkVal.trim() : (current.landmark ?? '');
        const nextCombined = body.address !== undefined && streetAddressVal === undefined
          ? body.address.trim()
          : composeCombinedAddress(nextStreet, nextHouse, nextLandmark, current.address || '');

        const nextPrimary = rawPrimary !== undefined ? Boolean(rawPrimary) : Boolean(current.is_primary ?? current.is_default);

        const updateQuery = `
          UPDATE addresses
          SET full_name = $1,
              phone = $2,
              address = $3,
              street_address = $4,
              house_apartment = $5,
              landmark = $6,
              city = $7,
              province = $8,
              postal_code = $9,
              country = $10,
              special_instructions = $11,
              is_primary = $12,
              is_default = $12,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = $13 AND user_id = $14
          RETURNING *
        `;

        const updateResult = await client.query(updateQuery, [
          fullName !== undefined ? fullName.trim() : current.full_name,
          phoneVal !== undefined ? phoneVal.trim() : current.phone,
          nextCombined,
          nextStreet || nextCombined,
          nextHouse || null,
          nextLandmark || null,
          cityVal !== undefined ? cityVal.trim() : current.city,
          provinceVal !== undefined ? (provinceVal ? provinceVal.trim() : null) : current.province,
          postalCodeVal !== undefined ? (postalCodeVal ? postalCodeVal.trim() : null) : current.postal_code,
          countryVal !== undefined ? (countryVal.trim() || 'Pakistan') : current.country,
          specialInstructionsVal !== undefined ? (specialInstructionsVal ? specialInstructionsVal.trim() : null) : current.special_instructions,
          nextPrimary,
          addressId,
          userId,
        ]);

        await client.query('COMMIT');

        res.status(200).json({
          success: true,
          message: 'Shipping address updated successfully.',
          data: normalizeAddressRecord(updateResult.rows[0]),
        });
      } catch (err: any) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } else {
      // In-memory fallback
      const userAddresses = fallbackAddresses.get(userId) || [];
      const addrIndex = userAddresses.findIndex((a) => a.id === addressId);

      if (addrIndex === -1) {
        res.status(404).json({ success: false, message: 'Address not found.' });
        return;
      }

      if (rawPrimary === true) {
        userAddresses.forEach((a) => {
          a.is_primary = false;
          a.is_default = false;
        });
      }

      const current = userAddresses[addrIndex];
      const nextStreet = streetAddressVal !== undefined
        ? streetAddressVal.trim()
        : (body.address !== undefined ? body.address.trim() : (current.street_address ?? current.address ?? ''));
      const nextHouse = houseApartmentVal !== undefined ? houseApartmentVal.trim() : (current.house_apartment ?? '');
      const nextLandmark = landmarkVal !== undefined ? landmarkVal.trim() : (current.landmark ?? '');
      const nextCombined = body.address !== undefined && streetAddressVal === undefined
        ? body.address.trim()
        : composeCombinedAddress(nextStreet, nextHouse, nextLandmark, current.address || '');
      const nextPrimary = rawPrimary !== undefined ? Boolean(rawPrimary) : Boolean(current.is_primary);

      const updated: Address = {
        ...current,
        full_name: fullName !== undefined ? fullName.trim() : current.full_name,
        phone: phoneVal !== undefined ? phoneVal.trim() : current.phone,
        address: nextCombined,
        street_address: nextStreet || nextCombined,
        house_apartment: nextHouse || null,
        landmark: nextLandmark || null,
        city: cityVal !== undefined ? cityVal.trim() : current.city,
        province: provinceVal !== undefined ? (provinceVal ? provinceVal.trim() : null) : current.province,
        postal_code: postalCodeVal !== undefined ? (postalCodeVal ? postalCodeVal.trim() : null) : current.postal_code,
        country: countryVal !== undefined ? (countryVal.trim() || 'Pakistan') : current.country,
        special_instructions: specialInstructionsVal !== undefined ? (specialInstructionsVal ? specialInstructionsVal.trim() : null) : current.special_instructions,
        is_primary: nextPrimary,
        is_default: nextPrimary,
        updated_at: new Date().toISOString(),
      };

      userAddresses[addrIndex] = updated;

      res.status(200).json({
        success: true,
        message: 'Shipping address updated successfully.',
        data: normalizeAddressRecord(updated),
      });
    }
  } catch (error: any) {
    console.error('❌ Error in updateAddress:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update shipping address. Internal server error.',
    });
  }
};

/**
 * DELETE /api/addresses/:id
 * Protected: Delete shipping address. If deleted address was primary, sets another address as primary.
 */
export const deleteAddress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const addressId = parseInt(req.params.id, 10);
    if (isNaN(addressId) || addressId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid address ID provided.' });
      return;
    }

    if (!isDbPlaceholder()) {
      await ensureAddressColumns();
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const checkRes = await client.query(
          'SELECT COALESCE(is_primary, is_default, false) AS is_primary FROM addresses WHERE id = $1 AND user_id = $2',
          [addressId, userId]
        );

        if (checkRes.rows.length === 0) {
          await client.query('ROLLBACK');
          res.status(404).json({ success: false, message: 'Address not found.' });
          return;
        }

        const wasPrimary = Boolean(checkRes.rows[0].is_primary);

        await client.query('DELETE FROM addresses WHERE id = $1 AND user_id = $2', [addressId, userId]);

        if (wasPrimary) {
          await client.query(`
            UPDATE addresses
            SET is_primary = true, is_default = true
            WHERE id = (
              SELECT id FROM addresses WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1
            )
          `, [userId]);
        }

        await client.query('COMMIT');

        res.status(200).json({
          success: true,
          message: 'Shipping address deleted successfully.',
        });
      } catch (err: any) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } else {
      const userAddresses = fallbackAddresses.get(userId) || [];
      const addrIndex = userAddresses.findIndex((a) => a.id === addressId);

      if (addrIndex === -1) {
        res.status(404).json({ success: false, message: 'Address not found.' });
        return;
      }

      const wasPrimary = Boolean(userAddresses[addrIndex].is_primary);
      userAddresses.splice(addrIndex, 1);

      if (wasPrimary && userAddresses.length > 0) {
        userAddresses[0].is_primary = true;
        userAddresses[0].is_default = true;
      }

      res.status(200).json({
        success: true,
        message: 'Shipping address deleted successfully.',
      });
    }
  } catch (error: any) {
    console.error('❌ Error in deleteAddress:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete shipping address. Internal server error.',
    });
  }
};
