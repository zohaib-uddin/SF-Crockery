/**
 * ============================================================================
 * SF Crockery - GOOGLE APPS SCRIPT: UNIFIED MASTER DISPATCHER (v2)
 * ============================================================================
 * 
 * Yeh Master Script hai jisme OTP, Forgot Password, Orders, Support & Welcome
 * sab shamil hain.
 * 
 * ----------------------------------------------------------------------------
 * 🧪 TESTING INSTRUCTIONS:
 * ----------------------------------------------------------------------------
 * 1. Upar toolbar mein "testMasterEmailAll" select karein aur Run (▶️) dabayein.
 * 2. Permissions allow karein.
 * 3. Test OTP email foran zohaibuddin127@gmail.com par receive hogi.
 * ============================================================================
 */

var SECRET_API_KEY = "";

function testMasterEmailAll() {
  var testEmail = "zohaibuddin127@gmail.com";
  Logger.log("Testing Master Dispatcher with: " + testEmail);

  var result = executeMasterDispatch({
    type: "otp",
    to: testEmail,
    otp: "891243",
    purpose: "Master Dispatcher Test",
    customerName: "Zohaib Uddin"
  });

  Logger.log("Result: " + JSON.stringify(result));
  return result;
}

function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({
    status: "ok",
    service: "SF Crockery Master Email Dispatcher (v2)",
    testEmail: "zohaibuddin127@gmail.com",
    supportedTypes: ["otp", "forgot_password", "order_confirmation", "contact_reply", "welcome", "raw"],
    timestamp: new Date().toISOString()
  })).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(15000);

  try {
    var payload = {};

    if (e && e.postData && e.postData.contents) {
      try {
        payload = JSON.parse(e.postData.contents);
      } catch (parseErr) {
        payload = e.parameter || {};
      }
    } else if (e && e.parameter) {
      payload = e.parameter;
    }

    var activeSecret = "";
    try {
      if (typeof SECRET_API_KEY !== 'undefined' && SECRET_API_KEY) {
        activeSecret = SECRET_API_KEY;
      }
    } catch (_) {}

    if (activeSecret && activeSecret.length > 0) {
      var providedKey = payload.secretKey || payload.secret_key || payload.apiKey;
      if (providedKey !== activeSecret) {
        return createJsonResponse(false, "Unauthorized: Invalid secret API key.");
      }
    }

    var rawEmail = payload.to || payload.email || payload.recipient || (payload.order && payload.order.shipping_address && payload.order.shipping_address.email) || "";
    var recipientEmail = String(rawEmail).trim().toLowerCase();

    if (!recipientEmail || recipientEmail.indexOf("@") === -1) {
      return createJsonResponse(false, "Missing or invalid recipient email address.");
    }

    payload.to = recipientEmail;
    var sendResult = executeMasterDispatch(payload);

    return createJsonResponse(sendResult.success, sendResult.message, {
      recipient: recipientEmail,
      type: payload.type || payload.action || "custom",
      timestamp: new Date().toISOString()
    });

  } catch (globalErr) {
    return createJsonResponse(false, "Internal Error: " + globalErr.toString());
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function executeMasterDispatch(payload) {
  try {
    var recipientEmail = payload.to;
    var type = (payload.type || payload.action || "").toLowerCase();
    var customerName = payload.customerName || payload.name || recipientEmail.split("@")[0];
    var subject = payload.subject || "SF Crockery Notification";
    var htmlBody = "";
    var plainTextBody = "";

    if (type === "otp" || payload.otp || payload.otpCode) {
      var otpCode = payload.otp || payload.otpCode || payload.code;
      var purpose = payload.purpose || "Verification";
      var expiryMin = payload.expiryMinutes || 15;
      subject = payload.subject || (otpCode + " is your SF Crockery " + purpose + " Code");
      htmlBody = generateMasterOtpHtml(otpCode, purpose, customerName, expiryMin);
      plainTextBody = "SF Crockery Verification Code: " + otpCode + " (Valid for " + expiryMin + " mins).";
    }
    else if (type === "forgot_password" || type === "reset_password" || payload.resetLink || payload.reset_link) {
      var resetLink = payload.resetLink || payload.reset_link || payload.url;
      var resetCode = payload.resetCode || payload.reset_code || payload.token;
      var expiryMin = payload.expiryMinutes || 60;
      subject = payload.subject || "Reset Your SF Crockery Password";
      htmlBody = generateMasterPasswordResetHtml(resetLink, resetCode, customerName, expiryMin);
      plainTextBody = "SF Crockery Password Reset: " + resetLink;
    }
    else if (type === "order_confirmation" || type === "order" || payload.order || payload.orderNumber) {
      var orderData = payload.order || payload;
      var orderNumber = orderData.orderNumber || orderData.order_number || orderData.id || ("SMC-" + Math.floor(100000 + Math.random() * 900000));
      subject = payload.subject || ("Order Confirmed! #" + orderNumber + " - SF Crockery");
      htmlBody = payload.html || generateMasterOrderConfirmationHtml(orderData, orderNumber);
      plainTextBody = "Order #" + orderNumber + " Confirmed. Total: Rs. " + (orderData.total_amount || orderData.totalAmount || 0);
    }
    else if (type === "contact_reply" || payload.replyMessage) {
      var inquirySubject = payload.inquirySubject || payload.subject || "Support Inquiry";
      var replyMsg = payload.replyMessage || payload.message || payload.reply || "Thank you for contacting us.";
      subject = payload.subject || ("Response to your inquiry: " + inquirySubject + " - SF Crockery");
      htmlBody = generateMasterContactReplyHtml(customerName, inquirySubject, replyMsg);
      plainTextBody = "SF Crockery Support Response:\n\n" + replyMsg;
    }
    else if (type === "welcome") {
      subject = payload.subject || "Welcome to SF Crockery! Elevate Your Dining Experience";
      htmlBody = generateMasterWelcomeHtml(customerName);
      plainTextBody = "Welcome to SF Crockery, " + customerName + "!";
    }
    else if (payload.html || payload.htmlBody) {
      subject = payload.subject || "Notification from SF Crockery";
      htmlBody = payload.html || payload.htmlBody;
      plainTextBody = payload.text || payload.body || "Notification from SF Crockery";
    }
    else {
      return { success: false, message: "Unknown email type or missing HTML body." };
    }

    try {
      GmailApp.sendEmail(recipientEmail, subject, plainTextBody, {
        htmlBody: htmlBody,
        name: "SF Crockery"
      });
    } catch (gmailErr) {
      MailApp.sendEmail({
        to: recipientEmail,
        subject: subject,
        body: plainTextBody,
        htmlBody: htmlBody,
        name: "SF Crockery"
      });
    }

    return { success: true, message: "Email sent to " + recipientEmail };
  } catch (err) {
    return { success: false, message: "Failed: " + err.toString() };
  }
}

function generateMasterOtpHtml(otpCode, purpose, customerName, expiryMinutes) {
  var year = new Date().getFullYear();
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<style>body{margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;}.wrapper{width:100%;table-layout:fixed;background-color:#f8fafc;padding:30px 10px;}.card{max-width:540px;margin:0 auto;background:#fff;border-radius:14px;border:1px solid #e2e8f0;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.06);}.header{background:#fff;padding:26px 30px 18px;border-bottom:2px solid #f1f5f9;text-align:center;}.brand{font-size:24px;font-weight:900;color:#dc2626;letter-spacing:1.5px;text-transform:uppercase;margin:0;}.content{padding:30px;color:#1e293b;}.otp-box{background:#fef2f2;border:2px dashed #dc2626;border-radius:12px;padding:22px 16px;text-align:center;margin:22px 0;}.otp-number{font-family:"Courier New",Courier,monospace;font-size:40px;font-weight:800;letter-spacing:8px;color:#dc2626;margin:0;}.footer{background:#f8fafc;padding:20px 30px;text-align:center;font-size:12px;color:#94a3b8;border-top:1px solid #f1f5f9;}</style></head><body>' +
    '<div class="wrapper"><div class="card">' +
      '<div class="header"><h1 class="brand">SF Crockery</h1></div>' +
      '<div class="content">' +
        '<div style="font-size:16px;font-weight:700;margin-bottom:8px;">Hello ' + escapeHtml(customerName) + ',</div>' +
        '<div style="font-size:14px;color:#475569;line-height:1.6;">Use the verification code below for <strong>' + escapeHtml(purpose) + '</strong>:</div>' +
        '<div class="otp-box"><div style="font-size:11px;font-weight:800;color:#991b1b;text-transform:uppercase;margin-bottom:6px;">Your 6-Digit Code</div><div class="otp-number">' + escapeHtml(otpCode) + '</div><div style="font-size:12px;font-weight:600;color:#b91c1c;margin-top:8px;">&#9201; Valid for ' + escapeHtml(String(expiryMinutes)) + ' minutes</div></div>' +
        '<div style="font-size:12px;color:#64748b;line-height:1.5;">Never share this OTP. SF Crockery will never call asking for your code.</div>' +
      '</div>' +
      '<div class="footer">WhatsApp Support: +92 305 7157770<br>&copy; ' + year + ' SF Crockery Pakistan.</div>' +
    '</div></div></body></html>';
}

function generateMasterPasswordResetHtml(resetLink, resetCode, customerName, expiryMinutes) {
  var year = new Date().getFullYear();
  return '<!DOCTYPE html><html><head><meta charset="utf-8">' +
    '<style>body{margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;}.wrapper{width:100%;background-color:#f8fafc;padding:30px 10px;}.card{max-width:540px;margin:0 auto;background:#fff;border-radius:14px;border:1px solid #e2e8f0;padding:30px;}.brand{font-size:24px;font-weight:900;color:#dc2626;}.btn{display:inline-block;background-color:#dc2626;color:#ffffff!important;text-decoration:none;font-weight:700;padding:14px 30px;border-radius:8px;margin:20px 0;}</style></head>' +
    '<body><div class="wrapper"><div class="card">' +
      '<div class="brand">SF Crockery</div>' +
      '<h2 style="font-size:18px;margin-top:16px;">Reset Your Password</h2>' +
      '<p style="font-size:14px;color:#475569;">Hello ' + escapeHtml(customerName) + ', click below to choose a new password (valid for ' + escapeHtml(String(expiryMinutes)) + ' mins):</p>' +
      (resetLink ? ('<div style="text-align:center;"><a href="' + escapeHtml(resetLink) + '" target="_blank" class="btn">Reset Password Now</a></div>') : '') +
      (resetCode ? ('<p style="text-align:center;font-size:22px;font-weight:bold;color:#dc2626;font-family:monospace;">Code: ' + escapeHtml(resetCode) + '</p>') : '') +
      '<div style="font-size:12px;color:#94a3b8;border-top:1px solid #f1f5f9;padding-top:14px;margin-top:20px;">&copy; ' + year + ' SF Crockery Pakistan.</div>' +
    '</div></div></body></html>';
}

function generateMasterOrderConfirmationHtml(order, orderNumber) {
  var year = new Date().getFullYear();
  var customerName = (order.shipping_address && (order.shipping_address.fullName || order.shipping_address.full_name)) || order.customerName || "Customer";
  var totalAmount = order.total_amount || order.totalAmount || order.total || 0;
  return '<!DOCTYPE html><html><head><meta charset="utf-8">' +
    '<style>body{margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;}.wrapper{width:100%;background-color:#f8fafc;padding:30px 10px;}.card{max-width:560px;margin:0 auto;background:#fff;border-radius:14px;border:1px solid #e2e8f0;padding:30px;}.brand{font-size:24px;font-weight:900;color:#dc2626;}</style></head>' +
    '<body><div class="wrapper"><div class="card">' +
      '<div class="brand">SF Crockery</div>' +
      '<h2 style="font-size:18px;margin-top:16px;">Order Confirmed! #' + escapeHtml(orderNumber) + '</h2>' +
      '<p style="font-size:14px;color:#475569;">Dear <strong>' + escapeHtml(customerName) + '</strong>, thank you for shopping with us. Your items are being packed.</p>' +
      '<div style="background:#f8fafc;padding:16px;border-radius:8px;margin:20px 0;font-size:15px;font-weight:bold;">Total Payable: Rs. ' + Number(totalAmount).toLocaleString() + '</div>' +
      '<div style="font-size:12px;color:#94a3b8;border-top:1px solid #f1f5f9;padding-top:14px;">WhatsApp Support: +92 305 7157770<br>&copy; ' + year + ' SF Crockery Pakistan.</div>' +
    '</div></div></body></html>';
}

function generateMasterContactReplyHtml(customerName, subject, replyMessage) {
  var year = new Date().getFullYear();
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;font-family:sans-serif;}.card{max-width:540px;margin:20px auto;border:1px solid #e2e8f0;border-radius:12px;padding:24px;}.brand{font-size:22px;font-weight:bold;color:#dc2626;}.reply{background:#f8fafc;border-left:4px solid #dc2626;padding:14px;margin:16px 0;white-space:pre-wrap;}</style></head>' +
    '<body><div class="card"><div class="brand">SF Crockery</div><h3>Response to: ' + escapeHtml(subject) + '</h3><p>Dear ' + escapeHtml(customerName) + ',</p><div class="reply">' + escapeHtml(replyMessage) + '</div><p style="font-size:12px;color:#64748b;">WhatsApp: +92 305 7157770<br>&copy; ' + year + ' SF Crockery</p></div></body></html>';
}

function generateMasterWelcomeHtml(customerName) {
  var year = new Date().getFullYear();
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;font-family:sans-serif;}.card{max-width:540px;margin:20px auto;border:1px solid #e2e8f0;border-radius:12px;padding:24px;}.brand{font-size:22px;font-weight:bold;color:#dc2626;}</style></head>' +
    '<body><div class="card"><div class="brand">SF Crockery</div><h3>Welcome to SF Crockery! &#127881;</h3><p>Dear ' + escapeHtml(customerName) + ', welcome to Pakistan\'s premier crockery destination.</p><p style="font-size:12px;color:#64748b;">&copy; ' + year + ' SF Crockery</p></div></body></html>';
}

function escapeHtml(text) {
  if (!text) return "";
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

function createJsonResponse(success, message, extraData) {
  var response = { success: success, message: message };
  if (extraData) {
    for (var key in extraData) {
      if (extraData.hasOwnProperty(key)) response[key] = extraData[key];
    }
  }
  return ContentService.createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}
