/**
 * ============================================================================
 * SM CROCKERY - GOOGLE APPS SCRIPT: OTP VERIFICATION EMAIL SERVICE (v2)
 * ============================================================================
 * 
 * Yeh script Registration, Login aur Checkout OTP verification emails ke liye hai.
 * 
 * ----------------------------------------------------------------------------
 * 🧪 TESTING INSTRUCTIONS (Pehle Isse Test Karein):
 * ----------------------------------------------------------------------------
 * 1. Upar toolbar mein function dropdown mein "testSendOtpEmail" select karein.
 * 2. Run (▶️) button par click karein.
 * 3. Pop-up aayega: "Authorization Required" -> "Review Permissions" dabayein.
 * 4. Apna Google account select karein -> "Advanced" -> "Go to ... (unsafe)" -> "Allow".
 * 5. Execution log mein dekhein: "✅ SUCCESS: Test OTP email sent to zohaibuddin127@gmail.com".
 * 6. Apna Gmail inbox check karein!
 * 
 * ----------------------------------------------------------------------------
 * 🚀 DEPLOYMENT INSTRUCTIONS (Zaroori Steps):
 * ----------------------------------------------------------------------------
 * 1. Jab test chal jaye to top-right par "Deploy" -> "Manage deployments" par click karein.
 *    (Agar pehli bar kar rahe hain to "New deployment").
 * 2. Pencil icon ✏️ (Edit) par click karein.
 * 3. "Version": select karein "New version" (⚠️ Yeh laazmi hai taake naya code active ho!).
 * 4. "Execute as": "Me (your email)"
 * 5. "Who has access": "Anyone" (⚠️ ZAROORI: "Anyone" hi hona chahiye!).
 * 6. "Deploy" button dabayein.
 * 7. Jo Web App URL milega, usko .env mein paste karein:
 *    APPS_SCRIPT_OTP_URL=https://script.google.com/macros/s/.../exec
 * ============================================================================
 */

// Optional Secret API Key (Default empty - agar secret use na karna ho to empty rehne dein)
var SECRET_API_KEY = "";

/**
 * 🧪 TEST FUNCTION: Isko Google Apps Script editor se direct Run (▶️) karke test karein.
 * Yeh function turant zohaibuddin127@gmail.com par real OTP email bhejega.
 */
function testSendOtpEmail() {
  var testEmail = "zohaibuddin127@gmail.com";
  var testOtp = "749215";
  var testPurpose = "Signup & Checkout Verification";
  var testName = "Zohaib Uddin";

  Logger.log("Testing OTP email dispatch to: " + testEmail);

  var result = executeSendOtp({
    to: testEmail,
    otp: testOtp,
    purpose: testPurpose,
    customerName: testName,
    expiryMinutes: 15
  });

  Logger.log("Result: " + JSON.stringify(result));
  return result;
}

/**
 * Handles HTTP GET - Health check to verify Web App is active
 */
