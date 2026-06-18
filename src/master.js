import cluster from 'cluster';
import os from 'os';
import { setupGracefulShutdown } from './shutdown.js';
import { config } from './config.js';
if (cluster.isPrimary) {
  const numCPUs = os.cpus().length;
  console.log(`🔷 Master ${process.pid} is running. Spinning up ${numCPUs} workers...`);
  
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }

  // 🔥 Self-Healing: Respawning dead workers
  cluster.on('exit', (worker, code, signal) => {
    console.error(`💀 Worker ${worker.process.pid} died (Code: ${code}). Respawning...`);
    cluster.fork();
  });

  // Graceful shutdown
  setupGracefulShutdown(cluster);

  console.log(`⚡ Atlas Ingestor running on port ${config.port}`);
  console.log(`📊 Dashboard: http://localhost:${config.port}`);
} else {
  // Worker process - import and run
  await import('./worker/index.js');
}
