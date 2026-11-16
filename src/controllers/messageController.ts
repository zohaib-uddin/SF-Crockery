import { Request, Response } from 'express';
import { pool } from '../config/db.ts';
import { ContactMessage, CreateMessageDTO } from '../types/store.ts';
import { notifyAdmin } from './notificationController.ts';

// In-memory fallback for messages in offline development mode
export const fallbackMessages: ContactMessage[] = [
  {
    id: 1,
    name: 'Tariq Mehmood',
    email: 'tariq.mehmood@example.com',
    phone: '+92 301 2345678',
    subject: 'Bulk Inquiry for Hotel Crockery',
    message: 'We are opening a 50-room boutique hotel in Islamabad and would like to order 60 sets of the Imperial Bone China collection. Do you offer corporate pricing?',
    is_read: false,
    replied: false,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 2,
    name: 'Sara Ahmed',
    email: 'sara.ahmed@example.com',
    phone: '+92 333 9876543',
    subject: 'Custom Gift Wrapping Inquiry',
    message: 'Can the Nordic 32-piece set be gift wrapped with a custom calligraphy congratulatory card for a wedding?',
    is_read: true,
    replied: true,
    created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
];
let nextMessageId = 3;

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

/**
 * POST /api/contact
 * Public: Submit a customer inquiry / contact message.
 */
export const sendMessage = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, phone, subject, message }: CreateMessageDTO = req.body;

    // Validate that all fields are provided
    if (!name || !email || !phone || !subject || !message) {
      res.status(400).json({
        success: false,
        message: 'All fields (name, email, phone, subject, message) are required.',
      });
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedPhone || !trimmedSubject || !trimmedMessage) {
      res.status(400).json({
        success: false,
        message: 'Empty or whitespace-only inputs are not permitted.',
      });
      return;
    }

    // Basic email format check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
      return;
    }

    if (!isDbPlaceholder()) {
      const insertQuery = `
        INSERT INTO messages (name, email, phone, subject, message, is_read, replied)
        VALUES ($1, $2, $3, $4, $5, false, false)
        RETURNING id, name, email, phone, subject, message, is_read, replied, created_at
      `;

      const result = await pool.query(insertQuery, [
        trimmedName,
        trimmedEmail,
        trimmedPhone,
        trimmedSubject,
        trimmedMessage,
      ]);

      const createdMessage = result.rows[0];

      notifyAdmin(
        'contact_message',
        'New Contact Message',
        `${trimmedName} sent a message: "${trimmedSubject}"`,
        null,
        { link: `/admin/messages?highlight=${createdMessage.id}` }
      ).catch(() => {});

      res.status(201).json({
        success: true,
        message: 'Thank you for reaching out to SM Crockery! Your message has been received and our team will get back to you shortly.',
        data: createdMessage,
      });
    } else {
      // In-memory fallback
      const newMessage: ContactMessage = {
        id: nextMessageId++,
        name: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        subject: trimmedSubject,
        message: trimmedMessage,
        is_read: false,
        replied: false,
        created_at: new Date().toISOString(),
      };

      fallbackMessages.push(newMessage);

      notifyAdmin(
        'contact_message',
        'New Contact Message',
        `${trimmedName} sent a message: "${trimmedSubject}"`,
        null,
        { link: `/admin/messages?highlight=${newMessage.id}` }
      ).catch(() => {});

      res.status(201).json({
        success: true,
        message: 'Thank you for reaching out to SM Crockery! Your message has been received and our team will get back to you shortly.',
        data: newMessage,
      });
    }
  } catch (error: any) {
    console.error('❌ Error in sendMessage:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message. Internal server error.',
    });
  }
};
