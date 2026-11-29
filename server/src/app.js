import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

// serveClient = true  -> local / Railway style server that also serves the built React app
// serveClient = false -> Netlify Function (Netlify serves the React app itself)
export function createApp({ serveClient = false } = {}) {
  const app = express();

  app.set('trust proxy', 1); // hosting platforms sit behind a proxy
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'blob:', 'https://*.supabase.co'],
          connectSrc: ["'self'", 'https://*.supabase.co'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          upgradeInsecureRequests: env.nodeEnv === 'production' ? [] : null,
        },
      },
    })
  );
  app.use(cors({ origin: env.clientUrl, credentials: true }));
  app.use(express.json({ limit: '100kb' }));

  // On Netlify the path can arrive as /api/... or /.netlify/functions/api/...
  const apiPrefixes = ['/api', '/.netlify/functions/api'];
  app.use(apiPrefixes, rateLimit({ windowMs: 15 * 60 * 1000, limit: 300 }));
  app.use(apiPrefixes, routes);

  if (serveClient) {
    app.use('/api', notFound);
    const here = path.dirname(fileURLToPath(import.meta.url));
    const clientDist = path.resolve(here, '../../client/dist');
    if (fs.existsSync(clientDist)) {
      app.use(express.static(clientDist));
      app.get('*', (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
    }
  } else {
    app.use(routes); // tolerate a function path with the prefix already removed
    app.use(notFound);
  }

  app.use(errorHandler);
  return app;
}
