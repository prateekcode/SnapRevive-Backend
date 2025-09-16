import { Router } from 'express';
import { authenticateUser, requireAuth } from '@/middleware/auth';
import { validateRequest, schemas } from '@/middleware/validation';
import {
  handleWebhook,
  getCreditPackages,
  validatePurchase,
  getCreditPricing,
  getPurchaseHistory
} from '@/controllers/creditsController';

const router = Router();

/**
 * @route   POST /api/v1/credits/webhook
 * @desc    Handle RevenueCat webhook events
 * @access  Public (webhook endpoint)
 * @note    This endpoint is called by RevenueCat and doesn't require authentication
 */
router.post('/webhook', handleWebhook);

// Apply authentication middleware to remaining routes
router.use(authenticateUser);

/**
 * @route   GET /api/v1/credits/packages
 * @desc    Get available credit packages
 * @access  Private (requires authentication)
 */
router.get('/packages', requireAuth, getCreditPackages);

/**
 * @route   GET /api/v1/credits/pricing
 * @desc    Get credit pricing information
 * @access  Private (requires authentication)
 */
router.get('/pricing', requireAuth, getCreditPricing);

/**
 * @route   GET /api/v1/credits/purchases
 * @desc    Get user's purchase history
 * @access  Private (requires authentication)
 * @query   page - Page number (default: 1)
 * @query   limit - Items per page (default: 10, max: 50)
 */
router.get('/purchases', requireAuth, getPurchaseHistory);

/**
 * @route   POST /api/v1/credits/validate
 * @desc    Validate a purchase receipt
 * @access  Private (requires authentication)
 * @body    receipt - Purchase receipt data
 * @body    productId - Product identifier
 * @body    transactionId - Transaction identifier
 */
router.post(
  '/validate',
  requireAuth,
  validateRequest(schemas.creditPurchase),
  validatePurchase
);

export default router;