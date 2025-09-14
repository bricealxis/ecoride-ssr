const router = require('express').Router();
const { requireAuth } = require('../utils/auth');
const Metric = require('../models/Metric');

function requireAdmin(req,res,next){
  if (!req.session.user || req.session.user.role!=='admin') return res.status(403).render('public/404');
  next();
}

router.get('/metrics', requireAuth, requireAdmin, async (req,res)=>{
  const data = await Metric.find().sort({day:1}).lean();
  res.render('admin/metrics',{title:'Métriques',data});
});

module.exports = router;
