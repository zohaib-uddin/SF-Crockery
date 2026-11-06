import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Creates and configures the Nodemailer SMTP transporter.
 */
const createTransporter = () => {
  const host = process.env.EMAIL_HOST;
  const port = process.env.EMAIL_PORT ? parseInt(process.env.EMAIL_PORT, 10) : 587;
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  const isConfigured =
    host &&
    user &&
    pass &&
    user !== 'your_email@smcrockery.pk' &&
    pass !== 'your_email_app_password';

  if (!isConfigured) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });
};

/**
 * Sends an email using Nodemailer with HTML formatting.
 * Gracefully logs and succeeds in offline/development mode when SMTP credentials are not yet set.
 *
 * @param to Recipient email address
 * @param subject Subject line of the email
 * @param html HTML message body
 * @returns Promise<boolean> True if sent or queued, false if hard failure
 */
export const sendEmail = async (
  to: string,
  subject: string,
  html: string
): Promise<boolean> => {
  try {
    const transporter = createTransporter();
    const from = process.env.EMAIL_FROM || 'SM Crockery <no-reply@smcrockery.pk>';

    if (!transporter) {
      console.log('📧 [Development Email Service - Mock Dispatch]');
      console.log(`   To: ${to}`);
      console.log(`   Subject: ${subject}`);
      console.log(`   Status: Simulated send successful. Configure SMTP credentials in .env for live transmission.`);
      return true;
    }

    const info = await transporter.sendMail({
      from,
      to,
      subject,
      html,
    });

    console.log(`✅ Email sent successfully to ${to}. MessageId: ${info.messageId}`);
    return true;
  } catch (error: any) {
    console.error(`❌ Failed to send email to ${to}:`, error.message);
    return false;
  }
};

/**
 * Generates responsive branded HTML template for Password Reset
 */
export const generatePasswordResetEmailHtml = (resetLink: string): string => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; padding: 20px; }
          .container { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 32px; border: 1px solid #e2e8f0; }
          .brand { font-size: 24px; font-weight: bold; color: #b91c1c; margin-bottom: 24px; text-transform: uppercase; letter-spacing: 1px; }
          .title { font-size: 20px; font-weight: 600; color: #0f172a; margin-bottom: 16px; }
          .content { font-size: 15px; line-height: 1.6; color: #475569; margin-bottom: 24px; }
          .btn { display: inline-block; background-color: #b91c1c; color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 15px; }
          .footer { font-size: 12px; color: #94a3b8; margin-top: 32px; border-top: 1px solid #f1f5f9; padding-top: 16px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="brand">SM Crockery</div>
          <div class="title">Reset Your Password</div>
          <div class="content">
            You recently requested to reset your password for your SM Crockery customer account. Click the button below to choose a new password. This link is valid for <strong>1 hour</strong>.
          </div>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${resetLink}" class="btn">Reset Password</a>
          </div>
          <div class="content" style="font-size: 13px;">
            If you did not request a password reset, you can safely ignore this email. Your account remains completely secure.
          </div>
          <div class="footer">
            © ${new Date().getFullYear()} SM Crockery Pakistan. All rights reserved.
          </div>
        </div>
      </body>
    </html>
  `;
};
