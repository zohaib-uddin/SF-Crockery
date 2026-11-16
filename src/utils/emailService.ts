import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { FREE_DELIVERY_THRESHOLD, STANDARD_DELIVERY_FEE } from './formatters.ts';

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
 * Dispatches an email payload to a Google Apps Script Web App URL.
 * Automatically follows redirects and parses the response.
 */
export const dispatchViaAppsScript = async (
  targetUrl: string,
  payload: Record<string, any>
): Promise<boolean> => {
  try {
    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...payload,
        secretKey: payload.secretKey || process.env.APPS_SCRIPT_SECRET || '',
      }),
    });

    if (!response.ok) {
      console.warn(`⚠️ Google Apps Script HTTP ${response.status}: ${response.statusText}`);
      return false;
    }

    const data: any = await response.json().catch(() => null);
    if (data && data.success) {
      console.log(`✅ [Google Apps Script] Dispatched email to ${payload.to || payload.email}: ${data.message || 'OK'}`);
      return true;
    } else {
      console.warn(`❌ [Google Apps Script] Dispatch failed:`, data?.message || data?.error || 'Unknown response');
      return false;
    }
  } catch (error: any) {
    console.warn(`⚠️ [Google Apps Script] Failed to connect:`, error.message);
    return false;
  }
};

/**
 * Sends an email using Google Apps Script Web App (primary) or Nodemailer SMTP (secondary).
 * Gracefully logs and succeeds in offline/development mode when neither is set.
 *
 * @param to Recipient email address
 * @param subject Subject line of the email
 * @param html HTML message body
 * @param options Optional type and extra metadata for Apps Script or Ingest routing
 * @returns Promise<boolean> True if sent or queued, false if hard failure
 */
