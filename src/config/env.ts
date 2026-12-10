import dotenv from 'dotenv';
dotenv.config();
export const env = {
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'doctor-tracker-demo-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  adminName: process.env.ADMIN_NAME || 'Admin',
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@doctortracker.local').toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@123',
  seedDemo: process.env.SEED_DEMO_DATA !== 'false',
};
