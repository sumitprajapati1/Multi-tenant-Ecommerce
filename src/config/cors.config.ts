import { registerAs } from '@nestjs/config';

/**
 * CORS Configuration
 * Cross-Origin Resource Sharing settings
 */
export default registerAs('cors', () => {
  const originsString = process.env.CORS_ORIGINS || '*';
  
  // Parse comma-separated origins or use '*'
  const origins = originsString === '*' 
    ? '*' 
    : originsString.split(',').map(origin => origin.trim());

  return {
    origins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID', 'X-Tenant-ID'],
  };
});
