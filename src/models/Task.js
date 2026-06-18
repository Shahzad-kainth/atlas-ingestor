import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  fileId: { type: String, required: true },
  filePath: { type: String, required: true },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending',
    index: true,
  },
  workerPid: Number,
  recordsInserted: Number,
  error: String,
  startedAt: Date,
  completedAt: Date,
  failedAt: Date,
  createdAt: { type: Date, default: Date.now, index: true },
});

taskSchema.index({ status: 1, startedAt: 1 });//for task recovery of stalled

taskSchema.statics.claimPending = async function() {
  const task = await this.findOneAndUpdate(
    { status: 'pending' },
    {
      $set: {
        status: 'processing',
        workerPid: process.pid,
        startedAt: new Date(),
      },
    },
    {
      sort: { createdAt: 1 },
      new: true,
    }
  );
  return task;
};

// Static method: recover stalled tasks
taskSchema.statics.recoverStalled = async function(timeoutMs) {
  const parsedTimeout = Number(timeoutMs) || 300000;
  const cutoff = new Date(Date.now() - parsedTimeout);
  const result = await this.updateMany(
    {
      status: 'processing',
      startedAt: { $lt: cutoff },
    },
    {
      $set: {
        status: 'pending',
        error: 'Recovered from stall (worker crashed)',
      },
    }
  );
  return result.modifiedCount;
};

const Task = mongoose.model('Task', taskSchema);
export default Task;