export const sendEmail = async (
  to: string,
  subject: string,
  html: string,
  options?: {
    type?: 'otp' | 'forgot_password' | 'order_confirmation' | 'order_status_update' | 'contact_reply' | 'welcome' | 'raw';
    extraPayload?: Record<string, any>;
  }
): Promise<boolean> => {
  // 1. Google Apps Script Web App dispatch (First priority - free Gmail dispatch without blocked ports)
  const appsScriptUrl =
    (options?.type === 'otp' && process.env.APPS_SCRIPT_OTP_URL) ||
    (options?.type === 'forgot_password' && process.env.APPS_SCRIPT_FORGOT_PASSWORD_URL) ||
    (options?.type === 'order_confirmation' && process.env.APPS_SCRIPT_ORDER_URL) ||
    (options?.type === 'order_status_update' && (process.env.APPS_SCRIPT_STATUS_URL || process.env.APPS_SCRIPT_URL || process.env.APPS_SCRIPT_ORDER_URL)) ||
    (options?.type === 'contact_reply' && process.env.APPS_SCRIPT_CONTACT_URL) ||
    process.env.APPS_SCRIPT_URL;

  if (appsScriptUrl && appsScriptUrl.trim() !== '') {
    const appsScriptSent = await dispatchViaAppsScript(appsScriptUrl.trim(), {
      to,
      subject,
      html,
      type: options?.type || 'raw',
      ...(options?.extraPayload || {}),
    });

    if (appsScriptSent) {
      return true;
    }
    console.log('🔄 Retrying via fallback SMTP / Dev Logger...');
  }

  // 2. Nodemailer SMTP dispatch (Fallback)
  try {
    const transporter = createTransporter();
    const from = process.env.EMAIL_FROM || 'SF Crockery <no-reply@smcrockery.pk>';

    if (!transporter) {
      console.log('📧 [SF Crockery Email Service - Simulated Dispatch]');
      console.log(`   To: ${to}`);
      console.log(`   Subject: ${subject}`);
      console.log(`   Type: ${options?.type || 'Standard HTML Email'}`);
      console.log(`   Status: Simulated send successful. Set APPS_SCRIPT_URL or SMTP in .env for live Gmail transmission.`);
      return true;
    }

    const info = await transporter.sendMail({
      from,
      to,
      subject,
      html,
    });

    console.log(`✅ Email sent successfully via SMTP to ${to}. MessageId: ${info.messageId}`);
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
          <div class="brand">SF Crockery</div>
          <div class="title">Reset Your Password</div>
          <div class="content">
            You recently requested to reset your password for your SF Crockery customer account. Click the button below to choose a new password. This link is valid for <strong>1 hour</strong>.
          </div>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${resetLink}" class="btn">Reset Password</a>
          </div>
          <div class="content" style="font-size: 13px;">
            If you did not request a password reset, you can safely ignore this email. Your account remains completely secure.
          </div>
          <div class="footer">
            © ${new Date().getFullYear()} SF Crockery Pakistan. All rights reserved.
          </div>
        </div>
      </body>
    </html>
  `;
};

/**
 * Generates responsive branded HTML template for 6-Digit OTP Verification
 */
export const generateOtpEmailHtml = (otp: string, purpose: string = 'Checkout Verification'): string => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; padding: 20px; }
          .container { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 32px; border: 1px solid #e2e8f0; }
          .brand { font-size: 24px; font-weight: 900; color: #dc2626; margin-bottom: 20px; text-transform: uppercase; letter-spacing: 1.5px; }
          .title { font-size: 20px; font-weight: 700; color: #0f172a; margin-bottom: 12px; }
          .content { font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 24px; }
          .otp-box { background: #fef2f2; border: 2px dashed #dc2626; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0; }
          .otp-code { font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #dc2626; font-family: monospace; }
          .expiry-note { font-size: 12px; color: #7f1d1d; margin-top: 8px; font-weight: 500; }
          .footer { font-size: 12px; color: #94a3b8; margin-top: 32px; border-top: 1px solid #f1f5f9; padding-top: 16px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="brand">SF Crockery</div>
          <div class="title">${purpose}</div>
          <div class="content">
            Please use the 6-digit one-time verification code below to complete your ${purpose.toLowerCase()}.
          </div>
          <div class="otp-box">
            <div class="otp-code">${otp}</div>
            <div class="expiry-note">⏱ Code expires in 15 minutes</div>
          </div>
          <div class="content" style="font-size: 13px;">
            Never share this OTP with anyone. SF Crockery will never call or message asking for your secret verification code.
          </div>
          <div class="footer">
            © ${new Date().getFullYear()} SF Crockery Pakistan. Delivering elegance across Pakistan.
          </div>
        </div>
      </body>
    </html>
  `;
};

/**
 * Generates responsive branded HTML template for Order Confirmation
 */
export const generateOrderConfirmationEmailHtml = (order: any): string => {
  const items = Array.isArray(order.items) ? order.items : [];
  const itemsHtml = items.map((it: any) => {
    const name = it.name || it.product_name || it.product?.title || it.product?.name || 'Crockery Item';
    const qty = it.quantity || 1;
    const price = Number(it.price || it.discountedPrice || (it.product?.discountedPrice || 0));
    let image = it.image || it.product_image || it.imageUrl || it.product?.imageUrl || it.product?.image || (Array.isArray(it.images) && it.images[0]) || '';
    
    if (image && image.startsWith('/')) {
      if (image.includes('crockery_ceramic_dinner_set')) {
        image = 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=300&q=80';
      } else if (image.includes('glass_dispenser')) {
        image = 'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=300&q=80';
      } else if (image.includes('cutlery_set')) {
        image = 'https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=300&q=80';
      } else if (image.includes('wooden_tray')) {
        image = 'https://images.unsplash.com/photo-1590736969955-71cc94801759?auto=format&fit=crop&w=300&q=80';
      } else {
        const frontendBase = process.env.FRONTEND_URL || 'https://smcrockery.pk';
        image = `${frontendBase}${image}`;
      }
    }
    if (!image) {
      image = 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=300&q=80';
    }

    return `
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #f1f5f9;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="width: 56px; vertical-align: top;">
                <img src="${image}" alt="${name}" style="width: 48px; height: 48px; object-fit: cover; border-radius: 8px; border: 1px solid #e2e8f0; display: block;" />
              </td>
              <td style="vertical-align: middle; padding-left: 12px;">
                <div style="font-size: 14px; font-weight: 600; color: #0f172a;">${name}</div>
                <div style="font-size: 12px; color: #64748b;">Qty: ${qty} × Rs. ${price.toLocaleString('en-PK')}</div>
              </td>
              <td style="text-align: right; vertical-align: middle; font-size: 14px; font-weight: 700; color: #0f172a;">
                Rs. ${(price * qty).toLocaleString('en-PK')}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    `;
  }).join('');

  const shippingAddr = typeof order.shipping_address === 'object' ? order.shipping_address : (typeof order.shippingAddress === 'object' ? order.shippingAddress : {});

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; padding: 20px; }
          .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 32px; border: 1px solid #e2e8f0; }
          .brand { font-size: 24px; font-weight: 900; color: #dc2626; text-transform: uppercase; letter-spacing: 1.5px; }
          .order-number { font-size: 13px; font-family: monospace; color: #64748b; margin-top: 4px; }
          .status-badge { display: inline-block; background-color: #ecfdf5; color: #047857; font-size: 12px; font-weight: 700; padding: 4px 12px; border-radius: 9999px; border: 1px solid #a7f3d0; margin-top: 12px; }
          .section-title { font-size: 14px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px; margin: 24px 0 12px 0; border-bottom: 2px solid #f1f5f9; padding-bottom: 6px; }
          .totals-table { width: 100%; margin-top: 16px; border-top: 1px solid #e2e8f0; padding-top: 12px; }
          .totals-table td { padding: 6px 0; font-size: 13px; color: #64748b; }
          .totals-table td.total-row { font-size: 16px; font-weight: 800; color: #0f172a; padding-top: 12px; border-top: 1px solid #e2e8f0; }
          .footer { font-size: 12px; color: #94a3b8; margin-top: 32px; border-top: 1px solid #f1f5f9; padding-top: 16px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="container">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f1f5f9; pb: 16px;">
            <div>
              <div class="brand">SF Crockery</div>
              <div class="order-number">Order #${order.order_number || order.orderNumber || order.id}</div>
            </div>
          </div>

          <div style="margin: 20px 0;">
            <div class="status-badge">✓ Order Placed · Pending Fulfillment</div>
            <p style="font-size: 15px; color: #334155; margin-top: 12px; line-height: 1.5;">
              Dear <strong>${shippingAddr.fullName || shippingAddr.full_name || 'Valued Customer'}</strong>,<br>
              Thank you for choosing SF Crockery. Your order has been confirmed and our warehouse team is safely packing your items with multi-layer bubble wrap protection.
            </p>
          </div>

          <div class="section-title">Order Items</div>
          <table style="width: 100%; border-collapse: collapse;">
            ${itemsHtml}
          </table>

          <table class="totals-table">
            <tr>
              <td>Subtotal</td>
              <td style="text-align: right; font-weight: 600; color: #0f172a;">Rs. ${Number(order.subtotal ?? 0).toLocaleString()}</td>
            </tr>
            ${Number(order.discount_amount ?? order.discountAmount ?? 0) > 0 ? `
            <tr>
              <td style="color: #dc2626;">Coupon Discount (${order.coupon_code || order.couponCode || 'Promo'})</td>
              <td style="text-align: right; font-weight: 600; color: #dc2626;">- Rs. ${Number(order.discount_amount ?? order.discountAmount ?? 0).toLocaleString()}</td>
            </tr>` : ''}
            <tr>
              <td>Delivery Charges</td>
              <td style="text-align: right; font-weight: 600; color: #0f172a;">
                ${(() => {
                  const sub = Number(order.subtotal ?? 0);
                  const rawShip = order.shipping_fee ?? order.shippingFee ?? order.shipping;
                  const fee = rawShip !== undefined && rawShip !== null ? Number(rawShip) : (sub >= FREE_DELIVERY_THRESHOLD || sub === 0 ? 0 : STANDARD_DELIVERY_FEE);
                  return fee === 0 ? '<span style="color: #047857; font-weight: 700;">FREE</span>' : `Rs. ${fee.toLocaleString()}`;
                })()}
              </td>
            </tr>
            <tr>
              <td class="total-row">Total Payable</td>
              <td class="total-row" style="text-align: right;">Rs. ${Number(order.total_amount ?? order.totalAmount ?? order.total ?? 0).toLocaleString()}</td>
            </tr>
          </table>

          <div class="section-title">Shipping & Payment Details</div>
          <p style="font-size: 13px; color: #475569; line-height: 1.6; margin: 0;">
            <strong>Recipient:</strong> ${shippingAddr.fullName || shippingAddr.full_name || 'Customer'}<br>
            <strong>Contact:</strong> ${shippingAddr.phone || 'N/A'}<br>
            <strong>Address:</strong> ${shippingAddr.address || ''}, ${shippingAddr.city || ''}, ${shippingAddr.province || 'Pakistan'} ${shippingAddr.postalCode || shippingAddr.postal_code || ''}<br>
            <strong>Payment Method:</strong> ${order.payment_method || order.paymentMethod || 'Cash on Delivery'}<br>
            <strong>Estimated Delivery:</strong> 2 – 4 Working Days (TCS / Trax Express)
          </p>

          <div class="footer">
            Need assistance with your order? Reply directly to this email or WhatsApp us at +92 305 7157770.<br>
            © ${new Date().getFullYear()} SF Crockery Pakistan. All rights reserved.
          </div>
        </div>
      </body>
    </html>
  `;
};

/**
 * Generates responsive branded HTML template for Contact Inquiry Reply
 */
export const generateContactReplyEmailHtml = (subject: string, replyMessage: string, customerName: string): string => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; padding: 20px; }
          .container { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 32px; border: 1px solid #e2e8f0; }
          .brand { font-size: 24px; font-weight: 900; color: #dc2626; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 20px; }
          .title { font-size: 18px; font-weight: 700; color: #0f172a; margin-bottom: 16px; }
          .content { font-size: 14px; line-height: 1.7; color: #334155; }
          .reply-box { background: #f8fafc; border-left: 4px solid #dc2626; border-radius: 0 8px 8px 0; padding: 16px 20px; margin: 20px 0; font-size: 14px; color: #0f172a; white-space: pre-wrap; line-height: 1.6; }
          .footer { font-size: 12px; color: #94a3b8; margin-top: 32px; border-top: 1px solid #f1f5f9; padding-top: 16px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="brand">SF Crockery</div>
          <div class="title">Response to: ${subject}</div>
          <div class="content">
            Dear <strong>${customerName}</strong>,<br><br>
            Thank you for reaching out to SF Crockery Customer Support. In response to your inquiry:
          </div>
          <div class="reply-box">${replyMessage}</div>
          <div class="content">
            If you have any further questions or require additional assistance, simply reply to this email or message our customer care team on WhatsApp at <strong>+92 305 7157770</strong>.
          </div>
          <div class="footer">
            Best regards,<br>
            <strong>Customer Experience Team</strong><br>
            SF Crockery Pakistan
          </div>
        </div>
      </body>
    </html>
  `;
};

/**
 * Generates responsive branded HTML template for Order Status & Payment Status Updates
 */
export const generateOrderStatusUpdateEmailHtml = (
  order: any,
  newStatus?: string,
  newPaymentStatus?: string,
  customMessage?: string
): string => {
  const orderNum = order.order_number || order.orderNumber || order.id || 'N/A';
  const effectiveStatus = (newStatus || order.status || 'Updated').toUpperCase();
  const effectivePay = (newPaymentStatus || order.payment_status || order.paymentStatus || 'Pending').toUpperCase();
  const sAddr = typeof order.shipping_address === 'object' ? order.shipping_address : {};
  const customerName = sAddr.fullName || sAddr.full_name || order.customer_name || 'Valued Customer';
  const tracking = order.tracking_id || order.trackingId || 'N/A';

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; padding: 20px; }
          .container { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 32px; border: 1px solid #e2e8f0; }
          .brand { font-size: 24px; font-weight: 900; color: #dc2626; text-transform: uppercase; letter-spacing: 1.5px; }
          .badge { display: inline-block; background-color: #eff6ff; color: #1d4ed8; font-size: 12px; font-weight: 700; padding: 4px 12px; border-radius: 9999px; border: 1px solid #bfdbfe; margin: 16px 0; }
          .info-table { width: 100%; border-collapse: collapse; margin: 16px 0; background: #f8fafc; border-radius: 8px; border: 1px solid #f1f5f9; }
          .info-table td { padding: 10px 14px; font-size: 13px; border-bottom: 1px solid #f1f5f9; }
          .info-table td.label { color: #64748b; font-weight: 600; width: 40%; }
          .info-table td.val { color: #0f172a; font-weight: 700; }
          .msg-box { background: #fef2f2; border-left: 4px solid #dc2626; padding: 14px; border-radius: 0 8px 8px 0; margin: 16px 0; font-size: 13px; color: #7f1d1d; }
          .footer { font-size: 12px; color: #94a3b8; margin-top: 28px; border-top: 1px solid #f1f5f9; padding-top: 16px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="container">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f1f5f9; padding-bottom: 16px;">
            <div class="brand">SF Crockery</div>
            <div style="font-family: monospace; font-size: 13px; color: #64748b; font-weight: 700;">#${orderNum}</div>
          </div>

          <div class="badge">Order Status: ${effectiveStatus}</div>

          <p style="font-size: 15px; color: #334155; line-height: 1.6; margin-top: 8px;">
            Dear <strong>${customerName}</strong>,<br>
            This is an official update regarding your SF Crockery Order <strong>#${orderNum}</strong>.
          </p>

          ${customMessage ? `<div class="msg-box"><strong>Special Notice from Fulfillment Team:</strong><br>${customMessage}</div>` : ''}

          <table class="info-table">
            <tr>
              <td class="label">Order Status</td>
              <td class="val">${effectiveStatus}</td>
            </tr>
            <tr>
              <td class="label">Payment Status</td>
              <td class="val">${effectivePay}</td>
            </tr>
            <tr>
              <td class="label">Courier Tracking ID</td>
              <td class="val">${tracking}</td>
            </tr>
            <tr>
              <td class="label">Total Amount</td>
              <td class="val">Rs. ${Number(order.total_amount || order.totalAmount || 0).toLocaleString('en-PK')}</td>
            </tr>
          </table>

          <p style="font-size: 13px; color: #475569; line-height: 1.6;">
            If you have any questions or require address changes, please message our dedicated customer helpline on WhatsApp at <strong>+92 305 7157770</strong>.
          </p>

          <div class="footer">
            &copy; ${new Date().getFullYear()} SF Crockery Pakistan · Delivering tableware elegance across Pakistan
          </div>
        </div>
      </body>
    </html>
  `;
};


