import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { AppError } from './errorHandler';

export const validateRequest = (schema: {
  body?: Joi.ObjectSchema;
  query?: Joi.ObjectSchema;
  params?: Joi.ObjectSchema;
}) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const errors: string[] = [];

    // Validate request body
    if (schema.body) {
      const { error } = schema.body.validate(req.body);
      if (error) {
        errors.push(`Body: ${error.details.map(d => d.message).join(', ')}`);
      }
    }

    // Validate query parameters
    if (schema.query) {
      const { error } = schema.query.validate(req.query);
      if (error) {
        errors.push(`Query: ${error.details.map(d => d.message).join(', ')}`);
      }
    }

    // Validate route parameters
    if (schema.params) {
      const { error } = schema.params.validate(req.params);
      if (error) {
        errors.push(`Params: ${error.details.map(d => d.message).join(', ')}`);
      }
    }

    if (errors.length > 0) {
      throw new AppError(`Validation failed: ${errors.join('; ')}`, 400);
    }

    next();
  };
};

// Common validation schemas
export const schemas = {
  // File upload validation
  fileUpload: {
    body: Joi.object({
      // Additional fields can be added here
    })
  },

  // Restoration job validation
  createRestoration: {
    body: Joi.object({
      imageUrl: Joi.string().uri().optional(),
      // Image will be uploaded via multipart/form-data
    })
  },

  // Credit purchase validation
  creditPurchase: {
    body: Joi.object({
      productId: Joi.string().required(),
      transactionId: Joi.string().required(),
      receipt: Joi.string().required()
    })
  },

  // Pagination validation
  pagination: {
    query: Joi.object({
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(100).default(10),
      sortBy: Joi.string().valid('createdAt', 'updatedAt').default('createdAt'),
      sortOrder: Joi.string().valid('asc', 'desc').default('desc')
    })
  },

  // ID parameter validation
  idParam: {
    params: Joi.object({
      id: Joi.string().required()
    })
  }
};