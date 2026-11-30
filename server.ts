import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyDocumentRoute } from './src/server/routePolicy.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProduction = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT) || 3000;
const distDir = path.resolve(__dirname, 'dist');
const rootIndexPath = path.resolve(__dirname, 'index.html');
const distIndexPath = path.resolve(distDir, 'index.html');

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'custom',
    });

    // Serve Vite modules, source assets, and CSS with HTTP 200
    app.use(vite.middlewares);

    // Handle homepage (HTTP 200) and all missing/nested routes (REAL HTTP 404)
    app.use(async (req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.status(404).type('text/plain').send('404 Not Found');
        return;
      }

      const decision = classifyDocumentRoute(req.path);
      if (decision.kind === 'missing-asset') {
        res.status(404).type('text/plain').send('404 Not Found');
        return;
      }

      try {
        const rawHtml = await fs.readFile(rootIndexPath, 'utf-8');
        const html = await vite.transformIndexHtml('/', rawHtml);
        res.status(decision.status).set('Content-Type', 'text/html; charset=utf-8');
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        res.end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    // Serve built static assets (/assets/*, /src/assets/*) with HTTP 200;
    // index: false ensures "/" and missing paths go through our explicit status handler.
    app.use(
      express.static(distDir, {
        index: false,
        fallthrough: true,
      })
    );

    // Handle homepage (HTTP 200) and all single-segment/nested missing routes (REAL HTTP 404)
    app.use(async (req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.status(404).type('text/plain').send('404 Not Found');
        return;
      }

      const decision = classifyDocumentRoute(req.path);
      if (decision.kind === 'missing-asset') {
        res.status(404).type('text/plain').send('404 Not Found');
        return;
      }

      try {
        const html = await fs.readFile(distIndexPath, 'utf-8');
        res.status(decision.status).set('Content-Type', 'text/html; charset=utf-8');
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        res.end(html);
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(
      `THE EXIT DOESN'T EXIST server listening on http://0.0.0.0:${port} (${
        isProduction ? 'production' : 'development'
      })`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
