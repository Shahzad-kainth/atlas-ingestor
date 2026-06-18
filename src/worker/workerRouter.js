import {uploadFile,ingest,status} from './workerController.js';
import { upload } from './multerConfig.js';
import express from 'express';
const uploadMiddleware = upload.single('file');
export const workerRouter=express.Router();
workerRouter.post('/upload', uploadMiddleware, uploadFile);
workerRouter.post('/ingest', ingest);
workerRouter.get('/status', status);