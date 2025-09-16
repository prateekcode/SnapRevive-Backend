import { Response } from 'express';
import multer from 'multer';
import prisma from '@/utils/database';
import logger from '@/utils/logger';
import storageService from '@/services/storage';
import falAiService from '@/services/falAi';
import { AuthRequest, ApiResponse, RestorationStatus } from '@/types';
import { asyncHandler, AppError } from '@/middleware/errorHandler';
import { config } from '@/config';

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.upload.maxFileSize, // 10MB
  },
  fileFilter: (_req, file, cb) => {
    if (config.upload.allowedFileTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, and WebP are allowed.'));
    }
  },
});

export const uploadMiddleware = upload.single('image');

/**
 * Create a new photo restoration job
 */
export const createRestoration = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const file = req.file;

  if (!file) {
    throw new AppError('No image file provided', 400);
  }

  // Check if user has enough credits
  const creditsRequired = 1; // Each restoration costs 1 credit
  if (user.credits < creditsRequired) {
    throw new AppError('Insufficient credits', 402);
  }

  // Validate image
  const { isValid } = await storageService.validateImage(file.buffer);
  if (!isValid) {
    throw new AppError('Invalid image file', 400);
  }

  try {
    // Upload original image to storage
    const originalImageUrl = await storageService.uploadImage(
      file.buffer,
      file.originalname,
      'original'
    );

    // Create restoration job in database
    const restorationJob = await prisma.restorationJob.create({
      data: {
        userId: user.id,
        originalImageUrl,
        status: 'PENDING',
        creditsUsed: creditsRequired
      }
    });

    // Deduct credits and record transaction
    await prisma.$transaction(async (tx: any) => {
      await tx.user.update({
        where: { id: user.id },
        data: { credits: { decrement: creditsRequired } }
      });

      await tx.creditTransaction.create({
        data: {
          userId: user.id,
          amount: -creditsRequired,
          type: 'USAGE',
          description: `Photo restoration job ${restorationJob.id}`
        }
      });
    });

    // Start restoration process asynchronously
    processRestorationAsync(restorationJob.id, originalImageUrl);

    const response: ApiResponse = {
      success: true,
      data: {
        jobId: restorationJob.id,
        status: restorationJob.status,
        originalImageUrl: restorationJob.originalImageUrl,
        creditsUsed: restorationJob.creditsUsed,
        createdAt: restorationJob.createdAt
      },
      message: 'Restoration job created successfully'
    };

    res.status(201).json(response);
  } catch (error) {
    logger.error('Error creating restoration job:', error);
    throw new AppError('Failed to create restoration job', 500);
  }
});

/**
 * Get restoration job status
 */
export const getRestorationStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const { id } = req.params;

  if (!id) {
    throw new AppError('Restoration job ID is required', 400);
  }

  const restorationJob = await prisma.restorationJob.findFirst({
    where: {
      id,
      userId: user.id
    }
  });

  if (!restorationJob) {
    throw new AppError('Restoration job not found', 404);
  }

  const response: ApiResponse = {
    success: true,
    data: {
      id: restorationJob.id,
      status: restorationJob.status,
      originalImageUrl: restorationJob.originalImageUrl,
      restoredImageUrl: restorationJob.restoredImageUrl,
      creditsUsed: restorationJob.creditsUsed,
      createdAt: restorationJob.createdAt,
      updatedAt: restorationJob.updatedAt
    }
  };

  res.json(response);
});

/**
 * Get all restoration jobs for user
 */
export const getRestorations = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const page = parseInt(req.query['page'] as string) || 1;
  const limit = parseInt(req.query['limit'] as string) || 10;
  const status = req.query['status'] as RestorationStatus;
  const skip = (page - 1) * limit;

  const whereClause: any = { userId: user.id };
  if (status) {
    whereClause.status = status;
  }

  const [restorations, total] = await Promise.all([
    prisma.restorationJob.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit
    }),
    prisma.restorationJob.count({
      where: whereClause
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
 * Delete a restoration job
 */
export const deleteRestoration = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const { id } = req.params;

  if (!id) {
    throw new AppError('Restoration job ID is required', 400);
  }

  const restorationJob = await prisma.restorationJob.findFirst({
    where: {
      id,
      userId: user.id
    }
  });

  if (!restorationJob) {
    throw new AppError('Restoration job not found', 404);
  }

  try {
    // Delete images from storage
    if (restorationJob.originalImageUrl) {
      const originalKey = storageService.extractKeyFromUrl(restorationJob.originalImageUrl);
      await storageService.deleteImage(originalKey);
    }

    if (restorationJob.restoredImageUrl) {
      const restoredKey = storageService.extractKeyFromUrl(restorationJob.restoredImageUrl);
      await storageService.deleteImage(restoredKey);
    }

    // Delete job from database
    await prisma.restorationJob.delete({
      where: { id }
    });

    const response: ApiResponse = {
      success: true,
      message: 'Restoration job deleted successfully'
    };

    res.json(response);
  } catch (error) {
    logger.error('Error deleting restoration job:', error);
    throw new AppError('Failed to delete restoration job', 500);
  }
});

/**
 * Process restoration asynchronously
 */
async function processRestorationAsync(jobId: string, originalImageUrl: string): Promise<void> {
  try {
    // Update status to processing
    await prisma.restorationJob.update({
      where: { id: jobId },
      data: { status: 'PROCESSING' }
    });

    // Submit to fal.ai
    const { jobId: falJobId } = await falAiService.submitRestorationJob(originalImageUrl);
    
    // Update with fal.ai job ID
    await prisma.restorationJob.update({
      where: { id: jobId },
      data: { falJobId }
    });

    // Wait for completion
    const result = await falAiService.waitForCompletion(falJobId);

    if (result.image?.url) {
      // Download restored image
      const restoredImageBuffer = await falAiService.downloadImage(result.image.url);
      
      // Upload to our storage
      const restoredImageUrl = await storageService.uploadImage(
        restoredImageBuffer,
        `restored_${jobId}.jpg`,
        'restored'
      );

      // Update job with completed status
      await prisma.restorationJob.update({
        where: { id: jobId },
        data: {
          status: 'COMPLETED',
          restoredImageUrl
        }
      });

      logger.info(`Restoration job completed: ${jobId}`);
    } else {
      throw new Error('No restored image URL in response');
    }
  } catch (error) {
    logger.error(`Error processing restoration job ${jobId}:`, error);
    
    // Update status to failed
    await prisma.restorationJob.update({
      where: { id: jobId },
      data: { status: 'FAILED' }
    });
  }
}