import { jsPDF } from 'jspdf';
import { FREE_DELIVERY_THRESHOLD, STANDARD_DELIVERY_FEE } from './formatters.ts';

export interface InvoiceAddress {
  fullName?: string;
  full_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  streetAddress?: string;
  street_address?: string;
  houseApartment?: string;
  house_apartment?: string;
  landmark?: string;
  city?: string;
  province?: string;
  postalCode?: string;
  postal_code?: string;
  country?: string;
  special_instructions?: string;
}

export interface InvoiceData {
  orderNumber: string;
  orderId?: string | number;
  invoiceId?: string;
  invoice_id?: string;
  date?: string;
  status?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  trackingId?: string;
  customer?: {
    name?: string;
    email?: string;
    phone?: string;
  };
  contactEmail?: string;
  contactPhone?: string;
  step2Phone?: string;
  isVerified?: boolean;
  shippingAddress?: InvoiceAddress;
  billingAddress?: InvoiceAddress;
  items: Array<{
    name?: string;
    product_name?: string;
    title?: string;
    category?: string;
    category_name?: string;
    quantity: number;
    price: number | string;
    image?: string;
    imageUrl?: string;
    product_image?: string;
    product?: any;
  }>;
  subtotal: number;
  discountAmount?: number;
  couponCode?: string;
  shippingFee: number;
  totalAmount: number;
}

const formatFullStreet = (addr: InvoiceAddress): string => {
  const street = addr.streetAddress || addr.street_address || addr.address || '';
  const house = addr.houseApartment || addr.house_apartment || '';
  const landmark = addr.landmark || '';
  const parts = [street, house, landmark ? `Near ${landmark}` : '']
    .map((v) => String(v || '').trim())
    .filter(Boolean);
  if (parts.length > 0) return Array.from(new Set(parts)).join(', ');
  return 'Address on record';
};

const normalizeInvoiceInput = (raw: any): InvoiceData => {
  if (!raw) {
    return {
      orderNumber: 'SMC-000',
      invoiceId: 'INV-000',
      items: [],
      subtotal: 0,
      shippingFee: 0,
      totalAmount: 0,
    };
  }

  let sAddr = raw.shippingAddress || raw.shipping_address || {};
  if (typeof sAddr === 'string') {
    try {
      sAddr = JSON.parse(sAddr);
    } catch {
      sAddr = { address: sAddr };
    }
  }

  let bAddr = raw.billingAddress || raw.billing_address || sAddr;
  if (typeof bAddr === 'string') {
    try {
      bAddr = JSON.parse(bAddr);
    } catch {
      bAddr = sAddr;
    }
  }

  const orderNumber = String(raw.orderNumber || raw.order_number || raw.id || 'SMC-000');
  const invoiceId = String(
    raw.invoiceId || raw.invoice_id || `INV-${orderNumber.replace(/^SMC-/i, '')}`
  );

  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const items = rawItems.map((it: any) => {
    const prod = it.product || {};
    return {
      name: it.name || it.product_name || it.title || prod.title || prod.name || 'Crockery Item',
      category:
        it.category_name ||
        it.category ||
        prod.category ||
        prod.category_name ||
        'Crockery',
      quantity: Number(it.quantity || 1),
      price: Number(it.price ?? prod.discountedPrice ?? prod.price ?? 0),
      image:
        it.product_image ||
        it.image ||
        it.imageUrl ||
        prod.imageUrl ||
        prod.image ||
        (Array.isArray(prod.images) ? prod.images[0] : ''),
    };
  });

  const itemsSubtotal = items.reduce(
    (sum: number, it: any) => sum + Number(it.price || 0) * Number(it.quantity || 1),
    0
  );
  const rawSubtotal = raw.subtotal;
  const subtotal =
    rawSubtotal !== undefined && rawSubtotal !== null && rawSubtotal !== '' && Number.isFinite(Number(rawSubtotal))
      ? Number(rawSubtotal)
      : itemsSubtotal;

  const rawDiscount = raw.discountAmount ?? raw.discount_amount;
  const discountAmount =
    rawDiscount !== undefined && rawDiscount !== null && rawDiscount !== '' && Number.isFinite(Number(rawDiscount))
      ? Number(rawDiscount)
      : 0;

  const rawShipping = raw.shippingFee ?? raw.shipping_fee ?? raw.shipping;
  const shippingFee =
    rawShipping !== undefined && rawShipping !== null && rawShipping !== '' && Number.isFinite(Number(rawShipping))
      ? Number(rawShipping)
      : subtotal >= FREE_DELIVERY_THRESHOLD || subtotal === 0
      ? 0
      : STANDARD_DELIVERY_FEE;

  const rawTotal = raw.totalAmount ?? raw.total_amount ?? raw.total;
  const totalAmount =
    rawTotal !== undefined && rawTotal !== null && rawTotal !== '' && Number.isFinite(Number(rawTotal))
      ? Number(rawTotal)
      : Math.max(0, subtotal - discountAmount + shippingFee);

  return {
    orderNumber,
    orderId: raw.orderId ?? raw.id,
    invoiceId,
    date: raw.date || raw.createdAt || raw.created_at,
    status: raw.status || 'Pending',
    paymentStatus: raw.paymentStatus || raw.payment_status || 'Pending',
    paymentMethod: raw.paymentMethod || raw.payment_method || 'Cash on Delivery',
    trackingId: raw.trackingId || raw.tracking_id || raw.trackingNumber || '',
    customer: raw.customer,
    contactEmail: raw.contactEmail || raw.contact_email || sAddr.email,
    contactPhone: raw.contactPhone || raw.contact_phone,
    step2Phone: raw.step2Phone || raw.step2_phone || sAddr.phone,
    isVerified: raw.isVerified !== undefined ? raw.isVerified : raw.is_verified !== false,
    shippingAddress: sAddr,
    billingAddress: bAddr,
    items,
    subtotal,
    discountAmount,
    couponCode: raw.couponCode || raw.coupon_code || '',
    shippingFee,
    totalAmount,
  };
};

