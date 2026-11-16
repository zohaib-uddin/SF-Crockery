/**
 * ============================================================================
 * SM CROCKERY - GOOGLE APPS SCRIPT: FORGOT PASSWORD EMAIL SERVICE (v2)
 * ============================================================================
 * 
 * Yeh script Password Reset links aur tokens emails par bhejane ke liye hai.
 * 
 * ----------------------------------------------------------------------------
 * 🧪 TESTING INSTRUCTIONS (Pehle Isse Test Karein):
 * ----------------------------------------------------------------------------
 * 1. Upar toolbar mein function dropdown se "testSendPasswordResetEmail" select karein.
 * 2. Run (▶️) button par click karein.
 * 3. Permissions pop-up aye to "Review Permissions" -> "Advanced" -> "Allow" karein.
 * 4. Execution log dekhein: "✅ SUCCESS: Test Password Reset sent to zohaibuddin127@gmail.com".
 * 5. Apna Gmail inbox check karein.
 * 
 * ----------------------------------------------------------------------------
 * 🚀 DEPLOYMENT INSTRUCTIONS:
 * ----------------------------------------------------------------------------
 * 1. Top-right par "Deploy" -> "Manage deployments" (ya "New deployment") par jayein.
 * 2. Pencil icon ✏️ (Edit) dabayein.
 * 3. "Version": "New version" select karein.
 * 4. "Execute as": "Me (your email)"
 * 5. "Who has access": "Anyone" (Zaroori hai!).
 * 6. "Deploy" dabayein aur URL ko .env mein paste karein:
 *    APPS_SCRIPT_FORGOT_PASSWORD_URL=https://script.google.com/macros/s/.../exec
 * ============================================================================
 */

var SECRET_API_KEY = "";

/**
 * 🧪 TEST FUNCTION: Isko Google Apps Script editor se direct Run (▶️) karke test karein.
 */
function testSendPasswordResetEmail() {
  var testEmail = "zohaibuddin127@gmail.com";
  var testLink = "https://smcrockery.pk/reset-password?token=test_reset_token_123456";
  var testCode = "481029";
  var testName = "Zohaib Uddin";

  Logger.log("Testing Password Reset email dispatch to: " + testEmail);

  var result = executeSendPasswordReset({
    to: testEmail,
    resetLink: testLink,
    resetCode: testCode,
    customerName: testName,
    expiryMinutes: 60
  });

  Logger.log("Result: " + JSON.stringify(result));
  return result;
}

