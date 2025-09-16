import { Router } from 'express';
import { authenticateUser, requireAuth } from '@/middleware/auth';
import { validateRequest, schemas } from '@/middleware/validation';
import {
  uploadMiddleware,
  createRestoration,
  getRestorationStatus,
  getRestorations,
  deleteRestoration
} from '@/controllers/restorationController';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticateUser);

/**
 * @route   POST /api/v1/restorations
 * @desc    Create a new photo restoration job
 * @access  Private (requires authentication)
 * @body    image - Image file (multipart/form-data)
 * @body    prompt - Optional restoration prompt
 */
router.post(
  '/',
  requireAuth,
  uploadMiddleware,
  validateRequest(schemas.createRestoration),
  createRestoration
);

/**
 * @route   GET /api/v1/restorations
 * @desc    Get all restoration jobs for the authenticated user
 * @access  Private (requires authentication)
 * @query   page - Page number (default: 1)
 * @query   limit - Items per page (default: 10, max: 50)
 * @query   status - Filter by status (optional)
 */
router.get('/', requireAuth, getRestorations);

/**
 * @route   GET /api/v1/restorations/:id
 * @desc    Get restoration job status and details
 * @access  Private (requires authentication)
 * @param   id - Restoration job ID
 */
router.get('/:id', requireAuth, getRestorationStatus);

/**
 * @route   DELETE /api/v1/restorations/:id
 * @desc    Delete a restoration job
 * @access  Private (requires authentication)
 * @param   id - Restoration job ID
 */
router.delete('/:id', requireAuth, deleteRestoration);

export default router;