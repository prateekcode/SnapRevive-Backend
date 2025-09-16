import { Router } from 'express';
import userRoutes from './userRoutes';
import restorationRoutes from './restorationRoutes';
import creditsRoutes from './creditsRoutes';

const router = Router();

// API version prefix
const API_VERSION = '/api/v1';

// Mount routes
router.use(`${API_VERSION}/users`, userRoutes);
router.use(`${API_VERSION}/restorations`, restorationRoutes);
router.use(`${API_VERSION}/credits`, creditsRoutes);

// Health check endpoint
router.get('/health', (_req, res) => {
  res.json({
    success: true,
    message: 'SnapRevive API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API documentation endpoint
router.get('/api', (_req, res) => {
  res.json({
    success: true,
    message: 'SnapRevive API Documentation',
    version: '1.0.0',
    endpoints: {
      health: 'GET /health',
      users: {
        profile: 'GET /api/v1/users/profile',
        credits: 'GET /api/v1/users/credits',
        creditHistory: 'GET /api/v1/users/credits/history',
        restorationHistory: 'GET /api/v1/users/restorations/history',
        stats: 'GET /api/v1/users/stats'
      },
      restorations: {
        create: 'POST /api/v1/restorations',
        getAll: 'GET /api/v1/restorations',
        getById: 'GET /api/v1/restorations/:id',
        delete: 'DELETE /api/v1/restorations/:id'
      },
      credits: {
        packages: 'GET /api/v1/credits/packages',
        pricing: 'GET /api/v1/credits/pricing',
        purchaseHistory: 'GET /api/v1/credits/purchases',
        validatePurchase: 'POST /api/v1/credits/validate',
        webhook: 'POST /api/v1/credits/webhook'
      }
    }
  });
});

export default router;