import dotenv from 'dotenv';
import { AppConfig } from '@/types';

dotenv.config();

const requiredEnvVars = [
  'DATABASE_URL',
  'JWT_SECRET',
  'CLOUDFLARE_R2_ACCOUNT_ID',
  'CLOUDFLARE_R2_ACCESS_KEY_ID',
  'CLOUDFLARE_R2_SECRET_ACCESS_KEY',
  'CLOUDFLARE_R2_BUCKET_NAME',
  'FAL_AI_API_KEY',
  'REVENUECAT_API_KEY'
];

// Validate required environment variables
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
}

export const config: AppConfig = {
  port: parseInt(process.env['PORT'] || '3000', 10),
  nodeEnv: process.env['NODE_ENV'] || 'development',
  apiVersion: process.env['API_VERSION'] || 'v1',
  jwtSecret: process.env['JWT_SECRET']!,
  jwtExpiresIn: process.env['JWT_EXPIRES_IN'] || '7d',
  databaseUrl: process.env['DATABASE_URL']!,
  
  cloudflareR2: {
    accountId: process.env['CLOUDFLARE_R2_ACCOUNT_ID']!,
    accessKeyId: process.env['CLOUDFLARE_R2_ACCESS_KEY_ID']!,
    secretAccessKey: process.env['CLOUDFLARE_R2_SECRET_ACCESS_KEY']!,
    bucketName: process.env['CLOUDFLARE_R2_BUCKET_NAME']!,
    region: process.env['CLOUDFLARE_R2_REGION'] || 'auto',
    endpoint: process.env['CLOUDFLARE_R2_ENDPOINT'] || `https://${process.env['CLOUDFLARE_R2_ACCOUNT_ID']}.r2.cloudflarestorage.com`
  },
  
  falAi: {
    apiKey: process.env['FAL_AI_API_KEY']!,
    modelId: process.env['FAL_AI_MODEL_ID'] || 'fal-ai/image-editing/photo-restoration'
  },
  
  revenueCat: {
    apiKey: process.env['REVENUECAT_API_KEY']!,
    webhookSecret: process.env['REVENUECAT_WEBHOOK_SECRET'] || ''
  },
  
  rateLimit: {
    windowMs: parseInt(process.env['RATE_LIMIT_WINDOW_MS'] || '900000', 10), // 15 minutes
    maxRequests: parseInt(process.env['RATE_LIMIT_MAX_REQUESTS'] || '100', 10)
  },
  
  cors: {
    origin: process.env['CORS_ORIGIN']?.split(',') || ['http://localhost:3000']
  },
  
  upload: {
    maxFileSize: parseInt(process.env['MAX_FILE_SIZE'] || '10485760', 10), // 10MB
    allowedFileTypes: process.env['ALLOWED_FILE_TYPES']?.split(',') || ['image/jpeg', 'image/png', 'image/webp']
  }
};

export default config;