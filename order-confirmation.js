/**
 * ============================================================================
 * SF Crockery - GOOGLE APPS SCRIPT: ORDER CONFIRMATION EMAIL SERVICE (v2)
 * ============================================================================
 * 
 * Yeh script Order Placed hone par instant itemized invoice emails bhejane ke liye hai.
 * 
 * ----------------------------------------------------------------------------
 * 🧪 TESTING INSTRUCTIONS (Pehle Isse Test Karein):
 * ----------------------------------------------------------------------------
 * 1. Upar toolbar mein function dropdown se "testSendOrderConfirmationEmail" select karein.
 * 2. Run (▶️) button par click karein.
 * 3. Permissions allow karein agar prompt kare.
 * 4. Execution log dekhein: "✅ SUCCESS: Order confirmation sent to zohaibuddin127@gmail.com".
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
 *    APPS_SCRIPT_ORDER_URL=https://script.google.com/macros/s/.../exec
 * ============================================================================
 */

var SECRET_API_KEY = "";

/**
 * 🧪 TEST FUNCTION: Isko Google Apps Script editor se direct Run (▶️) karke test karein.
 */
function testSendOrderConfirmationEmail() {
  var testEmail = "zohaibuddin127@gmail.com";
  var testOrderNumber = "SMC-" + Math.floor(100000 + Math.random() * 900000);

  Logger.log("Testing Order confirmation dispatch to: " + testEmail);

  var testOrder = {
    orderNumber: testOrderNumber,
    customerName: "Zohaib Uddin",
    subtotal: 9500,
    discount_amount: 500,
    coupon_code: "SMWELCOME",
    shipping_fee: 0,
    total_amount: 9000,
    payment_method: "Cash on Delivery",
    shipping_address: {
      fullName: "Zohaib Uddin",
      phone: "+92 305 7157770",
      address: "House 42, Block 13-D, Gulshan-e-Iqbal",
      city: "Karachi",
      province: "Sindh",
      postalCode: "75300"
    },
    items: [
      {
        name: "Royal Porcelain 24-Piece Dinner Set (Emerald Gold)",
        quantity: 1,
        price: 7500,
        image: "https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=300"
      },
      {
        name: "Luxury 24-Piece Stainless Steel Cutlery Set",
        quantity: 1,
        price: 2000,
        image: "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?w=300"
      }
    ]
  };

  var result = executeSendOrderConfirmation({
    to: testEmail,
    order: testOrder
  });

  Logger.log("Result: " + JSON.stringify(result));
  return result;
}

