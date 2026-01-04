import { registerAs } from '@nestjs/config';

/**
 * Rate Limiting Configuration
 * Throttling settings for API protection
 */
export default registerAs('throttle', () => ({
  ttl: parseInt(process.env.THROTTLE_TTL || '60000', 10), // 1 minute
  limit: parseInt(process.env.THROTTLE_LIMIT || '100', 10), // 100 requests per minute
}));
