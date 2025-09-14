const mongoose = require('../db/mongo');
const { Schema } = mongoose;

const ModerationSchema = new Schema({
  chauffeurId: Number,
  auteurId: Number,
  covoiturageId: Number,
  note: Number,
  commentaire: String,
  status: { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
}, { collection: 'moderation_queue' });

module.exports = mongoose.models.Moderation || mongoose.model('Moderation', ModerationSchema);
