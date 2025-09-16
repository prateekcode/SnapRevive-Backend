import axios, { AxiosResponse } from 'axios';
import crypto from 'crypto';
import { config } from '@/config';
import logger from '@/utils/logger';
import prisma from '@/utils/database';
import { RevenueCatWebhookEvent } from '@/types';

class RevenueCatService {
  private apiKey: string;
  private webhookSecret: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = config.revenueCat.apiKey;
    this.webhookSecret = config.revenueCat.webhookSecret;
    this.baseUrl = 'https://api.revenuecat.com/v1';
  }

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(payload: string, signature: string): boolean {
    if (!this.webhookSecret) {
      logger.warn('RevenueCat webhook secret not configured');
      return true; // Allow if no secret is configured
    }

    try {
      const expectedSignature = crypto
        .createHmac('sha256', this.webhookSecret)
        .update(payload)
        .digest('hex');

      return crypto.timingSafeEqual(
        Buffer.from(signature, 'hex'),
        Buffer.from(expectedSignature, 'hex')
      );
    } catch (error) {
      logger.error('Error verifying webhook signature:', error);
      return false;
    }
  }

  /**
   * Get subscriber information
   */
  async getSubscriber(appUserId: string): Promise<any> {
    try {
      const response: AxiosResponse = await axios.get(
        `${this.baseUrl}/subscribers/${appUserId}`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data;
    } catch (error) {
      logger.error('Error fetching subscriber:', error);
      throw new Error('Failed to fetch subscriber information');
    }
  }

  /**
   * Process webhook event
   */
  async processWebhookEvent(event: RevenueCatWebhookEvent): Promise<void> {
    try {
      const { type, app_user_id, product_id, transaction_id, price } = event.event;

      logger.info(`Processing RevenueCat webhook: ${type} for user ${app_user_id}`);

      // Find user by anonymous ID (RevenueCat app_user_id should match our anonymousId)
      const user = await prisma.user.findUnique({
        where: { anonymousId: app_user_id }
      });

      if (!user) {
        logger.error(`User not found for app_user_id: ${app_user_id}`);
        return;
      }

      switch (type) {
        case 'INITIAL_PURCHASE':
        case 'RENEWAL':
        case 'NON_RENEWING_PURCHASE':
          await this.handlePurchase(user.id, product_id, transaction_id, price);
          break;

        case 'CANCELLATION':
        case 'REFUND':
          await this.handleRefund(user.id, transaction_id, price);
          break;

        default:
          logger.info(`Unhandled webhook event type: ${type}`);
      }
    } catch (error) {
      logger.error('Error processing webhook event:', error);
      throw error;
    }
  }

  /**
   * Handle purchase events
   */
  private async handlePurchase(
    userId: string,
    productId: string,
    transactionId: string,
    _price: number
  ): Promise<void> {
    try {
      // Check if transaction already processed
      const existingTransaction = await prisma.creditTransaction.findFirst({
        where: { revenueCatTransactionId: transactionId }
      });

      if (existingTransaction) {
        logger.info(`Transaction already processed: ${transactionId}`);
        return;
      }

      // Determine credits based on product ID
      const credits = this.getCreditsForProduct(productId);

      // Start transaction
      await prisma.$transaction(async (tx: any) => {
        // Add credits to user
        await tx.user.update({
          where: { id: userId },
          data: { credits: { increment: credits } }
        });

        // Record transaction
        await tx.creditTransaction.create({
          data: {
            userId,
            amount: credits,
            type: 'PURCHASE',
            description: `Purchased ${credits} credits via ${productId}`,
            revenueCatTransactionId: transactionId
          }
        });
      });

      logger.info(`Added ${credits} credits to user ${userId} for transaction ${transactionId}`);
    } catch (error) {
      logger.error('Error handling purchase:', error);
      throw error;
    }
  }

  /**
   * Handle refund events
   */
  private async handleRefund(
    userId: string,
    transactionId: string,
    _price: number
  ): Promise<void> {
    try {
      // Find original transaction
      const originalTransaction = await prisma.creditTransaction.findFirst({
        where: { 
          revenueCatTransactionId: transactionId,
          type: 'PURCHASE'
        }
      });

      if (!originalTransaction) {
        logger.error(`Original transaction not found for refund: ${transactionId}`);
        return;
      }

      // Start transaction
      await prisma.$transaction(async (tx: any) => {
        // Deduct credits from user (but don't go below 0)
        const user = await tx.user.findUnique({ where: { id: userId } });
        const creditsToDeduct = Math.min(user?.credits || 0, originalTransaction.amount);

        await tx.user.update({
          where: { id: userId },
          data: { credits: { decrement: creditsToDeduct } }
        });

        // Record refund transaction
        await tx.creditTransaction.create({
          data: {
            userId,
            amount: -creditsToDeduct,
            type: 'REFUND',
            description: `Refund for transaction ${transactionId}`,
            revenueCatTransactionId: transactionId
          }
        });
      });

      logger.info(`Processed refund for user ${userId}, transaction ${transactionId}`);
    } catch (error) {
      logger.error('Error handling refund:', error);
      throw error;
    }
  }

  /**
   * Map product ID to credit amount
   */
  private getCreditsForProduct(productId: string): number {
    const creditMapping: Record<string, number> = {
      'credits_5': 5,
      'credits_10': 10,
      'credits_25': 25,
      'credits_50': 50,
      'credits_100': 100,
      'credits_250': 250,
      'credits_500': 500,
    };

    return creditMapping[productId] || 0;
  }

  /**
   * Validate receipt (for additional security)
   */
  async validateReceipt(_receipt: string, _userId: string): Promise<boolean> {
    try {
      // This would typically involve validating the receipt with RevenueCat
      // For now, we'll assume the webhook handles validation
      return true;
    } catch (error) {
      logger.error('Error validating receipt:', error);
      return false;
    }
  }
}

export default new RevenueCatService();