function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({
    status: "ok",
    service: "SM Crockery OTP Verification Email Service",
    testEmailConfigured: "zohaibuddin127@gmail.com",
    timestamp: new Date().toISOString()
  })).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Handles HTTP POST - Receives OTP dispatch from Backend API or Ingest
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(15000);

  try {
    var payload = {};

    // 1. Parse JSON from post body
    if (e && e.postData && e.postData.contents) {
      try {
        payload = JSON.parse(e.postData.contents);
      } catch (parseErr) {
        // Try fallback if urlencoded
        payload = e.parameter || {};
      }
    } else if (e && e.parameter) {
      payload = e.parameter;
    }

    // 2. Safe Secret Key validation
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

    // 3. Extract and normalize recipient email
    var rawEmail = payload.to || payload.email || payload.recipient || "";
    var recipientEmail = String(rawEmail).trim().toLowerCase();

    if (!recipientEmail || recipientEmail.indexOf("@") === -1) {
      return createJsonResponse(false, "Missing or invalid recipient email address. Received: '" + rawEmail + "'");
    }

    // 4. Extract 6-digit OTP
    var otpCode = payload.otp || payload.otpCode || payload.code;
    if (!otpCode) {
      return createJsonResponse(false, "Missing OTP verification code in request payload.");
    }

    // 5. Send Email
    var sendResult = executeSendOtp({
      to: recipientEmail,
      otp: String(otpCode).trim(),
      purpose: payload.purpose || "Verification",
      customerName: payload.customerName || payload.name || recipientEmail.split("@")[0],
      expiryMinutes: payload.expiryMinutes || 15,
      subject: payload.subject
    });

    return createJsonResponse(sendResult.success, sendResult.message, {
      recipient: recipientEmail,
      timestamp: new Date().toISOString()
    });

  } catch (globalErr) {
    return createJsonResponse(false, "Internal Script Error: " + globalErr.toString());
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

/**
 * Core function that generates template and sends via GmailApp / MailApp
 */
function executeSendOtp(data) {
  try {
    var recipient = data.to;
    var otp = data.otp;
    var purpose = data.purpose || "Verification";
    var customerName = data.customerName || "Customer";
    var expiryMinutes = data.expiryMinutes || 15;
    var subject = data.subject || (otp + " is your SM Crockery " + purpose + " Code");

    var htmlBody = generateOtpHtmlTemplate(otp, purpose, customerName, expiryMinutes);
    var plainBody = "SM Crockery Verification\n\n" +
      "Hello " + customerName + ",\n\n" +
      "Your verification code for " + purpose + " is: " + otp + "\n\n" +
      "This code is valid for " + expiryMinutes + " minutes.\n" +
      "Never share this OTP with anyone.\n\n" +
      "SM Crockery Pakistan";

    // Primary: GmailApp (sends directly from Gmail and stores in Sent folder)
    try {
      GmailApp.sendEmail(recipient, subject, plainBody, {
        htmlBody: htmlBody,
        name: "SM Crockery"
      });
    } catch (gmailErr) {
      // Secondary fallback: MailApp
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
      message: "OTP successfully sent to " + recipient
    };
  } catch (err) {
    return {
      success: false,
      message: "Failed to dispatch email: " + err.toString()
    };
  }
}

/**
 * Responsive Branded HTML Template
 */
function generateOtpHtmlTemplate(otpCode, purpose, customerName, expiryMinutes) {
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
      '.otp-box{background:#fef2f2;border:2px dashed #dc2626;border-radius:12px;padding:22px 16px;text-align:center;margin:24px 0;}' +
      '.otp-title{font-size:11px;font-weight:800;color:#991b1b;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;}' +
      '.otp-number{font-family:"Courier New",Courier,monospace;font-size:40px;font-weight:800;letter-spacing:8px;color:#dc2626;margin:0;}' +
      '.otp-expiry{font-size:12px;font-weight:600;color:#b91c1c;margin-top:8px;}' +
      '.notice{background:#f8fafc;border-left:3px solid #64748b;padding:12px 14px;border-radius:0 6px 6px 0;font-size:12px;color:#64748b;line-height:1.5;margin-top:20px;}' +
      '.footer{background:#f8fafc;padding:20px 30px;text-align:center;font-size:12px;color:#94a3b8;border-top:1px solid #f1f5f9;line-height:1.6;}' +
    '</style></head><body>' +
    '<div class="wrapper"><div class="card">' +
      '<div class="header">' +
        '<h1 class="brand">SM Crockery</h1>' +
        '<div class="tagline">Kitchen &bull; Dining &bull; Tableware &bull; Pakistan</div>' +
      '</div>' +
      '<div class="content">' +
        '<div style="font-size:16px;font-weight:700;color:#0f172a;margin-bottom:8px;">Hello ' + escapeHtml(customerName) + ',</div>' +
        '<div style="font-size:14px;line-height:1.6;color:#475569;">' +
          'Use the 6-digit one-time verification code below to authorize your <strong>' + escapeHtml(purpose) + '</strong> on SM Crockery.' +
        '</div>' +
        '<div class="otp-box">' +
          '<div class="otp-title">Verification Code</div>' +
          '<div class="otp-number">' + escapeHtml(otpCode) + '</div>' +
          '<div class="otp-expiry">&#9201; Valid for ' + escapeHtml(String(expiryMinutes)) + ' minutes</div>' +
        '</div>' +
        '<div class="notice">' +
          '<strong>Security Notice:</strong> Never share this OTP with anyone. SM Crockery will never call or message asking for your code.' +
        '</div>' +
      '</div>' +
      '<div class="footer">' +
        'Need help? WhatsApp support at <strong>+92 305 7157770</strong><br>' +
        '&copy; ' + year + ' SM Crockery Pakistan. Delivering elegance nationwide.' +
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
  var response = {
    success: success,
    message: message
  };
  if (extraData) {
    for (var key in extraData) {
      if (extraData.hasOwnProperty(key)) {
        response[key] = extraData[key];
      }
    }
  }
  return ContentService.createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}
