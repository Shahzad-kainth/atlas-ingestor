import Task from '../models/Task.js';
import { getActiveThreads, getMaxThreads } from './processService.js';
export async function uploadFile(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const task = new Task({
      fileId: req.file.originalname,
      filePath: req.file.path,
    });
    await task.save();

    console.log(`[Worker ${process.pid}] 📤 Queued: ${req.file.originalname}`);
    res.json({ message: 'File uploaded and queued successfully', fileId: req.file.originalname });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message });
  }
}
export async function ingest(req, res) {
  const { fileId, filePath } = req.body;
  
  if (!fileId || !filePath) {
    return res.status(400).json({ error: 'fileId and filePath required' });
  }
  
  const task = new Task({ fileId, filePath });
  await task.save();
  
  res.json({ message: 'File queued successfully', fileId });
}


export async function status(req, res) {
  const [pending, processing, completed, failed] = await Promise.all([
    Task.countDocuments({ status: 'pending' }),
    Task.countDocuments({ status: 'processing' }),
    Task.countDocuments({ status: 'completed' }),
    Task.countDocuments({ status: 'failed' }),
  ]);

  res.json({
    workerPid: process.pid,
    activeThreads: getActiveThreads(),
    maxThreads: getMaxThreads(),
    memoryUsage: process.memoryUsage(),
    taskStats: { pending, processing, completed, failed },
  });
}