import { Request } from 'express';

export interface User {
  id: string;
  anonymousId: string;
  credits: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface RestorationJob {
  id: string;
  userId: string;
  originalImageUrl: string;
  restoredImageUrl?: string;
  status: RestorationStatus;
  creditsUsed: number;
  falJobId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type RestorationStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface CreditTransaction {
  id: string;
  userId: string;
  amount: number;
  type: TransactionType;
  description: string;
  revenueCatTransactionId?: string;
  createdAt: Date;
}

export type TransactionType = 'PURCHASE' | 'USAGE' | 'REFUND';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface AuthRequest extends Request {
  user?: User;
}

export interface FalAiResponse {
  request_id: string;
  status: string;
  image?: {
    url: string;
    width: number;
    height: number;
  };
}

export interface RevenueCatWebhookEvent {
  api_version: string;
  event: {
    type: string;
    id: string;
    event_timestamp_ms: number;
    app_user_id: string;
    aliases: string[];
    original_app_user_id: string;
    product_id: string;
    period_type: string;
    purchased_at_ms: number;
    expiration_at_ms?: number;
    environment: string;
    entitlement_id?: string;
    entitlement_ids: string[];
    presented_offering_id?: string;
    transaction_id: string;
    original_transaction_id: string;
    is_family_share: boolean;
    country_code: string;
    app_id: string;
    offer_code?: string;
    currency: string;
    price: number;
    price_in_purchased_currency: number;
    subscriber_attributes: Record<string, unknown>;
    store: string;
    takehome_percentage: number;
    commission_percentage: number;
  };
}

export interface CloudflareR2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  region: string;
  endpoint: string;
}

export interface AppConfig {
  port: number;
  nodeEnv: string;
  apiVersion: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  databaseUrl: string;
  cloudflareR2: CloudflareR2Config;
  falAi: {
    apiKey: string;
    modelId: string;
  };
  revenueCat: {
    apiKey: string;
    webhookSecret: string;
  };
  rateLimit: {
    windowMs: number;
    maxRequests: number;
  };
  cors: {
    origin: string[];
  };
  upload: {
    maxFileSize: number;
    allowedFileTypes: string[];
  };
}