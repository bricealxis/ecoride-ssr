const router = require('express').Router();
const { pool } = require('../db/mysql');
const Moderation = require('../models/Moderation');
const { requireAuth } = require('../utils/auth');

function requireEmployee(req,res,next){
  if (!req.session.user || !['employe','admin'].includes(req.session.user.role)){
    return res.status(403).render('public/404');
  }
  next();
}

router.get('/avis', requireAuth, requireEmployee, async (req,res)=>{
  const pending = await Moderation.find({ status: 'pending' }).sort({ createdAt: -1 });
  res.render('employe/avis', { title:'Modération des avis', pending });
});

router.post('/avis/:id/approve', requireAuth, requireEmployee, async (req,res)=>{
  const doc = await Moderation.findById(req.params.id);
  if (!doc) return res.redirect('/employe/avis');
  await pool.query(
    `INSERT INTO avis (chauffeur_id,auteur_id,note,commentaire,approuve) VALUES (?,?,?,?,1)`,
    [doc.chauffeurId, doc.auteurId, doc.note, doc.commentaire]
  );
  doc.status = 'approved'; await doc.save();
  req.flash('success','Avis approuvé');
  res.redirect('/employe/avis');
});

router.post('/avis/:id/reject', requireAuth, requireEmployee, async (req,res)=>{
  await Moderation.findByIdAndUpdate(req.params.id, { status:'rejected' });
  req.flash('success','Avis rejeté');
  res.redirect('/employe/avis');
});

module.exports = router;
