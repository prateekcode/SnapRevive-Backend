import { Response } from 'express';
import prisma from '@/utils/database';
import { AuthRequest, ApiResponse } from '@/types';
import { asyncHandler } from '@/middleware/errorHandler';

/**
 * Get current user profile
 */
export const getProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user!;

  const response: ApiResponse = {
    success: true,
    data: {
      id: user.id,
      anonymousId: user.anonymousId,
      credits: user.credits,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    }
  };

  res.json(response);
});

/**
 * Get user's credit balance
 */
export const getCreditBalance = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user!;

  const response: ApiResponse = {
    success: true,
    data: {
      credits: user.credits
    }
  };

  res.json(response);
});

/**
 * Get user's credit transaction history
 */
export const getCreditHistory = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const page = parseInt(req.query['page'] as string) || 1;
  const limit = parseInt(req.query['limit'] as string) || 10;
  const skip = (page - 1) * limit;

  const [transactions, total] = await Promise.all([
    prisma.creditTransaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      select: {
        id: true,
        amount: true,
        type: true,
        description: true,
        createdAt: true
      }
    }),
    prisma.creditTransaction.count({
      where: { userId: user.id }
    })
  ]);

  const response: ApiResponse = {
    success: true,
    data: {
      transactions,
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

/**
 * Get user's restoration history
 */
export const getRestorationHistory = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const page = parseInt(req.query['page'] as string) || 1;
  const limit = parseInt(req.query['limit'] as string) || 10;
  const skip = (page - 1) * limit;

  const [restorations, total] = await Promise.all([
    prisma.restorationJob.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      select: {
        id: true,
        originalImageUrl: true,
        restoredImageUrl: true,
        status: true,
        creditsUsed: true,
        createdAt: true,
        updatedAt: true
      }
    }),
    prisma.restorationJob.count({
      where: { userId: user.id }
    })
  ]);

  const response: ApiResponse = {
    success: true,
    data: {
      restorations,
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

/**
 * Get user statistics
 */
export const getUserStats = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user!;

  const [
    totalRestorations,
    completedRestorations,
    totalCreditsUsed,
    totalCreditsPurchased
  ] = await Promise.all([
    prisma.restorationJob.count({
      where: { userId: user.id }
    }),
    prisma.restorationJob.count({
      where: { 
        userId: user.id,
        status: 'COMPLETED'
      }
    }),
    prisma.creditTransaction.aggregate({
      where: { 
        userId: user.id,
        type: 'USAGE'
      },
      _sum: { amount: true }
    }),
    prisma.creditTransaction.aggregate({
      where: { 
        userId: user.id,
        type: 'PURCHASE'
      },
      _sum: { amount: true }
    })
  ]);

  const response: ApiResponse = {
    success: true,
    data: {
      totalRestorations,
      completedRestorations,
      totalCreditsUsed: Math.abs(totalCreditsUsed._sum.amount || 0),
      totalCreditsPurchased: totalCreditsPurchased._sum.amount || 0,
      currentCredits: user.credits
    }
  };

  res.json(response);
});