/**
 * ============================================================================
 * SM CROCKERY - GOOGLE APPS SCRIPT: ORDER STATUS UPDATE NOTIFICATION SERVICE (v1)
 * ============================================================================
 * 
 * Yeh script Admin dwara order status (processing, shipped, delivered, cancelled)
 * update hone par customer ko automated professional notification email bhejne ke liye hai.
 * 
 * ----------------------------------------------------------------------------
 * 🧪 TESTING INSTRUCTIONS (Pehle Isse Test Karein):
 * ----------------------------------------------------------------------------
 * 1. Upar toolbar mein function dropdown se "testSendOrderStatusUpdateEmail" select karein.
 * 2. Run (▶️) button par click karein.
 * 3. Permissions allow karein agar prompt kare.
 * 4. Execution log dekhein: "✅ SUCCESS: Order status update sent to zohaibuddin127@gmail.com".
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
 *    APPS_SCRIPT_STATUS_URL=https://script.google.com/macros/s/.../exec
 * ============================================================================
 */

var SECRET_API_KEY = "";

/**
 * 🧪 TEST FUNCTION: Isko Google Apps Script editor se direct Run (▶️) karke test karein.
 */
function testSendOrderStatusUpdateEmail() {
  var testEmail = "zohaibuddin127@gmail.com";
  var testOrderNumber = "SMC-" + Math.floor(100000 + Math.random() * 900000);

  Logger.log("Testing Order Status Update dispatch to: " + testEmail);

  var testData = {
    to: testEmail,
    orderNumber: testOrderNumber,
    customerName: "Zohaib Uddin",
    status: "shipped",
    paymentStatus: "Pending",
    trackingId: "TCS-99882211",
    message: "Your crockery parcel has been carefully packed with bubble wrap and handed to TCS Express."
  };

  var result = executeSendStatusUpdate(testData);
  Logger.log("Result: " + JSON.stringify(result));
  return result;
}

