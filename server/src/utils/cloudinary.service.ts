import crypto from 'crypto';
import axios from 'axios';
import { config } from '../config';

export class CloudinaryService {
  static isConfigured(): boolean {
    return Boolean(
      config.CLOUDINARY_CLOUD_NAME &&
      config.CLOUDINARY_API_KEY &&
      config.CLOUDINARY_API_SECRET
    );
  }

  /**
   * Uploads an image buffer directly to Cloudinary using signed REST API.
   * Returns an auto-optimized HTTPS URL (f_auto, q_auto, w_800) for fast mobile loading.
   */
  static async uploadBuffer(
    buffer: Buffer,
    mimeType: string = 'image/jpeg',
    folder: string = 'duc-ulms-covers'
  ): Promise<string> {
    if (!this.isConfigured()) {
      throw new Error('Cloudinary is not configured');
    }

    const cloudName = config.CLOUDINARY_CLOUD_NAME.trim();
    const apiKey = config.CLOUDINARY_API_KEY.trim();
    const apiSecret = config.CLOUDINARY_API_SECRET.trim();

    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

    const dataUri = `data:${mimeType};base64,${buffer.toString('base64')}`;

    const response = await axios.post(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        file: dataUri,
        api_key: apiKey,
        timestamp,
        folder,
        signature,
      },
      {
        timeout: 25000,
      }
    );

    const secureUrl: string | undefined = response.data?.secure_url;
    if (!secureUrl) {
      throw new Error('Cloudinary did not return a secure_url');
    }

    // Inject automatic WebP/AVIF format, quality optimization, and max width 800px
    return secureUrl.replace('/upload/', '/upload/f_auto,q_auto,w_800/');
  }
}
