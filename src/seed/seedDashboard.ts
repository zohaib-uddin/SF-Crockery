import { pool } from '../config/db.ts';

// Helper to generate a random number within a range
const randomInt = (min: number, max: number): number => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

// Helper to generate a date offset in the past
const getRandomDateInPastDays = (days: number): Date => {
  const now = Date.now();
  const pastMs = now - randomInt(0, days) * 86400000 - randomInt(0, 86400) * 1000;
  return new Date(pastMs);
};

export async function seedDashboardData() {
  const isPlaceholder =
    !process.env.DATABASE_URL || process.env.DATABASE_URL.includes('YOUR_RESETTED_PASSWORD');

  if (isPlaceholder) {
    console.log('\n⚠️  DATABASE_URL is currently using placeholder credentials.');
    console.log('💡 In offline/mock mode, the server already maintains an in-memory store for orders, reviews, and messages.');
    console.log('👉 To seed real Neon PostgreSQL records, update DATABASE_URL in .env with your live database credentials and rerun:');
    console.log('   npm run seed:dashboard\n');
    return;
  }

  const client = await pool.connect();

  try {
    console.log('🚀 Starting Advanced Admin Dashboard Seeding for SF Crockery...\n');
    await client.query('BEGIN');

    // 1. Fetch existing users from public.profiles
    const profilesRes = await client.query('SELECT id, full_name, email, phone FROM public.profiles LIMIT 10');
    if (profilesRes.rows.length === 0) {
      throw new Error('No user profiles found. Please run "npm run seed" first to create basic users, categories, and products.');
    }
    const users = profilesRes.rows;

    // 2. Fetch existing products
    const productsRes = await client.query(
      'SELECT id, name, price, images FROM public.products WHERE is_active = true LIMIT 25'
    );
    if (productsRes.rows.length === 0) {
      throw new Error('No products found. Please run "npm run seed" first to seed the catalog.');
    }
    const products = productsRes.rows;

    console.log(`✅ Found ${users.length} user profiles and ${products.length} products to link dashboard data.\n`);

    // 3. Clear existing demo orders, reviews, and messages if specified or appending
    console.log('📦 Step 1: Seeding 25 realistic orders distributed across the past 30 days...');

    const statuses = [
      ...Array(5).fill('pending'),
      ...Array(5).fill('processing'),
      ...Array(10).fill('delivered'),
      ...Array(5).fill('cancelled'),
    ];

    const paymentMethods = [
      'Cash on Delivery',
      'Bank Transfer / Raast',
      'Debit / Credit Card (Visa)',
      'JazzCash / EasyPaisa',
    ];

    const pakistaniCities = ['Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Peshawar', 'Multan'];

    const coupons = ['WELCOME10', 'EIDSPECIAL', 'ROYAL5', null, null];

    let orderCount = 0;
    let totalOrderItemsCount = 0;

    for (let i = 0; i < statuses.length; i++) {
      const status = statuses[i];
      const user = users[randomInt(0, users.length - 1)];
      const city = pakistaniCities[randomInt(0, pakistaniCities.length - 1)];
      const orderDate = getRandomDateInPastDays(30);
      const orderNumber = `SFC-${orderDate.getFullYear()}${(orderDate.getMonth() + 1)
        .toString()
        .padStart(2, '0')}-${randomInt(10000, 99999)}`;

      // Select 1 to 3 distinct products for this order
      const numItems = randomInt(1, 3);
      const orderProducts = [...products].sort(() => 0.5 - Math.random()).slice(0, numItems);

      let subtotal = 0;
      const orderItemsData = orderProducts.map((p) => {
        const qty = randomInt(1, 2);
        const itemPrice = parseFloat(p.price);
        subtotal += itemPrice * qty;
        const img = Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : null;

        return {
          productId: p.id,
          name: p.name,
          image: img,
          quantity: qty,
          price: itemPrice,
        };
      });

      const couponCode = coupons[randomInt(0, coupons.length - 1)];
      const discountPercentage = couponCode ? 10 : 0;
      const discountAmount = Math.round((subtotal * discountPercentage) / 100);
      const shippingFee = subtotal >= 5000 || subtotal === 0 ? 0 : 500;
      const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

      const shippingAddress = {
        full_name: user.full_name,
        email: user.email,
        phone: user.phone || `+92 300 ${randomInt(1000000, 9999999)}`,
        address: `House ${randomInt(1, 150)}, Street ${randomInt(1, 20)}, Sector ${randomInt(1, 15)}`,
        city,
        country: 'Pakistan',
      };

      const paymentMethod = paymentMethods[randomInt(0, paymentMethods.length - 1)];
      const paymentStatus =
        status === 'delivered' ? 'Paid' : status === 'cancelled' ? 'Failed' : 'Pending';
      const trackingId =
        status === 'shipped' || status === 'delivered'
          ? `TCS-${randomInt(10000000, 99999999)}`
          : null;

      // Insert Order
      const insertOrderQuery = `
        INSERT INTO public.orders (
          order_number, user_id, status, subtotal, discount_amount, coupon_code,
          shipping_fee, total_amount, shipping_address, payment_method, payment_status,
          tracking_id, notes, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15
        ) RETURNING id
      `;

      const orderResult = await client.query(insertOrderQuery, [
        orderNumber,
        user.id,
        status,
        subtotal,
        discountAmount,
        couponCode,
        shippingFee,
        totalAmount,
        JSON.stringify(shippingAddress),
        paymentMethod,
        paymentStatus,
        trackingId,
        'Auto-generated realistic seed order for dashboard analytics testing.',
        orderDate.toISOString(),
        orderDate.toISOString(),
      ]);

      const orderId = orderResult.rows[0].id;
      orderCount++;

      // Insert Order Items
      for (const item of orderItemsData) {
        await client.query(
          `INSERT INTO public.order_items (
            order_id, product_id, product_name, product_image, quantity, price, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [orderId, item.productId, item.name, item.image, item.quantity, item.price, orderDate.toISOString()]
        );
        totalOrderItemsCount++;
      }
    }

    console.log(`✨ Successfully seeded ${orderCount} orders with ${totalOrderItemsCount} order items.\n`);

    // 4. Seed Fake Product Reviews
    console.log('📦 Step 2: Seeding 14 realistic product reviews with ratings & approval statuses...');

    const reviewTemplates = [
      {
        rating: 5,
        comment: 'Absolutely royal quality! The 24K gold borders are intricate and luxurious. Perfect center-piece for our Eid dinner.',
        approved: true,
      },
      {
        rating: 5,
        comment: 'Received safely in Lahore with zero breakage. Packaging had multiple layers of air bubble wraps. Highly recommended!',
        approved: true,
      },
      {
        rating: 4,
        comment: 'Heavy and durable stoneware. The matte glaze feels wonderful to touch. Just slightly darker than the website photos.',
        approved: true,
      },
      {
        rating: 5,
        comment: 'Gifted this dinner set to my sister for her wedding. Everyone in the family praised the bone china craftsmanship.',
        approved: true,
      },
      {
        rating: 3,
        comment: 'The crockery is lovely but TCS delivery took 5 days instead of the promised 2-day delivery.',
        approved: false, // Pending moderation
      },
      {
        rating: 5,
        comment: 'Flawless porcelain finish! Microwave safe and dishwasher safe as described. Will purchase matching soup bowls soon.',
        approved: true,
      },
      {
        rating: 4,
        comment: 'Superb quality. Beautiful aesthetic on the dining table. Worth the investment for formal hosting.',
        approved: true,
      },
      {
        rating: 2,
        comment: 'One teacup had a minor glaze speckle on the bottom rim. Waiting for customer support to arrange replacement.',
        approved: false, // Pending moderation
      },
    ];

    const reviewerNames = [
      'Fatima Tariq',
      'Usman Ali',
      'Hamza Sheikh',
      'Zainab Bibi',
      'Noman Farooq',
      'Maryam Nawaz',
      'Dr. Arshad Mehmood',
      'Hina Kashif',
      'Bilal Zubair',
      'Ayesha Raza',
    ];

    let reviewsSeeded = 0;
    for (let r = 0; r < 14; r++) {
      const template = reviewTemplates[r % reviewTemplates.length];
      const reviewerName = reviewerNames[r % reviewerNames.length];
      const product = products[r % products.length];
      const user = users[r % users.length];
      const reviewDate = getRandomDateInPastDays(25);

      await client.query(
        `INSERT INTO public.reviews (
          product_id, user_id, user_name, rating, comment, images, is_approved, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (product_id, user_id) DO UPDATE
        SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, is_approved = EXCLUDED.is_approved`,
        [
          product.id,
          `${user.id}-${r}`, // ensure uniqueness across multiple reviews
          reviewerName,
          template.rating,
          template.comment,
          [],
          template.approved,
          reviewDate.toISOString(),
          reviewDate.toISOString(),
        ]
      );
      reviewsSeeded++;

      // If approved, recalculate product rating
      if (template.approved) {
        await client.query(
          `UPDATE public.products
           SET rating = COALESCE((
                 SELECT ROUND(AVG(rating)::numeric, 1)
                 FROM public.reviews
                 WHERE product_id = $1 AND is_approved = true
               ), 0.0),
               reviews_count = (
                 SELECT COUNT(*)::int
                 FROM public.reviews
                 WHERE product_id = $1 AND is_approved = true
               )
           WHERE id = $1`,
          [product.id]
        );
      }
    }

    console.log(`✨ Successfully seeded ${reviewsSeeded} reviews and updated product ratings.\n`);

    // 5. Seed Fake Contact Messages
    console.log('📦 Step 3: Seeding 8 realistic contact messages with read and reply statuses...');

    const sampleMessages = [
      {
        name: 'Tariq Mehmood',
        email: 'tariq.mehmood@serenahotels.com',
        phone: '+92 301 2345678',
        subject: 'Corporate Bulk Inquiry - 60 Dinner Sets',
        message: 'We are furnishing 60 executive suites for Serena Hotels Islamabad and would like a formal quotation for the Imperial Bone China collection.',
        is_read: true,
        replied: true,
      },
      {
        name: 'Sarah Farhan',
        email: 'sarah.farhan@gmail.com',
        phone: '+92 322 8765432',
        subject: 'Custom Calligraphy Wedding Gift Packaging',
        message: 'Can you include custom Arabic calligraphy gift wrapping with a personalized greeting card for an order to Karachi?',
        is_read: true,
        replied: false,
      },
      {
        name: 'Omer Qureshi',
        email: 'omer.qureshi@outlook.com',
        phone: '+92 333 1122334',
        subject: 'Showroom Visit in Islamabad',
        message: 'Do you have a physical display showroom in Islamabad or Rawalpindi where we can inspect dinner set patterns in person?',
        is_read: false,
        replied: false,
      },
      {
        name: 'Farida Siddiqui',
        email: 'farida.siddiqui@yahoo.com',
        phone: '+92 345 5544332',
        subject: 'Replacement of Single Broken Soup Bowl',
        message: 'One of the soup bowls from my 72-piece set was accidentally dropped by my housemaid. Can I purchase a single bowl replacement?',
        is_read: true,
        replied: true,
      },
      {
        name: 'Adnan Rasheed',
        email: 'adnan.rasheed@apexcafe.pk',
        phone: '+92 312 9988776',
        subject: 'Commercial Dishwasher Compatibility Query',
        message: 'Are your Nordic matte ceramic plates tested for high-temperature commercial restaurant dishwashers?',
        is_read: false,
        replied: false,
      },
      {
        name: 'Khadija Imran',
        email: 'khadija.imran@hotmail.com',
        phone: '+92 300 4433221',
        subject: 'Export Inquiry to United Kingdom',
        message: 'Do you offer international courier delivery for Pakistani diaspora living in London / Birmingham for wedding gifts?',
        is_read: true,
        replied: false,
      },
      {
        name: 'Zubair Bhatti',
        email: 'zubair.bhatti@gmail.com',
        phone: '+92 336 6677889',
        subject: 'Wholesale Dealership Application',
        message: 'We operate three luxury home decor stores across Gujranwala and Sialkot and would like to apply for official retailer distribution.',
        is_read: true,
        replied: true,
      },
      {
        name: 'Nadia Pervez',
        email: 'nadia.pervez@gmail.com',
        phone: '+92 305 1239874',
        subject: 'Upcoming Ramadan Sale Dates',
        message: 'Will the Royal Blue Collection be included in your upcoming Ramadan pre-booking promotion?',
        is_read: false,
        replied: false,
      },
    ];

    for (const msg of sampleMessages) {
      await client.query(
        `INSERT INTO public.messages (name, email, phone, subject, message, is_read, replied, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          msg.name,
          msg.email,
          msg.phone,
          msg.subject,
          msg.message,
          msg.is_read,
          msg.replied,
          getRandomDateInPastDays(20).toISOString(),
        ]
      );
    }

    console.log(`✨ Successfully seeded ${sampleMessages.length} contact messages.\n`);

    await client.query('COMMIT');
    console.log('🎉 Advanced Dashboard Seeding completed successfully!');
    console.log('📊 Admin Dashboard Analytics charts and tables now have rich, realistic 30-day transactional data.\n');
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error('❌ Error during dashboard seeding:', error.message);
    throw error;
  } finally {
    client.release();
  }
}

// Execute directly if run as main script
if (process.argv[1] && process.argv[1].endsWith('seedDashboard.ts')) {
  seedDashboardData()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