const fetchImageAsDataUrl = async (rawUrl?: string): Promise<string | null> => {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const url = rawUrl.trim();
  if (!url) return null;
  if (url.startsWith('data:image/jpeg') || url.startsWith('data:image/png')) {
    return url;
  }

  const resolvedUrl =
    url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')
      ? url
      : `${window.location.origin}${url.startsWith('/') ? '' : '/'}${url}`;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 3500);

    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const size = 96;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        const ratio = Math.min(size / (img.width || size), size / (img.height || size));
        const w = (img.width || size) * ratio;
        const h = (img.height || size) * ratio;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };

    img.src = resolvedUrl;
  });
};

/**
 * Generates and triggers high-quality PDF invoice download for SM Crockery orders.
 */
export const downloadOrderInvoicePdf = async (rawOrder: InvoiceData | any): Promise<void> => {
  const order = normalizeInvoiceInput(rawOrder);

  // Preload all product images concurrently (CORS-safe with crisp fallback)
  const itemImages = await Promise.all(
    order.items.map((it) => fetchImageAsDataUrl(it.image))
  );

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  // 1. Header Banner & Branding
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(margin, y, contentWidth, 26, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('SM CROCKERY PAKISTAN', margin + 6, y + 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225); // slate-300
  doc.text('Premium Kitchenware, Dinner Sets & Dining Accessories', margin + 6, y + 16);
  doc.text('WhatsApp: +92 305 7157770 | sales@smcrockery.pk', margin + 6, y + 21);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(239, 68, 68); // red-500
  doc.text('OFFICIAL INVOICE', margin + contentWidth - 6, y + 9.5, { align: 'right' });

  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`Order #${order.orderNumber}`, margin + contentWidth - 6, y + 15.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`Invoice: ${order.invoiceId}`, margin + contentWidth - 6, y + 21, { align: 'right' });

  y += 30;

  // 2. Five-Column Order Metadata Bar
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.rect(margin, y, contentWidth, 14, 'FD');

  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.text('ORDER DATE', margin + 4, y + 5.2);
  doc.text('INVOICE ID', margin + 39, y + 5.2);
  doc.text('ORDER STATUS', margin + 78, y + 5.2);
  doc.text('PAYMENT STATUS', margin + 113, y + 5.2);
  doc.text('TRACKING ID', margin + 150, y + 5.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  const parsedDate = order.date ? new Date(order.date) : new Date();
  const orderDate = isNaN(parsedDate.getTime())
    ? String(order.date || new Date().toLocaleDateString())
    : parsedDate.toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' });
  doc.text(orderDate, margin + 4, y + 10.5);
  doc.text((order.invoiceId || 'N/A').slice(0, 18), margin + 39, y + 10.5);
  doc.text((order.status || 'Pending').toUpperCase(), margin + 78, y + 10.5);
  doc.text((order.paymentStatus || 'Pending').toUpperCase(), margin + 113, y + 10.5);
  const trackingStr = order.trackingId && order.trackingId.trim() ? order.trackingId.trim() : 'N/A';
  doc.text(trackingStr.slice(0, 18), margin + 150, y + 10.5);

  y += 18;

  // 3. Three-Column Boxes: Customer Information | Shipping Address | Billing Address
  const colWidth = (contentWidth - 6) / 3;
  const boxHeight = 46;

  const sAddr = order.shippingAddress || {};
  const bAddr = order.billingAddress || sAddr;

  const custName = order.customer?.name || sAddr.fullName || sAddr.full_name || 'Customer';
  const custEmail = order.customer?.email || order.contactEmail || sAddr.email || 'N/A';
  const custPhone = order.customer?.phone || order.contactPhone || sAddr.phone || 'Not provided';
  const isEmailVerified = order.isVerified !== false;

  // Box 1: Customer Information
  doc.setFillColor(255, 255, 255);
  doc.rect(margin, y, colWidth, boxHeight, 'FD');
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, colWidth, 7, 'F');
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('CUSTOMER INFORMATION', margin + 3, y + 4.8);

  doc.setFontSize(7.2);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Name: ${String(custName).slice(0, 27)}`, margin + 3, y + 12);
  doc.text(`Account: ${String(custEmail).slice(0, 25)}`, margin + 3, y + 17);
  if (order.contactEmail && order.contactEmail !== custEmail) {
    doc.text(`Contact: ${String(order.contactEmail).slice(0, 25)}`, margin + 3, y + 22);
    doc.text(`Verification: ${isEmailVerified ? 'Verified' : 'Not Verified'}`, margin + 3, y + 27);
    doc.text(`Phone: ${String(order.contactPhone || custPhone).slice(0, 24)}`, margin + 3, y + 32);
    doc.text(`Channel: ${String(order.paymentMethod || 'Cash on Delivery').slice(0, 22)}`, margin + 3, y + 37);
  } else {
    doc.text(`Verification: ${isEmailVerified ? 'Verified' : 'Not Verified'}`, margin + 3, y + 22);
    doc.text(`Account Ph: ${String(custPhone).slice(0, 22)}`, margin + 3, y + 27);
    if (order.contactPhone && order.contactPhone !== custPhone) {
      doc.text(`Order Ph: ${String(order.contactPhone).slice(0, 23)}`, margin + 3, y + 32);
      doc.text(`Channel: ${String(order.paymentMethod || 'Cash on Delivery').slice(0, 22)}`, margin + 3, y + 37);
    } else {
      doc.text(`Channel: ${String(order.paymentMethod || 'Cash on Delivery').slice(0, 22)}`, margin + 3, y + 32);
    }
  }

  // Box 2: Shipping Address
  const box2X = margin + colWidth + 3;
  doc.setFillColor(255, 255, 255);
  doc.rect(box2X, y, colWidth, boxHeight, 'FD');
  doc.setFillColor(241, 245, 249);
  doc.rect(box2X, y, colWidth, 7, 'F');
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('SHIPPING ADDRESS', box2X + 3, y + 4.8);

  doc.setFontSize(7.2);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  const shipName = sAddr.fullName || sAddr.full_name || custName;
  doc.text(`Recipient: ${String(shipName).slice(0, 25)}`, box2X + 3, y + 12);
  const shipFullStreet = formatFullStreet(sAddr);
  const shipStreetLines = doc.splitTextToSize(`Address: ${shipFullStreet}`, colWidth - 6).slice(0, 2);
  doc.text(shipStreetLines, box2X + 3, y + 17);
  const shipCityLine = `${sAddr.city || ''}${sAddr.province ? `, ${sAddr.province}` : ''} ${sAddr.postalCode || sAddr.postal_code || ''}`.trim();
  doc.text(`City: ${shipCityLine.slice(0, 28)}`, box2X + 3, y + 27);
  doc.text(`Phone: ${String(order.step2Phone || sAddr.phone || order.contactPhone || 'N/A').slice(0, 24)}`, box2X + 3, y + 32);
  doc.text(`Country: ${sAddr.country || 'Pakistan'}`, box2X + 3, y + 37);

  // Box 3: Billing Address
  const box3X = margin + (colWidth + 3) * 2;
  doc.setFillColor(255, 255, 255);
  doc.rect(box3X, y, colWidth, boxHeight, 'FD');
  doc.setFillColor(241, 245, 249);
  doc.rect(box3X, y, colWidth, 7, 'F');
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('BILLING ADDRESS', box3X + 3, y + 4.8);

  doc.setFontSize(7.2);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  const billName = bAddr.fullName || bAddr.full_name || shipName;
  doc.text(`Recipient: ${String(billName).slice(0, 25)}`, box3X + 3, y + 12);
  const billFullStreet = formatFullStreet(bAddr);
  const billStreetLines = doc.splitTextToSize(`Address: ${billFullStreet}`, colWidth - 6).slice(0, 2);
  doc.text(billStreetLines, box3X + 3, y + 17);
  const billCityLine = `${bAddr.city || sAddr.city || ''}${(bAddr.province || sAddr.province) ? `, ${bAddr.province || sAddr.province}` : ''} ${bAddr.postalCode || bAddr.postal_code || ''}`.trim();
  doc.text(`City: ${billCityLine.slice(0, 28)}`, box3X + 3, y + 27);
  doc.text(`Phone: ${String(bAddr.phone || sAddr.phone || order.contactPhone || 'N/A').slice(0, 24)}`, box3X + 3, y + 32);
  doc.text(`Country: ${bAddr.country || sAddr.country || 'Pakistan'}`, box3X + 3, y + 37);

  y += boxHeight + 6;

  // 4. Itemized Product Table Header
  const drawTableHeader = (startY: number) => {
    doc.setFillColor(15, 23, 42);
    doc.rect(margin, startY, contentWidth, 7.5, 'F');
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('SR', margin + 2.5, startY + 5);
    doc.text('ITEM', margin + 10, startY + 5);
    doc.text('PRODUCT TITLE', margin + 23, startY + 5);
    doc.text('CATEGORY', margin + 91, startY + 5);
    doc.text('UNIT PRICE', margin + 125, startY + 5);
    doc.text('QTY', margin + 150, startY + 5);
    doc.text('TOTAL', margin + contentWidth - 4, startY + 5, { align: 'right' });
    return startY + 7.5;
  };

  y = drawTableHeader(y);

  // 5. Table Rows with Thumbnails, Category & Clean Pagination Guard
  const rowHeight = 13;
  order.items.forEach((it, idx) => {
    if (y + rowHeight > pageHeight - 48) {
      doc.addPage();
      y = margin;
      y = drawTableHeader(y);
    }

    const isEven = idx % 2 === 0;
    doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252);
    doc.rect(margin, y, contentWidth, rowHeight, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + rowHeight, margin + contentWidth, y + rowHeight);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(15, 23, 42);
    doc.text(String(idx + 1), margin + 2.5, y + 7.5);

    // Product Image Thumbnail (10mm x 10mm)
    const imgData = itemImages[idx];
    if (imgData) {
      try {
        doc.addImage(imgData, 'JPEG', margin + 9.5, y + 1.5, 10, 10);
      } catch {
        doc.setFillColor(241, 245, 249);
        doc.rect(margin + 9.5, y + 1.5, 10, 10, 'FD');
      }
    } else {
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(203, 213, 225);
      doc.rect(margin + 9.5, y + 1.5, 10, 10, 'FD');
      doc.setFontSize(5.5);
      doc.setTextColor(148, 163, 184);
      doc.text('IMG', margin + 14.5, y + 7.5, { align: 'center' });
    }

    // Product Title (wrapped cleanly)
    doc.setFontSize(7.8);
    doc.setTextColor(15, 23, 42);
    const titleLines = doc.splitTextToSize(String(it.name || 'Crockery Item'), 64).slice(0, 2);
    doc.text(titleLines, margin + 23, titleLines.length > 1 ? y + 5 : y + 7.5);

    // Category
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(String(it.category || 'Crockery').slice(0, 18), margin + 91, y + 7.5);

    const price = Number(it.price || 0);
    const qty = Number(it.quantity || 1);
    const lineTotal = price * qty;

    doc.setFontSize(7.8);
    doc.setTextColor(15, 23, 42);
    doc.text(`Rs. ${price.toLocaleString('en-PK')}`, margin + 125, y + 7.5);
    doc.text(String(qty), margin + 152, y + 7.5);
    doc.setFont('helvetica', 'bold');
    doc.text(`Rs. ${lineTotal.toLocaleString('en-PK')}`, margin + contentWidth - 4, y + 7.5, { align: 'right' });

    y += rowHeight;
  });

  if (y + 42 > pageHeight - 16) {
    doc.addPage();
    y = margin;
  }

  y += 5;

  // 6. Summary Totals Area (Right aligned)
  const totalsBoxX = margin + contentWidth - 84;
  const totalsBoxWidth = 84;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.rect(totalsBoxX, y, totalsBoxWidth, 27, 'FD');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('Subtotal:', totalsBoxX + 4, y + 5.5);
  const couponLabel = order.couponCode
    ? `Discount (${String(order.couponCode).toUpperCase()}):`
    : 'Coupon Discount:';
  doc.text(couponLabel.slice(0, 24), totalsBoxX + 4, y + 11);
  doc.text('Delivery Charges:', totalsBoxX + 4, y + 16.5);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Rs. ${Number(order.subtotal || 0).toLocaleString('en-PK')}`,
    totalsBoxX + totalsBoxWidth - 4,
    y + 5.5,
    { align: 'right' }
  );

  const discount = Number(order.discountAmount || 0);
  if (discount > 0) {
    doc.setTextColor(220, 38, 38);
    doc.text(
      `- Rs. ${discount.toLocaleString('en-PK')}`,
      totalsBoxX + totalsBoxWidth - 4,
      y + 11,
      { align: 'right' }
    );
  } else {
    doc.text('Rs. 0', totalsBoxX + totalsBoxWidth - 4, y + 11, { align: 'right' });
  }

  doc.setTextColor(15, 23, 42);
  const shipFee = Number(order.shippingFee || 0);
  doc.text(
    shipFee === 0 ? 'FREE' : `Rs. ${shipFee.toLocaleString('en-PK')}`,
    totalsBoxX + totalsBoxWidth - 4,
    y + 16.5,
    { align: 'right' }
  );

  // Grand Total bar
  doc.setFillColor(15, 23, 42);
  doc.rect(totalsBoxX, y + 20, totalsBoxWidth, 7.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8.5);
  doc.text('TOTAL PAYABLE:', totalsBoxX + 4, y + 25.2);
  doc.text(
    `Rs. ${Number(order.totalAmount || 0).toLocaleString('en-PK')}`,
    totalsBoxX + totalsBoxWidth - 4,
    y + 25.2,
    { align: 'right' }
  );

  // Left Note Area
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.text('PAYMENT & COURIER POLICY:', margin, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('• All ceramic & glass dinner sets are packed in multi-layer bubble wrap.', margin, y + 11.5);
  doc.text('• Check parcel condition in front of courier rider before payment.', margin, y + 16.5);
  doc.text('• Return/replacement requests accepted within 7 days of delivery.', margin, y + 21.5);

  y += 35;

  // 7. Footer
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, margin + contentWidth, y);
  y += 5;

  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `SM Crockery Pakistan © ${new Date().getFullYear()} · Official Computer-Generated Invoice · No signature required`,
    pageWidth / 2,
    y,
    { align: 'center' }
  );

  doc.save(`Invoice_${order.orderNumber}.pdf`);
};
