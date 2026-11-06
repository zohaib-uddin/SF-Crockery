import { Router } from 'express';
import { sendMessage } from '../controllers/messageController.ts';

const router = Router();

/**
 * @route   POST /api/contact
 * @desc    Submit customer inquiry / contact message
 * @access  Public
 */
router.post('/', sendMessage);

export default router;
