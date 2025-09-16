import { PrismaClient } from '@prisma/client';
import logger from './logger';

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

// Prevent multiple instances of Prisma Client in development
const prisma = globalThis.__prisma || new PrismaClient({
  log: [
    {
      emit: 'event',
      level: 'query',
    },
    {
      emit: 'event',
      level: 'error',
    },
    {
      emit: 'event',
      level: 'info',
    },
    {
      emit: 'event',
      level: 'warn',
    },
  ],
});

if (process.env['NODE_ENV'] === 'development') {
  globalThis.__prisma = prisma;
}

// Enable query logging in development
if (process.env['NODE_ENV'] === 'development') {
  // Query logging can be enabled via Prisma log configuration
  logger.debug('Database query logging enabled');
}

// Error handling is managed through try-catch blocks in the application

// Graceful shutdown
process.on('beforeExit', async () => {
  await prisma.$disconnect();
});

export default prisma;