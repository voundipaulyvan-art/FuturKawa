import app from './app.js';
import { env } from './config/env.js';
import { closeDatabasePool } from './config/database.js';

const server = app.listen(env.port, () => {
  console.log(`Backend siège FutureKawa démarré sur http://localhost:${env.port}`);
  console.log(`Swagger disponible sur http://localhost:${env.port}/api-docs`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `Le port ${env.port} est déjà utilisé. Modifiez PORT dans backend-siege/.env ou arrêtez le processus concerné.`
    );
    process.exit(1);
  }

  console.error('Impossible de démarrer le backend siège :', error.message);
  process.exit(1);
});

const shutdown = (signal) => {
  console.log(`${signal} reçu, arrêt du serveur...`);
  server.close(async () => {
    await closeDatabasePool();
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
