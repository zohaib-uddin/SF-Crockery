import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';

dotenv.config();

// Configure Cloudinary with environment variables
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

/**
 * Uploads a file buffer directly to Cloudinary and returns the secure URL.
 * Includes graceful development fallback when API keys are not yet configured.
 *
 * @param fileBuffer The binary file buffer from Multer memory storage
 * @param folderName The destination folder in Cloudinary (e.g. 'sm-crockery/products')
 * @returns Promise<string> Resolves with the secure hosted image URL
 */
export const uploadToCloudinary = async (
  input: Buffer | string,
  folderName: string = 'sm-crockery/products'
): Promise<string> => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  const isConfigured =
    cloudName &&
    cloudName !== 'your_cloud_name' &&
    apiKey &&
    apiKey !== 'your_api_key' &&
    apiSecret &&
    apiSecret !== 'your_api_secret';

  // If input is a string (e.g., base64 data URL)
  if (typeof input === 'string') {
    if (!isConfigured) {
      return input;
    }

    try {
      const result = await cloudinary.uploader.upload(input, {
        folder: folderName,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      });
      return result.secure_url;
    } catch (err: any) {
      console.warn('⚠️ Cloudinary string upload warning:', err.message);
      return input;
    }
  }

  // Buffer input
  if (!isConfigured) {
    console.warn(
      '⚠️ Cloudinary credentials missing in .env (CLOUDINARY_CLOUD_NAME/API_KEY). Using secure inline data URL for offline development.'
    );
    const base64Data = input.toString('base64');
    return `data:image/webp;base64,${base64Data}`;
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: folderName,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error || !result) {
          console.error('❌ Cloudinary Upload Error:', error);
          reject(error || new Error('Failed to upload image buffer to Cloudinary.'));
        } else {
          resolve(result.secure_url);
        }
      }
    );

    stream.end(input);
  });
};

export default cloudinary;
