import multer, { FileFilterCallback } from 'multer';
import { Request } from 'express';

// Configure in-memory storage so file buffers can be streamed to Cloudinary
const storage = multer.memoryStorage();

// Allowed image MIME types
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];

/**
 * Filter function to restrict file uploads strictly to valid image types
 */
const fileFilter = (
  req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback
): void => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype.toLowerCase())) {
    cb(null, true);
  } else {
    cb(
      new Error(
        `Invalid file type '${file.mimetype}'. Only JPEG, JPG, PNG, and WebP image formats are accepted.`
      )
    );
  }
};

/**
 * Configured Multer instance with memory storage and 5MB size limit
 */
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 Megabytes limit
    files: 5,                  // Maximum 5 files per request
  },
});

export default upload;
