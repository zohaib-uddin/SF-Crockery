/**
 * ============================================================================
 * SF Crockery - GOOGLE APPS SCRIPT: CONTACT & WELCOME EMAIL SERVICE (v2)
 * ============================================================================
 * 
 * Yeh script Support Inquiry Reply aur New User Welcome emails ke liye hai.
 * 
 * ----------------------------------------------------------------------------
 * 🧪 TESTING INSTRUCTIONS (Pehle Isse Test Karein):
 * ----------------------------------------------------------------------------
 * 1. Upar toolbar mein function dropdown se "testSendContactAndWelcomeEmail" select karein.
 * 2. Run (▶️) button par click karein.
 * 3. Permissions allow karein agar prompt kare.
 * 4. Execution log dekhein: "✅ SUCCESS: Sent to zohaibuddin127@gmail.com".
 * 5. Apna Gmail inbox check karein.
 * 
 * ----------------------------------------------------------------------------
 * 🚀 DEPLOYMENT INSTRUCTIONS:
 * ----------------------------------------------------------------------------
 * 1. Top-right par "Deploy" -> "Manage deployments" (ya "New deployment") par jayein.
 * 2. Pencil icon ✏️ (Edit) dabayein.
 * 3. "Version": "New version" select karein.
 * 4. "Execute as": "Me (your email)"
 * 5. "Who has access": "Anyone" (Zaroori!).
 * 6. "Deploy" dabayein aur URL ko .env mein paste karein:
 *    APPS_SCRIPT_CONTACT_URL=https://script.google.com/macros/s/.../exec
 * ============================================================================
 */

var SECRET_API_KEY = "";

/**
 * 🧪 TEST FUNCTION: Isko Google Apps Script editor se direct Run (▶️) karke test karein.
 */
function testSendContactAndWelcomeEmail() {
  var testEmail = "zohaibuddin127@gmail.com";

  Logger.log("Testing Contact & Welcome dispatch to: " + testEmail);

  var result = executeSendContactOrWelcome({
    to: testEmail,
    action: "contact_reply",
    customerName: "Zohaib Uddin",
    inquirySubject: "Delivery to Karachi & Bubble Wrap Packing",
    replyMessage: "Dear Zohaib, thank you for reaching out. Yes, we deliver across Pakistan within 2-4 working days with multi-layer bubble wrap fragile protection."
  });

  Logger.log("Result: " + JSON.stringify(result));
  return result;
}

