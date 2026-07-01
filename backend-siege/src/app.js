import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import alertsRoutes from './routes/alertsRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import lotsRoutes from './routes/lotsRoutes.js';
import measuresRoutes from './routes/measuresRoutes.js';
import servicesRoutes from './routes/servicesRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { notFound } from './middlewares/notFound.js';
import { swaggerDocument } from './swagger/swagger.js';

const app = express();

app.disable('x-powered-by');
app.disable('etag');
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: env.frontendUrl, optionsSuccessStatus: 200 }));
app.use(express.json({ limit: '100kb' }));
if (env.nodeEnv !== 'test') app.use(morgan('combined'));

app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

app.get('/', (_req, res) => {
  res.json({
    service: 'FutureKawa Backend Siège',
    status: 'online',
    documentation: '/api-docs',
    health: '/api/health',
    endpoints: {
      dashboard: '/api/dashboard',
      lots: '/api/lots',
      alerts: '/api/alerts',
      services: '/api/services/status',
      thresholds: '/api/settings/thresholds',
      email: '/api/settings/email'
    }
  });
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use('/api/health', healthRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/lots', lotsRoutes);
app.use('/api/measures', measuresRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/settings', settingsRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
