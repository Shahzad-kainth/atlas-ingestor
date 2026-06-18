import mongoose from 'mongoose';

const rawDataSchema = new mongoose.Schema({
  // Flexible schema: store whatever CSV columns come in
  // You can define strict fields if needed
  // We'll keep it dynamic with `strict: false`
  geoHash: String,
  processedAt: { type: Date, default: Date.now },
  // additional fields will be added dynamically
}, { strict: false });

rawDataSchema.index({ geoHash: 1 });

const RawData = mongoose.model('RawData', rawDataSchema);
export default RawData;