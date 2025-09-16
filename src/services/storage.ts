import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';
import sharp from 'sharp';
import { config } from '@/config';
import logger from '@/utils/logger';

class StorageService {
  private s3Client: S3Client;
  private bucketName: string;

  constructor() {
    this.s3Client = new S3Client({
      region: config.cloudflareR2.region,
      endpoint: config.cloudflareR2.endpoint,
      credentials: {
        accessKeyId: config.cloudflareR2.accessKeyId,
        secretAccessKey: config.cloudflareR2.secretAccessKey,
      },
    });
    this.bucketName = config.cloudflareR2.bucketName;
  }

  /**
   * Upload an image to R2 storage
   */
  async uploadImage(
    buffer: Buffer,
    originalName: string,
    folder: 'original' | 'restored' = 'original'
  ): Promise<string> {
    try {
      // Process image with Sharp for optimization
      const processedBuffer = await sharp(buffer)
        .jpeg({ quality: 90 })
        .resize(2048, 2048, { 
          fit: 'inside',
          withoutEnlargement: true 
        })
        .toBuffer();

      const fileExtension = originalName.split('.').pop() || 'jpg';
      const fileName = `${folder}/${uuidv4()}.${fileExtension}`;

      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: fileName,
        Body: processedBuffer,
        ContentType: 'image/jpeg',
        Metadata: {
          originalName,
          uploadedAt: new Date().toISOString(),
        },
      });

      await this.s3Client.send(command);
      
      const imageUrl = `${config.cloudflareR2.endpoint}/${this.bucketName}/${fileName}`;
      
      logger.info(`Image uploaded successfully: ${fileName}`);
      return imageUrl;
    } catch (error) {
      logger.error('Error uploading image:', error);
      throw new Error('Failed to upload image');
    }
  }

  /**
   * Get a signed URL for downloading an image
   */
  async getSignedDownloadUrl(key: string, expiresIn: number = 3600): Promise<string> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      const signedUrl = await getSignedUrl(this.s3Client, command, { expiresIn });
      return signedUrl;
    } catch (error) {
      logger.error('Error generating signed URL:', error);
      throw new Error('Failed to generate download URL');
    }
  }

  /**
   * Delete an image from R2 storage
   */
  async deleteImage(key: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      await this.s3Client.send(command);
      logger.info(`Image deleted successfully: ${key}`);
    } catch (error) {
      logger.error('Error deleting image:', error);
      throw new Error('Failed to delete image');
    }
  }

  /**
   * Extract key from full URL
   */
  extractKeyFromUrl(url: string): string {
    const urlParts = url.split('/');
    return urlParts.slice(-2).join('/'); // folder/filename
  }

  /**
   * Validate image file
   */
  async validateImage(buffer: Buffer): Promise<{ isValid: boolean; metadata?: any }> {
    try {
      const metadata = await sharp(buffer).metadata();
      
      // Check if it's a valid image format
      const validFormats = ['jpeg', 'jpg', 'png', 'webp'];
      const isValid = validFormats.includes(metadata.format || '');
      
      return { isValid, metadata };
    } catch (error) {
      return { isValid: false };
    }
  }
}

export default new StorageService();