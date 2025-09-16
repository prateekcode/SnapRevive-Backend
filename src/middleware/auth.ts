import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import prisma from '@/utils/database';
import logger from '@/utils/logger';
import { config } from '@/config';
import { AuthRequest } from '@/types';

export const authenticateUser = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      // Create new anonymous user
      const anonymousId = uuidv4();
      const user = await prisma.user.create({
        data: {
          anonymousId,
          credits: 5 // Give 5 free credits to new users
        }
      });

      const newToken = jwt.sign(
        { userId: user.id, anonymousId: user.anonymousId },
        config.jwtSecret,
        { expiresIn: config.jwtExpiresIn } as jwt.SignOptions
      );

      res.setHeader('X-Auth-Token', newToken);
      req.user = user;
      logger.info(`Created new anonymous user: ${user.id}`);
      return next();
    }

    // Verify existing token
    const decoded = jwt.verify(token, config.jwtSecret) as {
      userId: string;
      anonymousId: string;
    };

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId }
    });

    if (!user) {
      res.status(401).json({
        success: false,
        error: 'Invalid token - user not found'
      });
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        success: false,
        error: 'Invalid token'
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: 'Authentication failed'
    });
  }
};

export const requireAuth = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      error: 'Authentication required'
    });
    return;
  }
  next();
};