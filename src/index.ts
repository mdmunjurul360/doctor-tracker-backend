import app from './app';
import { connectDb } from './config/db';
import { env } from './config/env';
import { seedIfEmpty } from './seed/seed';

async function start() {
  await connectDb();
  await seedIfEmpty();
  app.listen(env.port, () => console.log(`[server] Doctor Tracker API on http://localhost:${env.port}`));
}
start().catch(err => { console.error('Failed to start:', err); process.exit(1); });
