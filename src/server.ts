import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.ts';
import categoryRoutes from './routes/categoryRoutes.ts';
import productRoutes from './routes/productRoutes.ts';
import cartRoutes from './routes/cartRoutes.ts';
import wishlistRoutes from './routes/wishlistRoutes.ts';
import addressRoutes from './routes/addressRoutes.ts';
import messageRoutes from './routes/messageRoutes.ts';
import couponRoutes from './routes/couponRoutes.ts';
import orderRoutes from './routes/orderRoutes.ts';
import reviewRoutes from './routes/reviewRoutes.ts';
import notificationRoutes from './routes/notificationRoutes.ts';
import analyticsRoutes from './routes/analyticsRoutes.ts';
import { errorMiddleware } from './middleware/errorMiddleware.ts';
import { initAuthSchema } from './config/initAuthDb.ts';

// Load environment variables from .env
dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 5000;

// CORS configuration supporting frontend local dev servers and client origins
app.use(
  cors({
    origin: [
      'http://localhost:5173',
      'http://localhost:3000',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:3000',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Express JSON body parser
app.use(express.json());

// Basic health check route
app.get('/api/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'OK',
    message: 'SM Crockery API is running',
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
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

// Global Centralized Error Handling Middleware (must be registered last)
app.use(errorMiddleware);

// Initialize database schema migration (adds password column and drops clerk_id NOT NULL constraint)
initAuthSchema().catch((err) => {
  console.error('⚠️ Database schema migration notice:', err.message);
});

// Start standalone Express server if this file is run directly
if (process.env.STANDALONE_BACKEND === 'true' || process.env.PORT === '5000') {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 SM Crockery Backend Server running on port ${PORT}`);
    console.log(`🩺 Health check: http://localhost:${PORT}/api/health`);
    console.log(`🔐 Auth API: http://localhost:${PORT}/api/auth`);
  });
}

export default app;
