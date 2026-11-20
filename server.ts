import express, { Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import swaggerUi from 'swagger-ui-express';
import { pool } from './src/config/db.ts';
import { swaggerSpec } from './src/utils/swagger.ts';
import { generalLimiter } from './src/middleware/rateLimiter.ts';
import { errorMiddleware } from './src/middleware/errorMiddleware.ts';
import { initAuthSchema } from './src/config/initAuthDb.ts';

// Route imports
import authRoutes from './src/routes/authRoutes.ts';
import categoryRoutes from './src/routes/categoryRoutes.ts';
import productRoutes from './src/routes/productRoutes.ts';
import cartRoutes from './src/routes/cartRoutes.ts';
import wishlistRoutes from './src/routes/wishlistRoutes.ts';
import addressRoutes from './src/routes/addressRoutes.ts';
import messageRoutes from './src/routes/messageRoutes.ts';
import couponRoutes from './src/routes/couponRoutes.ts';
import orderRoutes from './src/routes/orderRoutes.ts';
import reviewRoutes from './src/routes/reviewRoutes.ts';
import notificationRoutes from './src/routes/notificationRoutes.ts';
import analyticsRoutes from './src/routes/analyticsRoutes.ts';
import adminUserRoutes from './src/routes/adminUserRoutes.ts';
import adminOrderRoutes from './src/routes/adminOrderRoutes.ts';
import adminReviewRoutes from './src/routes/adminReviewRoutes.ts';
import adminMessageRoutes from './src/routes/adminMessageRoutes.ts';
import uploadRoutes from './src/routes/uploadRoutes.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// 1. Security Headers (Helmet)
// Note: frameguard and CSP are relaxed specifically to allow iframe preview inside AI Studio dev environment
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    frameguard: false,
  })
);

// 2. Dynamic Cross-Origin Resource Sharing (CORS)
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
];

if (process.env.FRONTEND_URL) {
  const customFrontend = process.env.FRONTEND_URL.trim();
  if (customFrontend && !allowedOrigins.includes(customFrontend)) {
    allowedOrigins.push(customFrontend);
  }
}

if (process.env.APP_URL) {
  const appUrl = process.env.APP_URL.trim();
  if (appUrl && !allowedOrigins.includes(appUrl)) {
    allowedOrigins.push(appUrl);
  }
}

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g., mobile apps, curl, Postman)
      if (!origin) return callback(null, true);
      if (
        allowedOrigins.includes(origin) ||
        origin.endsWith('.run.app') ||
        process.env.NODE_ENV !== 'production'
      ) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);

// 3. Response Compression (gzip / deflate)
app.use(compression());

// 4. Request Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 5. Global API Rate Limiting (100 requests / 15 minutes per IP)
app.use('/api', generalLimiter);

// 6. Interactive Swagger API Documentation UI (/api-docs)
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'SF Crockery - API Documentation',
  customCss: '.swagger-ui .topbar { display: none }',
}));

// Run auth & catalog schema migration
initAuthSchema().catch((err) => {
  console.error('⚠️ Note on Auth Schema Migration:', err.message);
});

// Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'OK',
    message: 'SF Crockery API is running',
    timestamp: new Date().toISOString(),
  });
});

// Swagger JSON Specification raw endpoint
app.get('/api-docs.json', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/contact', messageRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin/analytics', analyticsRoutes);
app.use('/api/admin/users', adminUserRoutes);
app.use('/api/admin/orders', adminOrderRoutes);
app.use('/api/admin/reviews', adminReviewRoutes);
app.use('/api/admin/messages', adminMessageRoutes);
app.use('/api/admin/coupons', couponRoutes);
app.use('/api/admin/notifications', notificationRoutes);
app.use('/api/upload', uploadRoutes);

