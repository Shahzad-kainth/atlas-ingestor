import { config } from '../config.js';
import express from 'express';
import { connectDB } from '../db.js';
import Task from '../models/Task.js';
import { workerRouter } from './workerRouter.js';
import { startProcessor } from './processService.js';


// --- Express Setup ---
const app = express();
app.use(express.json());

// --- Connect to Mongoose ---
await connectDB();

// --- Recover stalled tasks on startup ---
const recovered = await Task.recoverStalled(config.stalledTimeoutMs);
if (recovered > 0) {
  console.log(`♻️ Recovered ${recovered} stalled tasks.`);
}


app.use('/api',workerRouter)
app.use(express.static('public'));
startProcessor();

app.listen(config.port, () => {
  console.log(`🟢 Worker ${process.pid} listening on port ${config.port}`);
});