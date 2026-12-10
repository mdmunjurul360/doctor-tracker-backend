import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import routes from './routes';
import { errorHandler } from './utils/http';

const app = express();
app.use(cors({ origin: env.clientUrl.split(',').map(s => s.trim()), credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.get('/', (_req, res) => res.json({ success: true, message: 'Doctor Tracker API', docs: '/api/health' }));
app.use('/api', routes);
app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use(errorHandler);
export default app;
