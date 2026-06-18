import { Worker } from 'worker_threads';
import path from 'path';
import { fileURLToPath } from 'url';
import Task from '../models/Task.js';
import { config } from '../config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Semaphore: track active threads for this worker
let activeThreads = 0;
const MAX_THREADS = config.maxConcurrentThreads;

// Path to the thread execution file
const THREAD_FILE_PATH = path.resolve(__dirname, '../processing-thread');

// Getter for active threads (used by status controller)
export function getActiveThreads() {
  return activeThreads;
}

// Getter for max threads (used by status controller)
export function getMaxThreads() {
  return MAX_THREADS;
}

// The background processor loop (identical to your original)
async function backgroundProcessor() {
  setInterval(async () => {
    if (activeThreads >= MAX_THREADS) return;

    try {
      // Claim a pending task atomically (static method)
      const task = await Task.claimPending();
      if (!task) return;

      activeThreads++;
      console.log(`[Worker ${process.pid}] 🔥 Claimed: ${task.fileId} (Active: ${activeThreads}/${MAX_THREADS})`);

      const worker = new Worker(THREAD_FILE_PATH, {
        workerData: {
          filePath: task.filePath,
          taskId: task._id.toString(),
          fileId: task.fileId,
        },
      });

      worker.on('message', async (msg) => {
        await Task.findByIdAndUpdate(task._id, {
          status: 'completed',
          recordsInserted: msg.count,
          completedAt: new Date(),
        });
        console.log(`[Worker ${process.pid}] ✅ Completed: ${task.fileId} (${msg.count} rows)`);
        activeThreads--;
      });

      worker.on('error', async (err) => {
        await Task.findByIdAndUpdate(task._id, {
          status: 'failed',
          error: err.message || 'Thread crashed',
          failedAt: new Date(),
        });
        console.error(`[Worker ${process.pid}] ❌ Thread failed: ${task.fileId}`, err.message);
        activeThreads--;
      });

      worker.on('exit', (code) => {
        if (code !== 0) {
          console.warn(`[Worker ${process.pid}] Thread exited with code ${code} for ${task.fileId}`);
          if (activeThreads > 0) activeThreads--;
        }
      });

    } catch (err) {
      console.error(`[Worker ${process.pid}] Background loop error:`, err.message);
    }
  }, 500);
}

// Start the processor
export function startProcessor() {
  backgroundProcessor();
}