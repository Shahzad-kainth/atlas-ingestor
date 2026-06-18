export function setupGracefulShutdown(cluster) {
  let isShuttingDown = false;

  const shutdown = () => {
    if (isShuttingDown) return;
    isShuttingDown = true;

    console.log(`[Master ${process.pid}] 🔴 Received termination signal. Draining workers...`);

    // 1. Tell all workers to finish their current task and stop fetching new ones
    for (const id in cluster.workers) {
      cluster.workers[id].send({ type: 'shutdown' });
    }

    // 2. Disconnect the cluster infrastructure
    cluster.disconnect();

    const timeout = setTimeout(() => {
      console.log('⏰ Force shutdown after timeout.');
      process.exit(1); // Exit with error code if forced to close abruptly
    }, 30000);

    let activeWorkers = Object.keys(cluster.workers).length;
    if (activeWorkers === 0) {
      clearTimeout(timeout);
      process.exit(0);
    }

    cluster.on('disconnect', () => {
      activeWorkers--;
      if (activeWorkers === 0) {
        clearTimeout(timeout);
        console.log('✅ All workers finished cleanly. Exiting master.');
        process.exit(0);
      }
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}