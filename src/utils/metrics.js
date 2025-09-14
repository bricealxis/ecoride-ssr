const Metric = require('../models/Metric');

function todayKey(){ return new Date().toISOString().slice(0,10); }
async function incMetric(field, by=1){
  if (!process.env.MONGO_URL) return;
  const day = todayKey();
  await Metric.updateOne({ day }, { $inc: { [field]: by } }, { upsert: true });
}
module.exports = { incMetric };