function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({
    status: "ok",
    service: "SM Crockery Order Status Notification Service",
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

    var recipientEmail = String(payload.to || payload.email || "").trim().toLowerCase();
    if (!recipientEmail || recipientEmail.indexOf("@") === -1) {
      return createJsonResponse(false, "Missing or invalid recipient email address.");
    }

    var sendResult = executeSendStatusUpdate(payload);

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

function executeSendStatusUpdate(data) {
  try {
    var recipient = String(data.to || data.email).trim().toLowerCase();
    var orderNumber = data.orderNumber || data.order_number || data.id || "SMC-Order";
    var status = String(data.status || "processing").toLowerCase();
    var customerName = data.customerName || data.name || "Valued Customer";
    var trackingId = data.trackingId || data.tracking_id || "";
    var paymentStatus = data.paymentStatus || data.payment_status || "";
    var customMessage = data.message || "";

    var statusTitle = "Order Update";
    var statusColor = "#2563eb"; // blue
    var statusBadgeText = "Status: Processing";

    if (status === "delivered") {
      statusTitle = "Delivered 🎉";
      statusColor = "#059669"; // emerald
      statusBadgeText = "Delivered Successfully";
    } else if (status === "shipped") {
      statusTitle = "Dispatched & In Transit 🚚";
      statusColor = "#4f46e5"; // indigo
      statusBadgeText = "Dispatched via TCS Express";
    } else if (status === "processing") {
      statusTitle = "Processing & Packaging 📦";
      statusColor = "#2563eb";
      statusBadgeText = "Packaging & Inspection";
    } else if (status === "cancelled") {
      statusTitle = "Cancelled ❌";
      statusColor = "#dc2626";
      statusBadgeText = "Order Cancelled";
    }

    var subject = data.subject || ("Order #" + orderNumber + " Update: " + statusTitle + " - SM Crockery");
    var htmlBody = data.html || generateStatusHtml({
      orderNumber: orderNumber,
      customerName: customerName,
      status: status,
      statusTitle: statusTitle,
      statusColor: statusColor,
      statusBadgeText: statusBadgeText,
      trackingId: trackingId,
      paymentStatus: paymentStatus,
      customMessage: customMessage
    });

    var plainBody = "SM Crockery - Order Update\n\n" +
      "Order Number: #" + orderNumber + "\n" +
      "Status: " + status.toUpperCase() + "\n" +
      (trackingId ? ("Tracking ID: " + trackingId + "\n") : "") +
      (paymentStatus ? ("Payment: " + paymentStatus + "\n") : "") +
      (customMessage ? ("Note: " + customMessage + "\n\n") : "\n") +
      "Thank you for choosing SM Crockery Pakistan.\n" +
      "WhatsApp Support: +92 305 7157770";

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
      message: "Order status update sent to " + recipient
    };
  } catch (err) {
    return {
      success: false,
      message: "Failed to dispatch status email: " + err.toString()
    };
  }
}

function generateStatusHtml(info) {
  var year = new Date().getFullYear();

  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<style>' +
      'body{margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;}' +
      '.wrapper{width:100%;table-layout:fixed;background-color:#f8fafc;padding:30px 10px;}' +
      '.card{max-width:580px;margin:0 auto;background-color:#ffffff;border-radius:14px;border:1px solid #e2e8f0;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.06);}' +
      '.header{background:#ffffff;padding:24px 30px 18px;border-bottom:2px solid #f1f5f9;}' +
      '.brand{font-size:22px;font-weight:900;color:#dc2626;letter-spacing:1.5px;text-transform:uppercase;}' +
      '.content{padding:30px;color:#1e293b;}' +
      '.badge{display:inline-block;background-color:#f1f5f9;color:' + info.statusColor + ';font-size:12px;font-weight:800;padding:6px 14px;border-radius:9999px;border:1px solid ' + info.statusColor + ';margin-bottom:14px;}' +
      '.info-box{background:#f8fafc;border-radius:10px;padding:16px;margin:20px 0;border:1px solid #e2e8f0;font-size:13px;line-height:1.7;color:#334155;}' +
      '.footer{background:#f8fafc;padding:20px 30px;text-align:center;font-size:12px;color:#94a3b8;border-top:1px solid #f1f5f9;line-height:1.6;}' +
    '</style></head><body>' +
    '<div class="wrapper"><div class="card">' +
      '<div class="header"><table style="width:100%;"><tr>' +
        '<td><span class="brand">SM Crockery</span></td>' +
        '<td style="text-align:right;font-family:monospace;font-size:13px;color:#64748b;font-weight:700;">#' + escapeHtml(info.orderNumber) + '</td>' +
      '</tr></table></div>' +
      '<div class="content">' +
        '<div class="badge">' + escapeHtml(info.statusBadgeText) + '</div>' +
        '<div style="font-size:20px;font-weight:800;color:#0f172a;margin-bottom:8px;">Dear ' + escapeHtml(info.customerName) + ',</div>' +
        '<div style="font-size:14px;color:#475569;line-height:1.6;">' +
          'We are writing to update you on the progress of your SM Crockery order <strong>#' + escapeHtml(info.orderNumber) + '</strong>.' +
        '</div>' +
        '<div class="info-box">' +
          '<strong>Current Status:</strong> <span style="font-weight:700;color:' + info.statusColor + ';">' + escapeHtml(info.statusTitle) + '</span><br>' +
          (info.trackingId ? ('<strong>Tracking ID:</strong> <span style="font-family:monospace;font-weight:700;color:#0f172a;">' + escapeHtml(info.trackingId) + '</span> (TCS Express)<br>') : '') +
          (info.paymentStatus ? ('<strong>Payment Status:</strong> ' + escapeHtml(info.paymentStatus) + '<br>') : '') +
          (info.customMessage ? ('<div style="margin-top:10px;padding-top:10px;border-top:1px dashed #cbd5e1;color:#1e293b;"><strong>Admin Message:</strong> ' + escapeHtml(info.customMessage) + '</div>') : '') +
        '</div>' +
        '<div style="font-size:13px;color:#64748b;line-height:1.5;">' +
          'If you have any questions or require special handling coordination, please message our dedicated customer helpline.' +
        '</div>' +
      '</div>' +
      '<div class="footer">' +
        'WhatsApp Helpline: <strong>+92 305 7157770</strong><br>' +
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
  var response = { success: success, message: message };
  if (extraData) {
    for (var key in extraData) {
      if (extraData.hasOwnProperty(key)) response[key] = extraData[key];
    }
  }
  return ContentService.createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}