function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({
    status: "ok",
    service: "SM Crockery Password Reset Email Service",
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

    var resetLink = payload.resetLink || payload.reset_link || payload.url || "";
    var resetCode = payload.resetCode || payload.reset_code || payload.token || "";

    if (!resetLink && !resetCode) {
      return createJsonResponse(false, "Either resetLink or resetCode is required to reset password.");
    }

    var sendResult = executeSendPasswordReset({
      to: recipientEmail,
      resetLink: resetLink,
      resetCode: resetCode,
      customerName: payload.customerName || payload.name || recipientEmail.split("@")[0],
      expiryMinutes: payload.expiryMinutes || 60,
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

function executeSendPasswordReset(data) {
  try {
    var recipient = data.to;
    var resetLink = data.resetLink;
    var resetCode = data.resetCode;
    var customerName = data.customerName || "Customer";
    var expiryMinutes = data.expiryMinutes || 60;
    var subject = data.subject || "Reset Your SM Crockery Password";

    var htmlBody = generatePasswordResetHtml(resetLink, resetCode, customerName, expiryMinutes);
    var plainBody = "SM Crockery - Password Reset\n\n" +
      "Hello " + customerName + ",\n\n" +
      "We received a request to reset your password.\n\n" +
      (resetLink ? ("Reset Link:\n" + resetLink + "\n\n") : "") +
      (resetCode ? ("Reset Code: " + resetCode + "\n\n") : "") +
      "Valid for " + expiryMinutes + " minutes.\n\n" +
      "SM Crockery Pakistan";

    try {
      GmailApp.sendEmail(recipient, subject, plainBody, {
        htmlBody: htmlBody,
        name: "SM Crockery"
      });
    } catch (gmailErr) {
      MailApp.sendEmail({
        to: recipient,
        subject: subject,
        body: plainBody,
        htmlBody: htmlBody,
        name: "SM Crockery"
      });
    }

    return {
      success: true,
      message: "Password reset email sent to " + recipient
    };
  } catch (err) {
    return {
      success: false,
      message: "Failed to dispatch reset email: " + err.toString()
    };
  }
}

function generatePasswordResetHtml(resetLink, resetCode, customerName, expiryMinutes) {
  var year = new Date().getFullYear();

  return '<!DOCTYPE html>' +
    '<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<style>' +
      'body{margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;}' +
      '.wrapper{width:100%;table-layout:fixed;background-color:#f8fafc;padding:30px 10px;}' +
      '.card{max-width:540px;margin:0 auto;background-color:#ffffff;border-radius:14px;border:1px solid #e2e8f0;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.06);}' +
      '.header{background:#ffffff;padding:26px 30px 18px;border-bottom:2px solid #f1f5f9;text-align:center;}' +
      '.brand{font-size:24px;font-weight:900;color:#dc2626;letter-spacing:1.5px;text-transform:uppercase;margin:0;}' +
      '.tagline{font-size:11px;color:#64748b;letter-spacing:0.5px;margin-top:4px;text-transform:uppercase;}' +
      '.content{padding:30px;color:#1e293b;}' +
      '.btn-container{text-align:center;margin:28px 0;}' +
      '.reset-btn{display:inline-block;background-color:#dc2626;color:#ffffff !important;text-decoration:none;font-size:15px;font-weight:700;padding:14px 32px;border-radius:8px;box-shadow:0 4px 10px rgba(220,38,38,0.25);}' +
      '.code-box{background:#fef2f2;border:1px dashed #dc2626;border-radius:8px;padding:16px;text-align:center;margin:20px 0;}' +
      '.code-text{font-family:monospace;font-size:26px;font-weight:800;color:#dc2626;letter-spacing:4px;}' +
      '.url-fallback{word-break:break-all;font-size:12px;color:#64748b;background:#f1f5f9;padding:12px;border-radius:6px;margin-top:20px;line-height:1.4;}' +
      '.footer{background:#f8fafc;padding:20px 30px;text-align:center;font-size:12px;color:#94a3b8;border-top:1px solid #f1f5f9;line-height:1.6;}' +
    '</style></head><body>' +
    '<div class="wrapper"><div class="card">' +
      '<div class="header">' +
        '<h1 class="brand">SM Crockery</h1>' +
        '<div class="tagline">Account Security &bull; Pakistan</div>' +
      '</div>' +
      '<div class="content">' +
        '<div style="font-size:18px;font-weight:700;color:#0f172a;margin-bottom:10px;">Reset Your Password</div>' +
        '<div style="font-size:14px;line-height:1.6;color:#475569;">' +
          'Hello ' + escapeHtml(customerName) + ',<br><br>' +
          'We received a request to reset your SM Crockery account password. Click the button below to choose your new password.' +
        '</div>' +
        (resetLink ? (
          '<div class="btn-container">' +
            '<a href="' + escapeHtml(resetLink) + '" target="_blank" class="reset-btn">Reset Password Now</a>' +
            '<div style="font-size:12px;color:#64748b;margin-top:10px;">Valid for ' + escapeHtml(String(expiryMinutes)) + ' minutes</div>' +
          '</div>'
        ) : '') +
        (resetCode ? (
          '<div class="code-box">' +
            '<div style="font-size:12px;color:#7f1d1d;margin-bottom:6px;">Your Reset Code</div>' +
            '<div class="code-text">' + escapeHtml(resetCode) + '</div>' +
          '</div>'
        ) : '') +
        (resetLink ? (
          '<div class="url-fallback">' +
            'If the button does not work, copy this link into your browser:<br>' +
            '<a href="' + escapeHtml(resetLink) + '" style="color:#dc2626;">' + escapeHtml(resetLink) + '</a>' +
          '</div>'
        ) : '') +
        '<div style="font-size:12px;color:#64748b;margin-top:20px;border-top:1px solid #f1f5f9;padding-top:16px;">' +
          'If you did not make this request, you can safely ignore this email. Your account remains completely secure.' +
        '</div>' +
      '</div>' +
      '<div class="footer">' +
        'Need help? WhatsApp: +92 305 7157770<br>' +
        '&copy; ' + year + ' SM Crockery Pakistan. All rights reserved.' +
      '</div>' +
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
