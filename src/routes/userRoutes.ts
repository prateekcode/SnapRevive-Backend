import { Router } from 'express';
import { authenticateUser, requireAuth } from '@/middleware/auth';
import {
  getProfile,
  getCreditBalance,
  getCreditHistory,
  getRestorationHistory,
  getUserStats
} from '@/controllers/userController';

const router = Router();

// Get user profile
router.get('/profile', 
  authenticateUser,
  requireAuth,
  getProfile
);

// Get credit balance
router.get('/credits', 
  authenticateUser,
  requireAuth,
  getCreditBalance
);

// Get credit purchase history
router.get('/credits/history', 
  authenticateUser,
  requireAuth,
  getCreditHistory
);

// Get restoration history
router.get('/restorations', 
  authenticateUser,
  requireAuth,
  getRestorationHistory
);

// Get user statistics
router.get('/stats', 
  authenticateUser,
  requireAuth,
  getUserStats
);

export default router;