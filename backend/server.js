import express from 'express';
import cors from 'cors';
import { pathToFileURL } from 'node:url';
import { createCampusRepository } from './services/campusRepository.js';
import { createCampusRouter } from './routes/campusRoutes.js';

/**
 * Builds and configures the Express application without binding to a port.
 * Separating app creation from `app.listen` enables clean automated API tests.
 */
export function createApp(dataFilePath) {
  const app = express();
  const repository = createCampusRepository(dataFilePath);

  app.use(cors());
  app.use(express.json());

  app.get('/', (_req, res) => {
    res.json({
      message: 'Campus Navigation System API is running.',
      endpoints: [
        'GET /api/health',
        'GET /api/campus',
        'GET /api/buildings?q=library',
        'GET /api/buildings/:id',
        'GET /api/nearest?lat=17.0906&lng=82.0682',
        'GET /api/route?from=main-gate&to=central-library'
      ]
    });
  });

  app.use('/api', createCampusRouter(repository));

  // Fallback for unknown API routes.
  app.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return app;
}

// Start the HTTP server only when executed directly (`node server.js`).
const isMainModule =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  const PORT = process.env.PORT || 5000;
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Campus Navigation API listening on http://localhost:${PORT}`);
  });
}
