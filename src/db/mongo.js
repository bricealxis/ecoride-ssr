const mongoose = require('mongoose');
require('dotenv').config();

async function connectMongo() {
  const url = process.env.MONGO_URL;
  if (!url) {
    console.warn('[Mongo] MONGO_URL non défini (désactivé)');
    return;
  }
  try {
    await mongoose.connect(url, { autoIndex: true });
    console.log('[Mongo] Connecté ->', url);
  } catch (err) {
    console.error('[Mongo] Erreur Mongo:', err.message);
  }
}
connectMongo();
module.exports = mongoose;
