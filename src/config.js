import dotenv from 'dotenv'
dotenv.config();
export const config={
    mongodbUri:process.env.MONGODB_URI,
    port:parseInt(process.env.PORT),
    maxConcurrentThreads:parseInt(process.env.MAX_CONCURRENT_THREADS) || 2,
    stalledTimeoutMs: parseInt(process.env.STALLED_TIMEOUT_MS) || 60000
}