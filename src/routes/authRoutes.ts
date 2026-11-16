import { Router } from 'express';
import {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  forgotPassword,
  resetPassword,
} from '../controllers/authController.ts';
import {
  sendOtp,
  verifyOtp,
  guestCheckoutAccount,
  resetPasswordWithOtp,
} from '../controllers/otpController.ts';
import { authMiddleware } from '../middleware/authMiddleware.ts';
import { authLimiter } from '../middleware/rateLimiter.ts';
import { validateRequest } from '../middleware/validateRequest.ts';
import {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../schemas/auth.schema.ts';

const router = Router();

// OTP Endpoints (Checkout, Register & Password Recovery)
router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);
router.post('/guest-checkout-account', guestCheckoutAccount);
router.post('/reset-password-otp', resetPasswordWithOtp);


/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new customer account
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [fullName, email, password]
 *             properties:
 *               fullName:
 *                 type: string
 *                 example: Ayesha Khan
 *               email:
 *                 type: string
 *                 format: email
 *                 example: ayesha.khan@example.com
 *               phone:
 *                 type: string
 *                 example: "+92 300 1234567"
 *               password:
 *                 type: string
 *                 format: password
 *                 example: StrongPassword123!
 *     responses:
 *       201:
 *         description: Account successfully registered
 *       400:
 *         description: Validation failed or email already registered
 */
router.post('/register', validateRequest(registerSchema), registerUser);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Authenticate user credentials and retrieve JWT bearer token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: admin@smcrockery.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: AdminPassword123!
 *     responses:
 *       200:
 *         description: Login successful with JWT token and profile
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Invalid credentials
 *       429:
 *         description: Rate limit exceeded (15 attempts / 15 minutes)
 */
router.post('/login', authLimiter, validateRequest(loginSchema), loginUser);

/**
 * @swagger
 * /api/auth/profile:
 *   get:
 *     summary: Get current authenticated user profile
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Profile data retrieved
 *       401:
 *         description: Unauthorized
 */
router.get('/profile', authMiddleware, getUserProfile);

/**
 * @route   PUT /api/auth/profile
 * @desc    Update current authenticated user / admin profile & password
 * @access  Private
 */
router.put('/profile', authMiddleware, updateUserProfile);

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     summary: Request password recovery email
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: customer@smcrockery.com
 *     responses:
 *       200:
 *         description: Generic confirmation message to prevent user enumeration
 *       429:
 *         description: Rate limit exceeded
 */
router.post('/forgot-password', authLimiter, validateRequest(forgotPasswordSchema), forgotPassword);

/**
 * @swagger
 * /api/auth/reset-password:
 *   post:
 *     summary: Reset password with recovery token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token, newPassword]
 *             properties:
 *               token:
 *                 type: string
 *                 example: f593949294b9b24df64e4346bc649b443a7e505c
 *               newPassword:
 *                 type: string
 *                 format: password
 *                 example: NewSecretPassword123!
 *     responses:
 *       200:
 *         description: Password reset successful
 *       400:
 *         description: Invalid or expired token
 */
router.post('/reset-password', validateRequest(resetPasswordSchema), resetPassword);

export default router;
