import { Response } from 'express';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest } from '../types/auth.ts';
import { Address, CreateAddressDTO, UpdateAddressDTO } from '../types/store.ts';

// In-memory fallback addresses for offline development mode
export const fallbackAddresses = new Map<string, Address[]>();

let nextAddressId = 1;

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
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
      const query = `
        SELECT id, user_id, full_name, phone, address, city, postal_code, country,
               special_instructions, is_primary, created_at, updated_at
        FROM addresses
        WHERE user_id = $1
        ORDER BY is_primary DESC, created_at DESC
      `;

      const result = await pool.query(query, [userId]);

      res.status(200).json({
        success: true,
        data: result.rows,
      });
    } else {
      // In-memory fallback
      const userAddresses = fallbackAddresses.get(userId) || [];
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
 * If is_primary is true, sets is_primary = false for all other addresses of this user.
 */
export const addAddress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const {
      full_name,
      phone,
      address,
      city,
      postal_code,
      country,
      special_instructions,
      is_primary,
    }: CreateAddressDTO = req.body;

    // Validation
    if (!full_name || !phone || !address || !city) {
      res.status(400).json({
        success: false,
        message: 'Full name, phone, address, and city are required fields.',
      });
      return;
    }

    const primaryFlag = Boolean(is_primary);

    if (!isDbPlaceholder()) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // Check if user already has addresses
        const existingCountRes = await client.query(
          'SELECT COUNT(*)::int AS count FROM addresses WHERE user_id = $1',
          [userId]
        );
        const count = existingCountRes.rows[0].count;

        // Auto-make primary if first address
        const shouldBePrimary = primaryFlag || count === 0;

        // If primary, set all other user addresses to false
        if (shouldBePrimary) {
          await client.query('UPDATE addresses SET is_primary = false WHERE user_id = $1', [userId]);
        }

        const insertQuery = `
          INSERT INTO addresses (
            user_id, full_name, phone, address, city, postal_code, country,
            special_instructions, is_primary
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9
          ) RETURNING *
        `;

        const insertResult = await client.query(insertQuery, [
          userId,
          full_name.trim(),
          phone.trim(),
          address.trim(),
          city.trim(),
          postal_code ? postal_code.trim() : null,
          country && country.trim() ? country.trim() : 'Pakistan',
          special_instructions ? special_instructions.trim() : null,
          shouldBePrimary,
        ]);

        await client.query('COMMIT');

        res.status(201).json({
          success: true,
          message: 'Shipping address added successfully.',
          data: insertResult.rows[0],
        });
      } catch (err: any) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } else {
      // In-memory fallback
      let userAddresses = fallbackAddresses.get(userId) || [];
      const shouldBePrimary = primaryFlag || userAddresses.length === 0;

      if (shouldBePrimary) {
        userAddresses.forEach((addr) => {
          addr.is_primary = false;
        });
      }

      const newAddress: Address = {
        id: nextAddressId++,
        user_id: userId,
        full_name: full_name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        postal_code: postal_code ? postal_code.trim() : null,
        country: country && country.trim() ? country.trim() : 'Pakistan',
        special_instructions: special_instructions ? special_instructions.trim() : null,
        is_primary: shouldBePrimary,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      userAddresses.push(newAddress);
      fallbackAddresses.set(userId, userAddresses);

      res.status(201).json({
        success: true,
        message: 'Shipping address added successfully.',
        data: newAddress,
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

    const {
      full_name,
      phone,
      address,
      city,
      postal_code,
      country,
      special_instructions,
      is_primary,
    }: UpdateAddressDTO = req.body;

    if (!isDbPlaceholder()) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // Check if address exists and belongs to user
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

        // If making primary, unmark other addresses
        if (is_primary === true) {
          await client.query(
            'UPDATE addresses SET is_primary = false WHERE user_id = $1 AND id != $2',
            [userId, addressId]
          );
        }

        const updateQuery = `
          UPDATE addresses
          SET full_name = COALESCE($1, full_name),
              phone = COALESCE($2, phone),
              address = COALESCE($3, address),
              city = COALESCE($4, city),
              postal_code = COALESCE($5, postal_code),
              country = COALESCE($6, country),
              special_instructions = COALESCE($7, special_instructions),
              is_primary = COALESCE($8, is_primary),
              updated_at = CURRENT_TIMESTAMP
          WHERE id = $9 AND user_id = $10
          RETURNING *
        `;

        const updateResult = await client.query(updateQuery, [
          full_name !== undefined ? full_name.trim() : null,
          phone !== undefined ? phone.trim() : null,
          address !== undefined ? address.trim() : null,
          city !== undefined ? city.trim() : null,
          postal_code !== undefined ? postal_code : null,
          country !== undefined ? country.trim() : null,
          special_instructions !== undefined ? special_instructions : null,
          is_primary !== undefined ? Boolean(is_primary) : null,
          addressId,
          userId,
        ]);

        await client.query('COMMIT');

        res.status(200).json({
          success: true,
          message: 'Shipping address updated successfully.',
          data: updateResult.rows[0],
        });
      } catch (err: any) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } else {
      // In-memory fallback
      let userAddresses = fallbackAddresses.get(userId) || [];
      const addrIndex = userAddresses.findIndex((a) => a.id === addressId);

      if (addrIndex === -1) {
        res.status(404).json({ success: false, message: 'Address not found.' });
        return;
      }

      if (is_primary === true) {
        userAddresses.forEach((a) => {
          a.is_primary = false;
        });
      }

      const current = userAddresses[addrIndex];
      const updated: Address = {
        ...current,
        full_name: full_name !== undefined ? full_name.trim() : current.full_name,
        phone: phone !== undefined ? phone.trim() : current.phone,
        address: address !== undefined ? address.trim() : current.address,
        city: city !== undefined ? city.trim() : current.city,
        postal_code: postal_code !== undefined ? postal_code : current.postal_code,
        country: country !== undefined ? country.trim() : current.country,
        special_instructions: special_instructions !== undefined ? special_instructions : current.special_instructions,
        is_primary: is_primary !== undefined ? Boolean(is_primary) : current.is_primary,
        updated_at: new Date().toISOString(),
      };

      userAddresses[addrIndex] = updated;

      res.status(200).json({
        success: true,
        message: 'Shipping address updated successfully.',
        data: updated,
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
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // Check if address belongs to user
        const checkRes = await client.query(
          'SELECT is_primary FROM addresses WHERE id = $1 AND user_id = $2',
          [addressId, userId]
        );

        if (checkRes.rows.length === 0) {
          await client.query('ROLLBACK');
          res.status(404).json({ success: false, message: 'Address not found.' });
          return;
        }

        const wasPrimary = Boolean(checkRes.rows[0].is_primary);

        // Delete address
        await client.query('DELETE FROM addresses WHERE id = $1 AND user_id = $2', [addressId, userId]);

        // If the deleted address was primary, set another remaining address as primary
        if (wasPrimary) {
          await client.query(`
            UPDATE addresses
            SET is_primary = true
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
      // In-memory fallback
      let userAddresses = fallbackAddresses.get(userId) || [];
      const addrIndex = userAddresses.findIndex((a) => a.id === addressId);

      if (addrIndex === -1) {
        res.status(404).json({ success: false, message: 'Address not found.' });
        return;
      }

      const wasPrimary = userAddresses[addrIndex].is_primary;
      userAddresses.splice(addrIndex, 1);

      if (wasPrimary && userAddresses.length > 0) {
        userAddresses[0].is_primary = true;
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