function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({
    status: "ok",
    service: "SF Crockery Order Confirmation Email Service",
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

    var rawEmail = payload.to || payload.email || (payload.order && payload.order.shipping_address && payload.order.shipping_address.email) || "";
    var recipientEmail = String(rawEmail).trim().toLowerCase();

    if (!recipientEmail || recipientEmail.indexOf("@") === -1) {
      return createJsonResponse(false, "Missing or invalid recipient email address.");
    }

    var orderData = payload.order || payload;
    var sendResult = executeSendOrderConfirmation({
      to: recipientEmail,
      order: orderData,
      html: payload.html,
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

function executeSendOrderConfirmation(data) {
  try {
    var recipient = data.to;
    var order = data.order || {};
    var orderNumber = order.orderNumber || order.order_number || order.id || ("SMC-" + Math.floor(100000 + Math.random() * 900000));
    var subject = data.subject || ("Order Confirmed! #" + orderNumber + " - SF Crockery");

    var htmlBody = data.html || generateOrderConfirmationHtml(order, orderNumber);
    var plainBody = "SF Crockery - Order Confirmed!\n\n" +
      "Order Number: #" + orderNumber + "\n" +
      "Total Amount: Rs. " + (order.total_amount || order.totalAmount || order.total || 0) + "\n\n" +
      "Thank you for shopping with SF Crockery. Your items are being packed.\n" +
      "WhatsApp Support: +92 305 7157770\n\n" +
      "SF Crockery Pakistan";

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
      message: "Order confirmation email sent to " + recipient
    };
  } catch (err) {
    return {
      success: false,
      message: "Failed to dispatch order confirmation: " + err.toString()
    };
  }
}

function generateOrderConfirmationHtml(order, orderNumber) {
  var year = new Date().getFullYear();
  var items = Array.isArray(order.items) ? order.items : [];
  var shippingAddr = order.shipping_address || order.shippingAddress || {};
  var customerName = shippingAddr.fullName || shippingAddr.full_name || order.customerName || "Valued Customer";
  var paymentMethod = order.payment_method || order.paymentMethod || "Cash on Delivery";
  var subtotal = Number(order.subtotal || 0);
  var discount = Number(order.discount_amount || order.discountAmount || 0);
  var couponCode = order.coupon_code || order.couponCode || "";
  var shippingFee = Number(order.shipping_fee !== undefined ? order.shipping_fee : (order.shippingFee !== undefined ? order.shippingFee : 0));
  var totalAmount = Number(order.total_amount || order.totalAmount || order.total || (subtotal - discount + shippingFee));

  var itemsHtml = "";
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    var title = it.name || it.product_name || (it.product && it.product.title) || (it.product && it.product.name) || "Crockery Item";
    var qty = it.quantity || 1;
    var price = Number(it.price || it.discountedPrice || (it.product && it.product.discountedPrice) || 0);
    var image = it.image || it.product_image || it.imageUrl || (it.product && it.product.imageUrl) || "";

    // Gmail requires absolute HTTPS URLs; resolve relative local asset paths to reliable hosted crockery images
    if (!image || String(image).indexOf("http") !== 0) {
      var lowerTitle = String(title).toLowerCase();
      if (lowerTitle.indexOf("cutlery") !== -1 || lowerTitle.indexOf("spoon") !== -1 || lowerTitle.indexOf("fork") !== -1) {
        image = "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?w=300&auto=format&fit=crop&q=80";
      } else if (lowerTitle.indexOf("glass") !== -1 || lowerTitle.indexOf("dispenser") !== -1 || lowerTitle.indexOf("bottle") !== -1) {
        image = "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=300&auto=format&fit=crop&q=80";
      } else if (lowerTitle.indexOf("tray") !== -1 || lowerTitle.indexOf("organizer") !== -1 || lowerTitle.indexOf("wood") !== -1) {
        image = "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=300&auto=format&fit=crop&q=80";
      } else {
        image = "https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=300&auto=format&fit=crop&q=80";
      }
    }

    itemsHtml += '<tr><td style="padding:12px 0;border-bottom:1px solid #f1f5f9;"><table style="width:100%;border-collapse:collapse;"><tr>' +
      (image ? ('<td style="width:52px;vertical-align:top;"><img src="' + escapeHtml(image) + '" style="width:44px;height:44px;object-fit:cover;border-radius:8px;border:1px solid #e2e8f0;display:block;" alt="' + escapeHtml(title) + '"></td>') : '') +
      '<td style="vertical-align:middle;padding-left:' + (image ? '12px' : '0') + ';"><div style="font-size:13px;font-weight:700;color:#0f172a;">' + escapeHtml(title) + '</div><div style="font-size:12px;color:#64748b;">Qty: ' + qty + ' &times; Rs. ' + formatNumber(price) + '</div></td>' +
      '<td style="text-align:right;vertical-align:middle;font-size:13px;font-weight:800;color:#0f172a;">Rs. ' + formatNumber(price * qty) + '</td>' +
    '</tr></table></td></tr>';
  }

  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<style>' +
      'body{margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;}' +
      '.wrapper{width:100%;table-layout:fixed;background-color:#f8fafc;padding:30px 10px;}' +
      '.card{max-width:580px;margin:0 auto;background-color:#ffffff;border-radius:14px;border:1px solid #e2e8f0;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.06);}' +
      '.header{background:#ffffff;padding:24px 30px 18px;border-bottom:2px solid #f1f5f9;}' +
      '.brand{font-size:22px;font-weight:900;color:#dc2626;letter-spacing:1.5px;text-transform:uppercase;}' +
      '.content{padding:30px;color:#1e293b;}' +
      '.badge{display:inline-block;background-color:#ecfdf5;color:#047857;font-size:12px;font-weight:700;padding:5px 12px;border-radius:9999px;border:1px solid #a7f3d0;margin-bottom:14px;}' +
      '.section-title{font-size:11px;font-weight:800;color:#0f172a;text-transform:uppercase;letter-spacing:1px;border-bottom:2px solid #f1f5f9;padding-bottom:6px;margin:22px 0 10px;}' +
      '.total-row{font-size:16px!important;font-weight:800!important;color:#0f172a!important;border-top:2px solid #0f172a;padding-top:10px!important;}' +
      '.address-box{background:#f8fafc;border-radius:8px;padding:14px;font-size:13px;color:#334155;line-height:1.6;border:1px solid #f1f5f9;}' +
      '.footer{background:#f8fafc;padding:20px 30px;text-align:center;font-size:12px;color:#94a3b8;border-top:1px solid #f1f5f9;line-height:1.6;}' +
    '</style></head><body>' +
    '<div class="wrapper"><div class="card">' +
      '<div class="header"><div style="display:flex;justify-content:space-between;align-items:center;"><span class="brand">SF Crockery</span><span style="font-family:monospace;font-size:13px;color:#64748b;font-weight:700;">#' + escapeHtml(orderNumber) + '</span></div></div>' +
      '<div class="content">' +
        '<div class="badge">&#10003; Order Confirmed &bull; Preparing Shipment</div>' +
        '<div style="font-size:18px;font-weight:800;color:#0f172a;margin-bottom:6px;">Thank You, ' + escapeHtml(customerName) + '!</div>' +
        '<div style="font-size:14px;color:#475569;line-height:1.5;">Your order has been placed. Our team is carefully packaging your crockery with fragile bubble-wrap protection.</div>' +
        '<div class="section-title">Order Items</div>' +
        '<table style="width:100%;border-collapse:collapse;">' + (itemsHtml || '<tr><td style="padding:10px 0;color:#64748b;font-size:13px;">Items included in invoice</td></tr>') + '</table>' +
        '<table style="width:100%;margin-top:14px;">' +
          '<tr><td style="font-size:13px;color:#64748b;padding:4px 0;">Subtotal</td><td style="text-align:right;font-weight:700;font-size:13px;color:#0f172a;">Rs. ' + formatNumber(subtotal) + '</td></tr>' +
          (discount > 0 ? ('<tr><td style="font-size:13px;color:#dc2626;padding:4px 0;">Discount ' + (couponCode ? ('(' + escapeHtml(couponCode) + ')') : '') + '</td><td style="text-align:right;font-weight:700;color:#dc2626;font-size:13px;">- Rs. ' + formatNumber(discount) + '</td></tr>') : '') +
          '<tr><td style="font-size:13px;color:#64748b;padding:4px 0;">Delivery Fee</td><td style="text-align:right;font-weight:700;font-size:13px;">' + (shippingFee === 0 ? '<span style="color:#047857;">FREE</span>' : ('Rs. ' + formatNumber(shippingFee))) + '</td></tr>' +
          '<tr><td class="total-row">Total Payable</td><td class="total-row" style="text-align:right;">Rs. ' + formatNumber(totalAmount) + '</td></tr>' +
        '</table>' +
        '<div class="section-title">Shipping &amp; Delivery Details</div>' +
        '<div class="address-box">' +
          '<strong>Recipient:</strong> ' + escapeHtml(customerName) + '<br>' +
          '<strong>Phone:</strong> ' + escapeHtml(shippingAddr.phone || order.phone || 'N/A') + '<br>' +
          '<strong>Address:</strong> ' + escapeHtml(shippingAddr.address || '') + ', ' + escapeHtml(shippingAddr.city || '') + '<br>' +
          '<strong>Payment:</strong> ' + escapeHtml(paymentMethod) + '<br>' +
          '<strong>Courier:</strong> 2 &ndash; 4 Working Days (TCS / Trax Express)' +
        '</div>' +
      '</div>' +
      '<div class="footer">WhatsApp Helpline: <strong>+92 305 7157770</strong><br>&copy; ' + year + ' SF Crockery Pakistan. Delivering elegance nationwide.</div>' +
    '</div></div></body></html>';
}

function formatNumber(num) {
  return Number(num || 0).toLocaleString("en-US");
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
