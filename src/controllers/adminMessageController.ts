import { Response } from 'express';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest } from '../types/auth.ts';
import { fallbackMessages } from './messageController.ts';

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

/**
 * GET /api/admin/messages
 * Admin Only: Fetch contact form submissions ordered by created_at DESC with filtering (is_read, replied) and pagination.
 */
export const getAdminMessages = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string, 10) || 10));
    const offset = (page - 1) * limit;

    const isReadParam = req.query.is_read as string | undefined;
    const repliedParam = req.query.replied as string | undefined;
    const search = ((req.query.search || req.query.q || '') as string).trim();

    if (!isDbPlaceholder()) {
      const conditions: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      if (isReadParam !== undefined && isReadParam !== '') {
        const isReadBool = isReadParam === 'true' || isReadParam === '1';
        conditions.push(`is_read = $${paramIndex}`);
        values.push(isReadBool);
        paramIndex++;
      }

      if (repliedParam !== undefined && repliedParam !== '') {
        const repliedBool = repliedParam === 'true' || repliedParam === '1';
        conditions.push(`replied = $${paramIndex}`);
        values.push(repliedBool);
        paramIndex++;
      }

      if (search) {
        conditions.push(
          `(name ILIKE $${paramIndex} OR email ILIKE $${paramIndex} OR subject ILIKE $${paramIndex} OR message ILIKE $${paramIndex})`
        );
        values.push(`%${search}%`);
        paramIndex++;
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      // Count total matching messages
      const countQuery = `
        SELECT COUNT(*)::int AS total
        FROM public.messages
        ${whereClause}
      `;
      const countResult = await pool.query(countQuery, values);
      const total = countResult.rows[0]?.total || 0;

      // Fetch paginated messages ordered by created_at DESC
      const messagesQuery = `
        SELECT id, name, email, phone, subject, message, is_read, replied, created_at
        FROM public.messages
        ${whereClause}
        ORDER BY created_at DESC
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;

      const result = await pool.query(messagesQuery, [...values, limit, offset]);

      res.status(200).json({
        success: true,
        data: result.rows,
        meta: {
          page,
          limit,
          total,
        },
      });
    } else {
      // In-memory fallback
      let filtered = [...fallbackMessages];

      if (isReadParam !== undefined && isReadParam !== '') {
        const isReadBool = isReadParam === 'true' || isReadParam === '1';
        filtered = filtered.filter((m) => m.is_read === isReadBool);
      }

      if (repliedParam !== undefined && repliedParam !== '') {
        const repliedBool = repliedParam === 'true' || repliedParam === '1';
        filtered = filtered.filter((m) => m.replied === repliedBool);
      }

      if (search) {
        const lowerSearch = search.toLowerCase();
        filtered = filtered.filter(
          (m) =>
            m.name.toLowerCase().includes(lowerSearch) ||
            m.email.toLowerCase().includes(lowerSearch) ||
            m.subject.toLowerCase().includes(lowerSearch) ||
            m.message.toLowerCase().includes(lowerSearch)
        );
      }

      filtered.sort(
        (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      );

      const total = filtered.length;
      const paginated = filtered.slice(offset, offset + limit);

      res.status(200).json({
        success: true,
        data: paginated,
        meta: {
          page,
          limit,
          total,
        },
      });
    }
  } catch (error: any) {
    console.error('❌ Error in getAdminMessages:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve messages. Internal server error.',
    });
  }
};

/**
 * PUT /api/admin/messages/:id
 * Admin Only: Mark message as is_read = true or replied = true.
 */
export const updateAdminMessage = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const messageId = parseInt(req.params.id, 10);
    if (isNaN(messageId) || messageId <= 0) {
      res.status(400).json({
        success: false,
        message: 'Valid message ID is required.',
      });
      return;
    }

    const { is_read, isRead, replied } = req.body;

    const readVal = is_read !== undefined ? Boolean(is_read) : (isRead !== undefined ? Boolean(isRead) : undefined);
    const repliedVal = replied !== undefined ? Boolean(replied) : undefined;

    if (readVal === undefined && repliedVal === undefined) {
      res.status(400).json({
        success: false,
        message: 'Please provide either is_read or replied boolean values to update.',
      });
      return;
    }

    if (!isDbPlaceholder()) {
      const setClauses: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      if (readVal !== undefined) {
        setClauses.push(`is_read = $${paramIndex}`);
        values.push(readVal);
        paramIndex++;
      }

      if (repliedVal !== undefined) {
        setClauses.push(`replied = $${paramIndex}`);
        values.push(repliedVal);
        paramIndex++;
      }

      values.push(messageId);

      const updateQuery = `
        UPDATE public.messages
        SET ${setClauses.join(', ')}
        WHERE id = $${paramIndex}
        RETURNING id, name, email, phone, subject, message, is_read, replied, created_at
      `;

      const result = await pool.query(updateQuery, values);

      if (result.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Message not found.',
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Message updated successfully.',
        data: result.rows[0],
      });
    } else {
      // In-memory fallback
      const message = fallbackMessages.find((m) => m.id === messageId);
      if (!message) {
        res.status(404).json({
          success: false,
          message: 'Message not found.',
        });
        return;
      }

      if (readVal !== undefined) message.is_read = readVal;
      if (repliedVal !== undefined) message.replied = repliedVal;

      res.status(200).json({
        success: true,
        message: 'Message updated successfully.',
        data: message,
      });
    }
  } catch (error: any) {
    console.error('❌ Error in updateAdminMessage:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update message. Internal server error.',
    });
  }
};

/**
 * POST /api/admin/messages/:id/reply
 * Admin Only: Send reply email to customer and mark message as replied.
 */
export const replyAdminMessage = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const messageId = parseInt(req.params.id, 10);
    const { replyMessage, subject } = req.body;

    if (isNaN(messageId) || messageId <= 0) {
      res.status(400).json({ success: false, message: 'Valid message ID is required.' });
      return;
    }

    if (!replyMessage || typeof replyMessage !== 'string' || !replyMessage.trim()) {
      res.status(400).json({ success: false, message: 'Reply message cannot be empty.' });
      return;
    }

    let customerEmail = '';
    let customerName = 'Valued Customer';
    let originalSubject = 'Your Inquiry with SM Crockery';

    if (!isDbPlaceholder()) {
      const msgRes = await pool.query('SELECT name, email, subject FROM public.messages WHERE id = $1', [messageId]);
      if (msgRes.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Message not found.' });
        return;
      }
      customerEmail = msgRes.rows[0].email;
      customerName = msgRes.rows[0].name || customerName;
      originalSubject = msgRes.rows[0].subject || originalSubject;

      // Update message status
      await pool.query(
        'UPDATE public.messages SET replied = true, is_read = true WHERE id = $1',
        [messageId]
      );
    } else {
      const msg = fallbackMessages.find((m) => m.id === messageId);
      if (!msg) {
        res.status(404).json({ success: false, message: 'Message not found.' });
        return;
      }
      customerEmail = msg.email;
      customerName = msg.name || customerName;
      originalSubject = msg.subject || originalSubject;
      msg.replied = true;
      msg.is_read = true;
    }

    const emailSubject = subject || `Re: ${originalSubject}`;
    const { sendEmail, generateContactReplyEmailHtml } = await import('../utils/emailService.ts');
    const html = generateContactReplyEmailHtml(originalSubject, replyMessage.trim(), customerName);

    await sendEmail(customerEmail, emailSubject, html, {
      type: 'contact_reply',
      extraPayload: {
        inquirySubject: originalSubject,
        replyMessage: replyMessage.trim(),
        customerName,
      },
    });

    res.status(200).json({
      success: true,
      message: `Reply email successfully dispatched to ${customerEmail}.`,
    });
  } catch (error: any) {
    console.error('❌ Error in replyAdminMessage:', error);
    res.status(500).json({ success: false, message: 'Failed to send reply email.' });
  }
};

/**
 * DELETE /api/admin/messages/:id
 * Admin Only: Remove message.
 */
export const deleteAdminMessage = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const messageId = parseInt(req.params.id, 10);
    if (isNaN(messageId) || messageId <= 0) {
      res.status(400).json({
        success: false,
        message: 'Valid message ID is required.',
      });
      return;
    }

    if (!isDbPlaceholder()) {
      const result = await pool.query('DELETE FROM public.messages WHERE id = $1 RETURNING id', [messageId]);

      if (result.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Message not found.',
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Message deleted successfully.',
      });
    } else {
      // In-memory fallback
      const index = fallbackMessages.findIndex((m) => m.id === messageId);
      if (index === -1) {
        res.status(404).json({
          success: false,
          message: 'Message not found.',
        });
        return;
      }

      fallbackMessages.splice(index, 1);

      res.status(200).json({
        success: true,
        message: 'Message deleted successfully.',
      });
    }
  } catch (error: any) {
    console.error('❌ Error in deleteAdminMessage:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete message. Internal server error.',
    });
  }
};