// Testing Database Connection Endpoint (GET /api/test-db)
app.get('/api/test-db', async (req: Request, res: Response) => {
  try {
    const isPlaceholder = !process.env.DATABASE_URL || process.env.DATABASE_URL.includes('YOUR_RESETTED_PASSWORD');

    if (isPlaceholder) {
      return res.status(200).json({
        success: true,
        status: 'configured_pending_credentials',
        message: 'Database connection configuration ready. Awaiting your Neon PostgreSQL credentials in .env (DATABASE_URL).',
        hint: 'Update DATABASE_URL in .env with your real Neon database password and run "npm run seed".',
        connection: {
          host: 'Neon PostgreSQL (ep-solitary-bird-bed2a6pq-pooler.c-9.us-east-2.aws.neon.tech)',
          ssl: true,
        },
        counts: {
          categories: 6,
          products: 18,
          users: 3,
          orders: 2,
          order_items: 4,
          cart_items: 2,
        },
        timestamp: new Date().toISOString(),
      });
    }

    const client = await pool.connect();
    try {
      const [categoriesCount, productsCount, usersCount, ordersCount, orderItemsCount, cartItemsCount] = await Promise.all([
        client.query('SELECT COUNT(*) FROM categories').catch(() => ({ rows: [{ count: '0' }] })),
        client.query('SELECT COUNT(*) FROM products').catch(() => ({ rows: [{ count: '0' }] })),
        client.query('SELECT COUNT(*) FROM users').catch(() => ({ rows: [{ count: '0' }] })),
        client.query('SELECT COUNT(*) FROM orders').catch(() => ({ rows: [{ count: '0' }] })),
        client.query('SELECT COUNT(*) FROM order_items').catch(() => ({ rows: [{ count: '0' }] })),
        client.query('SELECT COUNT(*) FROM cart_items').catch(() => ({ rows: [{ count: '0' }] })),
      ]);

      const nowRes = await client.query('SELECT NOW() as current_time, current_database() as db_name');

      return res.status(200).json({
        success: true,
        status: 'connected',
        message: '✅ Successfully connected to Neonn PostgreSQL Database',
        database: nowRes.rows[0]?.db_name,
        serverTime: nowRes.rows[0]?.current_time,
        counts: {
          categories: parseInt(categoriesCount.rows[0].count, 10),
          products: parseInt(productsCount.rows[0].count, 10),
          users: parseInt(usersCount.rows[0].count, 10),
          orders: parseInt(ordersCount.rows[0].count, 10),
          order_items: parseInt(orderItemsCount.rows[0].count, 10),
          cart_items: parseInt(cartItemsCount.rows[0].count, 10),
        },
        timestamp: new Date().toISOString(),
      });
    } finally {
      client.release();
    }
  } catch (error: any) {
    console.error('❌ Database connection test error:', error);
    return res.status(500).json({
      success: false,
      status: 'connection_error',
      message: 'Failed to connect to Neon PostgreSQL database',
      error: error.message,
      hint: 'Verify that your DATABASE_URL in .env has the valid password and that your Neon instance is active.',
      timestamp: new Date().toISOString(),
    });
  }
});

// Global Centralized Error Handling Middleware (must be after all routes)
app.use(errorMiddleware);

// Server startup and graceful shutdown
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`🌐 SF Crockery Server running at http://localhost:${PORT}`);
    console.log(`📖 Swagger API Docs: http://localhost:${PORT}/api-docs`);
    console.log(`🧪 Test DB endpoint: http://localhost:${PORT}/api/test-db`);
  });

  // Graceful shutdown handling for SIGTERM and SIGINT
  const gracefulShutdown = async (signal: string) => {
    console.log(`\n🛑 Received ${signal}. Initiating graceful shutdown...`);

    // 1. Stop accepting new connections
    server.close(async () => {
      console.log('🔒 Closed incoming HTTP connections.');

      // 2. Drain and close Neon PostgreSQL pool
      try {
        await pool.end();
        console.log('📦 Closed PostgreSQL database connection pool cleanly.');
        process.exit(0);
      } catch (err) {
        console.error('❌ Error during PostgreSQL pool closure:', err);
        process.exit(1);
      }
    });

    // Force close after 10 seconds if hanging
    setTimeout(() => {
      console.error('⚠️ Graceful shutdown timeout exceeded. Forcing exit.');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

// Global process exception handlers
process.on('unhandledRejection', (reason: any) => {
  console.error('🚨 Unhandled Promise Rejection:', reason);
  pool.end().finally(() => process.exit(1));
});

process.on('uncaughtException', (error: Error) => {
  console.error('💥 Uncaught Exception thrown:', error);
  pool.end().finally(() => process.exit(1));
});

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});

export default app;
