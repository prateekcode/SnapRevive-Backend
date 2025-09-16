import { Request, Response } from 'express';
import prisma from '@/utils/database';
import revenueCatService from '@/services/revenueCat';
import logger from '@/utils/logger';
import { AuthRequest, ApiResponse, RevenueCatWebhookEvent } from '@/types';
import { asyncHandler, AppError } from '@/middleware/errorHandler';

/**
 * Handle RevenueCat webhook events
 */
export const handleWebhook = asyncHandler(async (req: Request, res: Response) => {
  const signature = req.headers['x-revenuecat-signature'] as string;
  const payload = JSON.stringify(req.body);

  // Verify webhook signature
  if (!revenueCatService.verifyWebhookSignature(payload, signature)) {
    throw new AppError('Invalid webhook signature', 401);
  }

  const event: RevenueCatWebhookEvent = req.body;

  try {
    await revenueCatService.processWebhookEvent(event);
    
    logger.info(`Successfully processed RevenueCat webhook: ${event.event.type}`);
    
    res.status(200).json({ received: true });
  } catch (error) {
    logger.error('Error processing RevenueCat webhook:', error);
    throw new AppError('Failed to process webhook', 500);
  }
});

/**
 * Get available credit packages
 */
export const getCreditPackages = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const packages = [
    {
      id: 'credits_5',
      name: '5 Credits',
      credits: 5,
      price: '$0.99',
      description: 'Perfect for trying out the service'
    },
    {
      id: 'credits_10',
      name: '10 Credits',
      credits: 10,
      price: '$1.99',
      description: 'Great for occasional use',
      popular: false
    },
    {
      id: 'credits_25',
      name: '25 Credits',
      credits: 25,
      price: '$4.99',
      description: 'Best value for regular users',
      popular: true
    },
    {
      id: 'credits_50',
      name: '50 Credits',
      credits: 50,
      price: '$9.99',
      description: 'For heavy users'
    },
    {
      id: 'credits_100',
      name: '100 Credits',
      credits: 100,
      price: '$19.99',
      description: 'Maximum value pack'
    },
    {
      id: 'credits_250',
      name: '250 Credits',
      credits: 250,
      price: '$39.99',
      description: 'Professional package'
    },
    {
      id: 'credits_500',
      name: '500 Credits',
      credits: 500,
      price: '$79.99',
      description: 'Enterprise package'
    }
  ];

  const response: ApiResponse = {
    success: true,
    data: { packages }
  };

  res.json(response);
});

/**
 * Validate purchase receipt (additional security layer)
 */
export const validatePurchase = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const { receipt, productId, transactionId } = req.body;

  if (!receipt || !productId || !transactionId) {
    throw new AppError('Missing required fields: receipt, productId, transactionId', 400);
  }

  try {
    const isValid = await revenueCatService.validateReceipt(receipt, user.id);
    
    if (!isValid) {
      throw new AppError('Invalid receipt', 400);
    }

    const response: ApiResponse = {
      success: true,
      data: { valid: true },
      message: 'Receipt validated successfully'
    };

    res.json(response);
  } catch (error) {
    logger.error('Error validating purchase:', error);
    throw new AppError('Failed to validate purchase', 500);
  }
});

/**
 * Get credit pricing information
 */
export const getCreditPricing = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const pricing = {
    basePrice: 0.20, // $0.20 per credit
    packages: [
      { credits: 5, price: 0.99, pricePerCredit: 0.198 },
      { credits: 10, price: 1.99, pricePerCredit: 0.199 },
      { credits: 25, price: 4.99, pricePerCredit: 0.1996 },
      { credits: 50, price: 9.99, pricePerCredit: 0.1998 },
      { credits: 100, price: 19.99, pricePerCredit: 0.1999 },
      { credits: 250, price: 39.99, pricePerCredit: 0.15996 },
      { credits: 500, price: 79.99, pricePerCredit: 0.15998 }
    ],
    currency: 'USD'
  };

  const response: ApiResponse = {
    success: true,
    data: pricing
  };

  res.json(response);
});

/**
 * Get user's purchase history
 */
export const getPurchaseHistory = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const page = parseInt(req.query['page'] as string) || 1;
  const limit = parseInt(req.query['limit'] as string) || 10;
  const skip = (page - 1) * limit;

  const [purchases, total] = await Promise.all([
    prisma.creditTransaction.findMany({
      where: { 
        userId: user.id,
        type: 'PURCHASE'
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      select: {
        id: true,
        amount: true,
        description: true,
        revenueCatTransactionId: true,
        createdAt: true
      }
    }),
    prisma.creditTransaction.count({
      where: { 
        userId: user.id,
        type: 'PURCHASE'
      }
    })
  ]);

  const response: ApiResponse = {
    success: true,
    data: {
      purchases,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  };

  res.json(response);
});