# SnapRevive API Documentation

## Overview

SnapRevive is a photo restoration service that uses AI to enhance and restore old or damaged photos. This API provides endpoints for user management, photo restoration jobs, and credit system management.

**Base URL:** `http://localhost:3000`  
**API Version:** `v1`  
**Authentication:** JWT Token-based (automatic anonymous user creation)

## Table of Contents

1. [Authentication](#authentication)
2. [Error Handling](#error-handling)
3. [Rate Limiting](#rate-limiting)
4. [Endpoints](#endpoints)
   - [Health & Info](#health--info)
   - [User Management](#user-management)
   - [Photo Restoration](#photo-restoration)
   - [Credits System](#credits-system)

---

## Authentication

SnapRevive uses a unique authentication system that automatically creates anonymous users:

### How it works:
1. **No Token Provided**: A new anonymous user is created with 5 free credits
2. **Token Provided**: Validates existing user session
3. **Invalid Token**: Returns 401 error

### Headers:
```
Authorization: Bearer <jwt_token>
```

### Response Headers:
- `X-Auth-Token`: New JWT token (when anonymous user is created)

### Token Structure:
```json
{
  "userId": "uuid",
  "anonymousId": "uuid",
  "iat": 1234567890,
  "exp": 1234567890
}
```

---

## Error Handling

All API responses follow a consistent format:

### Success Response:
```json
{
  "success": true,
  "data": {},
  "message": "Optional success message"
}
```

### Error Response:
```json
{
  "success": false,
  "error": "Error description",
  "message": "Optional error message"
}
```

### HTTP Status Codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `402` - Payment Required (Insufficient Credits)
- `404` - Not Found
- `429` - Too Many Requests
- `500` - Internal Server Error

---

## Rate Limiting

- **Window**: 15 minutes
- **Max Requests**: 100 per window per IP
- **Headers**: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`

---

## Endpoints

### Health & Info

#### GET /health
Check API health status.

**Authentication:** None required

**Response:**
```json
{
  "success": true,
  "message": "SnapRevive API is running",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "version": "1.0.0"
}
```

#### GET /api
Get API documentation overview.

**Authentication:** None required

**Response:**
```json
{
  "success": true,
  "message": "SnapRevive API Documentation",
  "version": "1.0.0",
  "endpoints": {
    "health": "GET /health",
    "users": {
      "profile": "GET /api/v1/users/profile",
      "credits": "GET /api/v1/users/credits",
      "creditHistory": "GET /api/v1/users/credits/history",
      "restorationHistory": "GET /api/v1/users/restorations/history",
      "stats": "GET /api/v1/users/stats"
    },
    "restorations": {
      "create": "POST /api/v1/restorations",
      "getAll": "GET /api/v1/restorations",
      "getById": "GET /api/v1/restorations/:id",
      "delete": "DELETE /api/v1/restorations/:id"
    },
    "credits": {
      "packages": "GET /api/v1/credits/packages",
      "pricing": "GET /api/v1/credits/pricing",
      "purchaseHistory": "GET /api/v1/credits/purchases",
      "validate": "POST /api/v1/credits/validate",
      "webhook": "POST /api/v1/credits/webhook"
    }
  }
}
```

---

### User Management

#### GET /api/v1/users/profile
Get current user profile information.

**Authentication:** Required

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "anonymousId": "550e8400-e29b-41d4-a716-446655440001",
    "credits": 15,
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

#### GET /api/v1/users/credits
Get user's current credit balance.

**Authentication:** Required

**Response:**
```json
{
  "success": true,
  "data": {
    "credits": 15
  }
}
```

#### GET /api/v1/users/credits/history
Get user's credit transaction history.

**Authentication:** Required

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10, max: 100)

**Example Request:**
```
GET /api/v1/users/credits/history?page=1&limit=10
```

**Response:**
```json
{
  "success": true,
  "data": {
    "transactions": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440002",
        "amount": -1,
        "type": "USAGE",
        "description": "Photo restoration job 550e8400-e29b-41d4-a716-446655440003",
        "createdAt": "2024-01-15T10:30:00.000Z"
      },
      {
        "id": "550e8400-e29b-41d4-a716-446655440004",
        "amount": 25,
        "type": "PURCHASE",
        "description": "Credit package purchase",
        "createdAt": "2024-01-15T09:30:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 15,
      "totalPages": 2
    }
  }
}
```

#### GET /api/v1/users/restorations
Get user's restoration history.

**Authentication:** Required

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10, max: 100)

**Response:**
```json
{
  "success": true,
  "data": {
    "restorations": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440005",
        "originalImageUrl": "https://storage.example.com/original/image1.jpg",
        "restoredImageUrl": "https://storage.example.com/restored/image1.jpg",
        "status": "COMPLETED",
        "creditsUsed": 1,
        "createdAt": "2024-01-15T10:30:00.000Z",
        "updatedAt": "2024-01-15T10:35:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 5,
      "totalPages": 1
    }
  }
}
```

#### GET /api/v1/users/stats
Get user statistics and usage summary.

**Authentication:** Required

**Response:**
```json
{
  "success": true,
  "data": {
    "totalRestorations": 12,
    "completedRestorations": 10,
    "failedRestorations": 1,
    "pendingRestorations": 1,
    "totalCreditsUsed": 12,
    "totalCreditsPurchased": 50,
    "currentCredits": 38,
    "memberSince": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### Photo Restoration

#### POST /api/v1/restorations
Create a new photo restoration job.

**Authentication:** Required  
**Content-Type:** `multipart/form-data`

**Form Data:**
- `image` (required): Image file (JPEG, PNG, WebP)
- `prompt` (optional): Custom restoration instructions

**File Constraints:**
- Max file size: 10MB
- Supported formats: JPEG, PNG, WebP
- Credits required: 1 credit per restoration

**Example Request:**
```bash
curl -X POST http://localhost:3000/api/v1/restorations \
  -H "Authorization: Bearer <token>" \
  -F "image=@/path/to/photo.jpg" \
  -F "prompt=Restore this old family photo"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "jobId": "550e8400-e29b-41d4-a716-446655440006",
    "status": "PENDING",
    "originalImageUrl": "https://storage.example.com/original/photo.jpg",
    "creditsUsed": 1,
    "createdAt": "2024-01-15T10:30:00.000Z"
  },
  "message": "Restoration job created successfully"
}
```

**Error Responses:**
```json
// Insufficient credits
{
  "success": false,
  "error": "Insufficient credits"
}

// Invalid file type
{
  "success": false,
  "error": "Invalid file type. Only JPEG, PNG, and WebP are allowed."
}

// No file provided
{
  "success": false,
  "error": "No image file provided"
}
```

#### GET /api/v1/restorations
Get all restoration jobs for the authenticated user.

**Authentication:** Required

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10, max: 50)
- `status` (optional): Filter by status (`PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`)

**Example Request:**
```
GET /api/v1/restorations?page=1&limit=10&status=COMPLETED
```

**Response:**
```json
{
  "success": true,
  "data": {
    "restorations": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440007",
        "originalImageUrl": "https://storage.example.com/original/photo1.jpg",
        "restoredImageUrl": "https://storage.example.com/restored/photo1.jpg",
        "status": "COMPLETED",
        "creditsUsed": 1,
        "createdAt": "2024-01-15T10:30:00.000Z",
        "updatedAt": "2024-01-15T10:35:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 5,
      "totalPages": 1
    }
  }
}
```

#### GET /api/v1/restorations/:id
Get specific restoration job status and details.

**Authentication:** Required

**Path Parameters:**
- `id`: Restoration job ID

**Example Request:**
```
GET /api/v1/restorations/550e8400-e29b-41d4-a716-446655440007
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440007",
    "originalImageUrl": "https://storage.example.com/original/photo1.jpg",
    "restoredImageUrl": "https://storage.example.com/restored/photo1.jpg",
    "status": "COMPLETED",
    "creditsUsed": 1,
    "falJobId": "fal-job-12345",
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:35:00.000Z"
  }
}
```

**Status Values:**
- `PENDING`: Job created, waiting to be processed
- `PROCESSING`: AI is currently processing the image
- `COMPLETED`: Restoration completed successfully
- `FAILED`: Restoration failed due to an error

#### DELETE /api/v1/restorations/:id
Delete a restoration job and its associated images.

**Authentication:** Required

**Path Parameters:**
- `id`: Restoration job ID

**Example Request:**
```
DELETE /api/v1/restorations/550e8400-e29b-41d4-a716-446655440007
```

**Response:**
```json
{
  "success": true,
  "message": "Restoration job deleted successfully"
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Restoration job not found"
}
```

---

### Credits System

#### GET /api/v1/credits/packages
Get available credit packages for purchase.

**Authentication:** Required

**Response:**
```json
{
  "success": true,
  "data": {
    "packages": [
      {
        "id": "credits_5",
        "name": "5 Credits",
        "credits": 5,
        "price": "$0.99",
        "description": "Perfect for trying out the service"
      },
      {
        "id": "credits_10",
        "name": "10 Credits",
        "credits": 10,
        "price": "$1.99",
        "description": "Great for occasional use",
        "popular": false
      },
      {
        "id": "credits_25",
        "name": "25 Credits",
        "credits": 25,
        "price": "$4.99",
        "description": "Best value for regular users",
        "popular": true
      },
      {
        "id": "credits_50",
        "name": "50 Credits",
        "credits": 50,
        "price": "$9.99",
        "description": "For heavy users"
      },
      {
        "id": "credits_100",
        "name": "100 Credits",
        "credits": 100,
        "price": "$19.99",
        "description": "Maximum value pack"
      },
      {
        "id": "credits_250",
        "name": "250 Credits",
        "credits": 250,
        "price": "$39.99",
        "description": "Professional package"
      },
      {
        "id": "credits_500",
        "name": "500 Credits",
        "credits": 500,
        "price": "$79.99",
        "description": "Enterprise package"
      }
    ]
  }
}
```

#### GET /api/v1/credits/pricing
Get detailed pricing information for credit packages.

**Authentication:** Required

**Response:**
```json
{
  "success": true,
  "data": {
    "pricing": [
      {
        "packageId": "credits_5",
        "credits": 5,
        "price": 0.99,
        "currency": "USD",
        "pricePerCredit": 0.198
      },
      {
        "packageId": "credits_25",
        "credits": 25,
        "price": 4.99,
        "currency": "USD",
        "pricePerCredit": 0.1996,
        "savings": "Best Value"
      }
    ]
  }
}
```

#### GET /api/v1/credits/purchases
Get user's credit purchase history.

**Authentication:** Required

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10, max: 50)

**Response:**
```json
{
  "success": true,
  "data": {
    "purchases": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440008",
        "amount": 25,
        "type": "PURCHASE",
        "description": "Credit package purchase - 25 Credits",
        "revenueCatTransactionId": "rc_transaction_12345",
        "createdAt": "2024-01-15T09:30:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 3,
      "totalPages": 1
    }
  }
}
```

#### POST /api/v1/credits/validate
Validate a purchase receipt from the mobile app.

**Authentication:** Required  
**Content-Type:** `application/json`

**Request Body:**
```json
{
  "productId": "credits_25",
  "transactionId": "1000000123456789",
  "receipt": "base64_encoded_receipt_data"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "validated": true,
    "creditsAdded": 25,
    "newBalance": 40,
    "transactionId": "1000000123456789"
  },
  "message": "Purchase validated and credits added successfully"
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Invalid receipt or transaction already processed"
}
```

#### POST /api/v1/credits/webhook
Handle RevenueCat webhook events (for internal use).

**Authentication:** None (webhook signature verification)  
**Content-Type:** `application/json`

**Headers:**
- `X-RevenueCat-Signature`: Webhook signature for verification

**Request Body:**
```json
{
  "api_version": "1.0",
  "event": {
    "type": "INITIAL_PURCHASE",
    "id": "event_12345",
    "event_timestamp_ms": 1642248600000,
    "app_user_id": "550e8400-e29b-41d4-a716-446655440000",
    "product_id": "credits_25",
    "transaction_id": "1000000123456789",
    "price": 4.99,
    "currency": "USD"
  }
}
```

**Response:**
```json
{
  "received": true
}
```

---

## Data Models

### User
```typescript
interface User {
  id: string;
  anonymousId: string;
  credits: number;
  createdAt: Date;
  updatedAt: Date;
}
```

### RestorationJob
```typescript
interface RestorationJob {
  id: string;
  userId: string;
  originalImageUrl: string;
  restoredImageUrl?: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  creditsUsed: number;
  falJobId?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### CreditTransaction
```typescript
interface CreditTransaction {
  id: string;
  userId: string;
  amount: number;
  type: 'PURCHASE' | 'USAGE' | 'REFUND';
  description: string;
  revenueCatTransactionId?: string;
  createdAt: Date;
}
```

---

## Example Usage

### Complete Workflow Example

1. **Get user profile (creates anonymous user if needed):**
```bash
curl -X GET http://localhost:3000/api/v1/users/profile
```

2. **Upload photo for restoration:**
```bash
curl -X POST http://localhost:3000/api/v1/restorations \
  -H "Authorization: Bearer <token_from_step_1>" \
  -F "image=@old_photo.jpg"
```

3. **Check restoration status:**
```bash
curl -X GET http://localhost:3000/api/v1/restorations/<job_id> \
  -H "Authorization: Bearer <token>"
```

4. **Get credit packages:**
```bash
curl -X GET http://localhost:3000/api/v1/credits/packages \
  -H "Authorization: Bearer <token>"
```

5. **View restoration history:**
```bash
curl -X GET http://localhost:3000/api/v1/users/restorations \
  -H "Authorization: Bearer <token>"
```

---

## Support

For API support or questions, please refer to the application logs or contact the development team.

**Version:** 1.0.0  
**Last Updated:** January 2024