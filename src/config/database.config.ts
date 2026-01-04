import { registerAs } from '@nestjs/config';

/**
 * Database Configuration
 * PostgreSQL connection settings
 */
export default registerAs('database', () => ({
  url: process.env.DATABASE_URL,
}));
