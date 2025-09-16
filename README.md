# SnapRevive Backend

A production-ready TypeScript backend for the SnapRevive photo restoration application. This API provides anonymous user management, credit-based photo restoration using fal.ai, Cloudflare R2 storage, and RevenueCat integration for in-app purchases.

## Features

- 🔐 **Anonymous Authentication**: Secure user management without requiring registration
- 🎨 **AI Photo Restoration**: Integration with fal.ai for high-quality photo restoration
- ☁️ **Cloud Storage**: Cloudflare R2 for scalable image storage
- 💳 **In-App Purchases**: RevenueCat integration for credit purchases
- 📊 **Credit System**: Flexible credit-based usage tracking
- 🛡️ **Security**: Rate limiting, CORS, helmet, and comprehensive error handling
- 📝 **Logging**: Structured logging with Winston
- 🗄️ **Database**: PostgreSQL with Prisma ORM
- 🧪 **Testing**: Jest testing framework setup
- 📚 **Documentation**: Comprehensive API documentation

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Storage**: Cloudflare R2 (S3-compatible)
- **AI Service**: fal.ai
- **Payments**: RevenueCat
- **Authentication**: JWT tokens
- **Validation**: Joi
- **Logging**: Winston
- **Testing**: Jest

## Prerequisites

- Node.js 18+ 
- PostgreSQL database
- Cloudflare R2 account
- fal.ai API key
- RevenueCat account

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd snaprevive-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp .env.example .env
   ```
   
   Fill in your environment variables in `.env`:
   ```env
   # Database
   DATABASE_URL="postgresql://username:password@localhost:5432/snaprevive"
   
   # JWT
   JWT_SECRET="your-super-secret-jwt-key"
   JWT_EXPIRES_IN="7d"
   
   # Cloudflare R2
   CLOUDFLARE_R2_ACCOUNT_ID="your-account-id"
   CLOUDFLARE_R2_ACCESS_KEY_ID="your-access-key"
   CLOUDFLARE_R2_SECRET_ACCESS_KEY="your-secret-key"
   CLOUDFLARE_R2_BUCKET_NAME="snaprevive-images"
   CLOUDFLARE_R2_PUBLIC_URL="https://your-bucket.r2.dev"
   
   # fal.ai
   FAL_AI_API_KEY="your-fal-ai-key"
   FAL_AI_MODEL_ID="fal-ai/imageutils/rembg"
   
   # RevenueCat
   REVENUECAT_API_KEY="your-revenuecat-api-key"
   REVENUECAT_WEBHOOK_SECRET="your-webhook-secret"
   ```

4. **Database Setup**
   ```bash
   # Generate Prisma client
   npm run prisma:generate
   
   # Run database migrations
   npm run prisma:migrate
   ```

5. **Start Development Server**
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm test` - Run tests
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Run tests with coverage
- `npm run lint` - Lint code
- `npm run lint:fix` - Fix linting issues
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio

## API Documentation

### Base URL
- Development: `http://localhost:3000`
- Production: `https://api.snaprevive.app`

### Authentication
The API uses JWT tokens for authentication. Anonymous users are automatically created and assigned a unique ID.

### Endpoints

#### Health Check
- `GET /health` - API health status

#### Users
- `GET /api/v1/users/profile` - Get user profile
- `GET /api/v1/users/credits` - Get credit balance
- `GET /api/v1/users/credits/history` - Get credit transaction history
- `GET /api/v1/users/restorations/history` - Get restoration history
- `GET /api/v1/users/stats` - Get user statistics

#### Restorations
- `POST /api/v1/restorations` - Create restoration job
- `GET /api/v1/restorations` - Get all restoration jobs
- `GET /api/v1/restorations/:id` - Get restoration status
- `DELETE /api/v1/restorations/:id` - Delete restoration job

#### Credits
- `GET /api/v1/credits/packages` - Get credit packages
- `GET /api/v1/credits/pricing` - Get pricing information
- `GET /api/v1/credits/purchases` - Get purchase history
- `POST /api/v1/credits/validate` - Validate purchase receipt
- `POST /api/v1/credits/webhook` - RevenueCat webhook (public)

### Request/Response Format

All API responses follow this format:
```json
{
  "success": true,
  "data": { ... },
  "message": "Optional message"
}
```

Error responses:
```json
{
  "success": false,
  "error": "Error message",
  "details": "Optional error details"
}
```

## Database Schema

### User
- `id` - Unique identifier
- `anonymousId` - Anonymous user identifier
- `credits` - Available credits
- `createdAt` - Creation timestamp
- `updatedAt` - Last update timestamp

### RestorationJob
- `id` - Unique identifier
- `userId` - User reference
- `originalImageUrl` - Original image URL
- `restoredImageUrl` - Restored image URL (optional)
- `status` - Job status (PENDING, PROCESSING, COMPLETED, FAILED)
- `creditsUsed` - Credits consumed
- `falAiJobId` - fal.ai job reference
- `processingStartedAt` - Processing start time
- `processingCompletedAt` - Processing completion time
- `errorMessage` - Error details (if failed)

### CreditTransaction
- `id` - Unique identifier
- `userId` - User reference
- `amount` - Credit amount (positive for purchases, negative for usage)
- `type` - Transaction type (PURCHASE, SPEND, REFUND)
- `description` - Transaction description
- `revenueCatTransactionId` - RevenueCat transaction reference

## Security Features

- **Rate Limiting**: 100 requests per 15 minutes per IP
- **CORS**: Configured for specific origins
- **Helmet**: Security headers
- **Input Validation**: Joi schema validation
- **Error Handling**: Comprehensive error handling
- **Logging**: Request and error logging

## Deployment

### Environment Variables
Ensure all production environment variables are set:
- Database connection string
- JWT secret (use a strong, random key)
- Cloudflare R2 credentials
- fal.ai API key
- RevenueCat credentials

### Build and Deploy
```bash
npm run build
npm start
```

### Health Monitoring
Monitor the `/health` endpoint for service availability.

## Development

### Project Structure
```
src/
├── config/          # Configuration management
├── controllers/     # Route controllers
├── middleware/      # Express middleware
├── routes/          # API routes
├── services/        # Business logic services
├── types/           # TypeScript type definitions
└── utils/           # Utility functions
```

### Adding New Features
1. Define types in `src/types/`
2. Create service logic in `src/services/`
3. Add controllers in `src/controllers/`
4. Define routes in `src/routes/`
5. Add validation schemas in `src/middleware/validation.ts`

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Run linting and tests
6. Submit a pull request

## License

MIT License - see LICENSE file for details.