const mongoose = require('../db/mongo');
const { Schema } = mongoose;

const MetricSchema = new Schema({
  day: { type: String, index: true },
  covoituragesCreated: { type: Number, default: 0 },
  reservations: { type: Number, default: 0 },
  creditsSpent: { type: Number, default: 0 }
}, { collection: 'metrics' });

module.exports = mongoose.models.Metric || mongoose.model('Metric', MetricSchema);