function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({
    status: "ok",
    service: "SF Crockery Contact & Welcome Email Service",
    testEmailConfigured: "zohaibuddin127@gmail.com",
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

    var rawEmail = payload.to || payload.email || payload.recipient || "";
    var recipientEmail = String(rawEmail).trim().toLowerCase();

    if (!recipientEmail || recipientEmail.indexOf("@") === -1) {
      return createJsonResponse(false, "Missing or invalid recipient email address.");
    }

    var sendResult = executeSendContactOrWelcome({
      to: recipientEmail,
      action: payload.action || payload.type || "contact_reply",
      customerName: payload.customerName || payload.name || recipientEmail.split("@")[0],
      inquirySubject: payload.inquirySubject || payload.subject || "Support Inquiry",
      replyMessage: payload.replyMessage || payload.message || payload.reply || "Thank you for contacting SF Crockery.",
      subject: payload.subject
    });

    return createJsonResponse(sendResult.success, sendResult.message, {
      recipient: recipientEmail,
      timestamp: new Date().toISOString()
    });

  } catch (globalErr) {
    return createJsonResponse(false, "Internal Error: " + globalErr.toString());
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function executeSendContactOrWelcome(data) {
  try {
    var recipient = data.to;
    var action = data.action;
    var customerName = data.customerName || "Customer";
    var subject;
    var htmlBody;
    var plainBody;

    if (action === "welcome") {
      subject = data.subject || "Welcome to SF Crockery! Elevate Your Dining Experience";
      htmlBody = generateWelcomeHtml(customerName);
      plainBody = "Welcome to SF Crockery, " + customerName + "! Discover our exclusive dinnerware and kitchen accessories.";
    } else {
      var inquirySubject = data.inquirySubject || "Customer Inquiry";
      var replyMessage = data.replyMessage;
      subject = data.subject || ("Response to your inquiry: " + inquirySubject + " - SF Crockery");
      htmlBody = generateContactReplyHtml(customerName, inquirySubject, replyMessage);
      plainBody = "SF Crockery Support Response\n\nDear " + customerName + ",\n\n" + replyMessage + "\n\nBest regards,\nSF Crockery Team";
    }

    try {
      GmailApp.sendEmail(recipient, subject, plainBody, {
        htmlBody: htmlBody,
        name: "SF Crockery"
      });
    } catch (gmailErr) {
      MailApp.sendEmail({
        to: recipient,
        subject: subject,
        body: plainBody,
        htmlBody: htmlBody,
        name: "SF Crockery"
      });
    }

    return {
      success: true,
      message: "Email successfully sent to " + recipient
    };
  } catch (err) {
    return {
      success: false,
      message: "Failed to dispatch email: " + err.toString()
    };
  }
}

function generateContactReplyHtml(customerName, subject, replyMessage) {
  var year = new Date().getFullYear();
  return '<!DOCTYPE html><html><head><meta charset="utf-8">' +
    '<style>body{margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;}.wrapper{width:100%;background:#f8fafc;padding:30px 10px;}.card{max-width:560px;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #e2e8f0;padding:30px;}.brand{font-size:24px;font-weight:900;color:#dc2626;}.reply-box{background:#f8fafc;border-left:4px solid #dc2626;padding:16px;margin:18px 0;font-size:14px;white-space:pre-wrap;line-height:1.6;}</style></head>' +
    '<body><div class="wrapper"><div class="card">' +
      '<div class="brand">SF Crockery</div>' +
      '<h2 style="font-size:18px;margin-top:16px;color:#0f172a;">Response to: ' + escapeHtml(subject) + '</h2>' +
      '<p style="font-size:14px;color:#334155;">Dear <strong>' + escapeHtml(customerName) + '</strong>,<br><br>Thank you for contacting SF Crockery Customer Support. In response to your inquiry:</p>' +
      '<div class="reply-box">' + escapeHtml(replyMessage) + '</div>' +
      '<p style="font-size:13px;color:#64748b;">If you need further help, reply to this email or WhatsApp us at +92 305 7157770.</p>' +
      '<div style="margin-top:24px;font-size:12px;color:#94a3b8;border-top:1px solid #f1f5f9;padding-top:12px;">&copy; ' + year + ' SF Crockery Pakistan.</div>' +
    '</div></div></body></html>';
}

function generateWelcomeHtml(customerName) {
  var year = new Date().getFullYear();
  return '<!DOCTYPE html><html><head><meta charset="utf-8">' +
    '<style>body{margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;}.wrapper{width:100%;background:#f8fafc;padding:30px 10px;}.card{max-width:560px;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #e2e8f0;padding:30px;}.brand{font-size:24px;font-weight:900;color:#dc2626;}</style></head>' +
    '<body><div class="wrapper"><div class="card">' +
      '<div class="brand">SF Crockery</div>' +
      '<h2 style="font-size:20px;color:#0f172a;margin-top:16px;">Welcome to SF Crockery! &#127881;</h2>' +
      '<p style="font-size:14px;color:#475569;line-height:1.6;">Dear <strong>' + escapeHtml(customerName) + '</strong>,<br><br>Welcome to Pakistan\'s premier crockery destination! Discover dinner sets, luxury cutlery, and organizers delivered safely to your doorstep.</p>' +
      '<div style="margin-top:24px;font-size:12px;color:#94a3b8;border-top:1px solid #f1f5f9;padding-top:12px;">WhatsApp Helpline: +92 305 7157770<br>&copy; ' + year + ' SF Crockery Pakistan.</div>' +
    '</div></div></body></html>';
}

function escapeHtml(text) {
  if (!text) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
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
