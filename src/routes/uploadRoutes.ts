import { Router, Request, Response } from 'express';
import { upload } from '../utils/multer.ts';
import { uploadToCloudinary } from '../utils/cloudinary.ts';
import { authMiddleware } from '../middleware/authMiddleware.ts';

const router = Router();

/**
 * POST /api/upload
 * Protected (Admin / Authenticated): Upload one or multiple images to Cloudinary in requested folder.
 */
router.post(
  '/',
  authMiddleware,
  upload.array('images', 10),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const folder = (req.body.folder as string) || 'sm-crockery/products';
      const files = req.files as Express.Multer.File[] | undefined;
      const uploadedUrls: string[] = [];

      if (files && Array.isArray(files) && files.length > 0) {
        for (const file of files) {
          const url = await uploadToCloudinary(file.buffer, folder);
          uploadedUrls.push(url);
        }
      }

      // Also support JSON base64 string payload
      if (req.body.image && typeof req.body.image === 'string') {
        const url = await uploadToCloudinary(req.body.image, folder);
        uploadedUrls.push(url);
      } else if (Array.isArray(req.body.images)) {
        for (const img of req.body.images) {
          if (typeof img === 'string') {
            const url = await uploadToCloudinary(img, folder);
            uploadedUrls.push(url);
          }
        }
      }

      res.status(200).json({
        success: true,
        data: {
          urls: uploadedUrls,
          url: uploadedUrls[0] || null,
        },
      });
    } catch (err: any) {
      console.error('❌ Upload error:', err);
      res.status(500).json({ success: false, message: 'Image upload failed.' });
    }
  }
);

export default router;
