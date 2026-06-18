import { parentPort, workerData } from 'worker_threads';
import { createReadStream } from 'fs';
import { pipeline } from 'stream/promises';
import csv from 'csv-parser';
import { connectDB } from './db.js';
import RawData from './models/RawData.js';

// CPU-intensive functions (unchanged)
function heavyRegexValidation(row) {
  let hits = 0;
  for (const key in row) {
    if (typeof row[key] === 'string') {
      if (row[key].match(/[a-zA-Z0-9]{5,}/g)) hits++;
      if (row[key].match(/\b\d{4,6}\b/g)) hits++;
    }
  }
  return hits > 0;
}

function generateGeoHash(lat, lng) {
  let hash = '';
  for (let i = 0; i < 10; i++) {
    const val = Math.sin(lat * i) * 10000 + Math.cos(lng * i) * 10000;
    hash += Math.floor(Math.abs(val) % 36).toString(36);
  }
  return hash;
}

async function processFile(filePath) {
  let count = 0;
  const batch = [];

  // Each thread connects separately (Mongoose will reuse connection if called multiple times,
  // but here we call connectDB which uses the same URI; it will reuse the connection if already open)
  await connectDB();

  console.log(`[Thread] 🧠 Processing: ${filePath}`);

  await pipeline(
    createReadStream(filePath, { highWaterMark: 64 * 1024 }),
    csv({ mapHeaders: ({ header }) => header.trim() }),
    async function* (source) {
      for await (const row of source) {
        const isValid = heavyRegexValidation(row);

        if (isValid) {
          const lat = parseFloat(row.lat) || 40.7128;
          const lng = parseFloat(row.lng) || -74.0060;
          row.geoHash = generateGeoHash(lat, lng);
          row.processedAt = new Date();
          batch.push(row);
          count++;
        }

        if (batch.length >= 5000) {
          // Using Mongoose's insertMany
          await RawData.insertMany(batch, { ordered: false });
          batch.length = 0;
        }
      }

      if (batch.length > 0) {
        await RawData.insertMany(batch, { ordered: false });
      }
    }
  );

  console.log(`[Thread] ✅ Finished. Total: ${count} rows.`);
  return count;
}

processFile(workerData.filePath)
  .then((count) => parentPort.postMessage({ count, taskId: workerData.taskId }))
  .catch((err) => {
    console.error(`[Thread] 💀 CRASH:`, err.message);
    throw err;
  });