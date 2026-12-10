import mongoose from 'mongoose';
import { env } from './env';

let memoryServer: { stop: () => Promise<boolean> } | null = null;

export async function connectDb(): Promise<void> {
  let uri = env.mongoUri;
  if (!uri) {
    // Local-demo fallback: real MongoDB running in memory, seeded on boot.
    // Production must set MONGODB_URI (MongoDB Atlas) so data persists.
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const server = await MongoMemoryServer.create();
    memoryServer = server;
    uri = server.getUri('doctor-tracker');
    console.log('[db] No MONGODB_URI set — using in-memory MongoDB with demo seed data.');
  }
  await mongoose.connect(uri);
  console.log('[db] MongoDB connected');
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}
