import http from 'http';
import express, { Request, Response } from 'express';
import { PORT } from './config';
import cors from 'cors';
import { initByokWebSocketServer } from './websocket/byokWebSocketServer';
import dotenv from 'dotenv';
import session from 'express-session';
import pgSession from 'connect-pg-simple';
import passport from 'passport';
import pg from 'pg';
import swaggerUI from 'swagger-ui-express';
import swaggerJsDoc from 'swagger-jsdoc';
import morgan from 'morgan';
import axios from 'axios';

import './auth/passport';

import queryRoutes from './routes/queryRoutes';
import oauthRoutes from './routes/oauthRoutes';
import passkeyRoutes from './routes/passkeyRoutes';
import qgraphRoutes from './routes/qgraphRoutes';
import filesRoutes from './routes/filesRoutes';
import llmRoutes from './routes/llmRoutes';
import adminRoutes from './routes/adminRoutes';
import featureRoutes from './routes/featureRoutes';
import roleRoutes from './routes/roleRoutes';
import releaseRoutes from './routes/releaseRoutes';
import citationRoutes from './routes/citationRoutes';
import llmModelRoutes from './routes/llmModelRoutes';

import graphMetadataRoutes from './routes/graphMetadataRoutes';
import { deleteExpiredShares } from './cron/deleteExpiredShares';

dotenv.config();
axios.defaults.maxContentLength = Infinity;
axios.defaults.maxBodyLength = Infinity;

const app = express();
const postgresSession = pgSession(session);
const pgPool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'ROBOKOP API',
      version: '1.0.0',
      description: 'API documentation for ROBOKOP',
    },
    servers: [
      {
        url: `https://localhost:${PORT}`,
        description: 'Local server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: ['./src/routes/*.ts'],
};

const specs = swaggerJsDoc(options);

deleteExpiredShares.start();

app.use(express.json());
app.use(
  session({
    store: new postgresSession({
      pool: pgPool,
      tableName: 'sessions',
      createTableIfMissing: true,
    }),
    secret: process.env.SESSION_SECRET || 'secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 24 * 60 * 60 * 1000,
      sameSite: 'lax',
      secure: false,
      httpOnly: true,
    },
  }),
);

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }

    try {
      const url = new URL(origin);

      if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
        return callback(null, true);
      }

      const frontendUrl = process.env.FRONTEND_URL;

      if (!frontendUrl) return callback(new Error('Frontend URL not specified'));

      const frontendHostname = new URL(frontendUrl).hostname;

      const frontendParts = frontendHostname.split('.');
      const baseDomain = frontendParts.slice(-2).join('.'); // Gets "renci.org"

      if (url.hostname.endsWith(baseDomain)) {
        return callback(null, true);
      }

      callback(new Error('Not allowed by CORS'));
    } catch {
      callback(new Error('Invalid origin'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-BYOK-Session'],
  credentials: true,
};
app.use(cors(corsOptions));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.use(express.static('public'));

app.use(passport.initialize());
app.use(passport.session());

app.use('/api-docs', swaggerUI.serve, swaggerUI.setup(specs));
app.use('/api', qgraphRoutes);
app.use('/api/queries', queryRoutes);
app.use('/api/auth', oauthRoutes);
app.use('/api/passkeys', passkeyRoutes);
app.use('/api/files', filesRoutes);
app.use('/api/llm', llmRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/features', featureRoutes);
app.use('/api/llm-models', llmModelRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/releases', releaseRoutes);
app.use('/api/graph-metadata', graphMetadataRoutes);
app.use('/api/citations', citationRoutes);

app.get('/api/health', (req: Request, res: Response) => {
  const healthCheck = {
    uptime: process.uptime(),
    message: 'OK',
    version: 'v2.1.0',
    timestamp: Date.now(),
  };

  try {
    res.status(200).send(healthCheck);
  } catch (error) {
    healthCheck.message = error instanceof Error ? error.message : 'Unknown error';
    res.status(503).send(healthCheck);
  }
});

const server = http.createServer(app);
initByokWebSocketServer(server);

server.listen(PORT, () => {
  console.log(`Server running here: http://localhost:${PORT}`);
});
