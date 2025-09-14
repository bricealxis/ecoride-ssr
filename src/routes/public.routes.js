const Moderation = require('../models/Moderation');
const router = require('express').Router();
const { pool } = require('../db/mysql');

router.get('/', (req, res) => res.render('public/home', { title: 'Accueil' }));

router.get('/covoiturages', async (req, res) => {
  const { from, to, date, priceMax, noteMin } = req.query;
  const params = [];
  let where = 'WHERE c.places_restantes > 0';
  if (from) { where += ' AND c.depart_ville LIKE ?'; params.push(`%${from}%`); }
  if (to)   { where += ' AND c.arrivee_ville LIKE ?'; params.push(`%${to}%`); }
  if (date) { where += ' AND DATE(c.depart_datetime) = ?'; params.push(date); }
  if (priceMax) { where += ' AND c.prix <= ?'; params.push(+priceMax); }

  let sql = `
    SELECT c.id, c.depart_ville AS departVille, c.arrivee_ville AS arriveeVille,
           c.depart_datetime AS departDateTime, c.prix,
           c.places_total AS placesTotal, c.places_restantes AS placesRestantes,
           v.energie, ROUND(AVG(a.note),1) AS noteMoy
    FROM covoiturage c
    LEFT JOIN avis a ON a.chauffeur_id = c.chauffeur_id AND a.approuve = 1
    LEFT JOIN voiture v ON v.id = c.voiture_id
    ${where}
    GROUP BY c.id
  `;
  const havingParams = [];
  if (noteMin) {
    sql = `SELECT * FROM (${sql}) t WHERE (t.noteMoy IS NULL OR t.noteMoy >= ?)`;
    havingParams.push(+noteMin);
  }
  sql += ' ORDER BY depart_datetime ASC LIMIT 100';

  const [rows] = await pool.query(sql, params.concat(havingParams));

  let suggestion = null;
  if (!rows.length && (from || to || date)) {
    const [[sugg]] = await pool.query(
      `SELECT DATE(MIN(depart_datetime)) AS nextDate FROM covoiturage WHERE places_restantes > 0`
    );
    suggestion = sugg?.nextDate || null;
  }
  res.render('public/covoiturages', { title: 'Covoiturages', trajets: rows, suggestion, query:req.query });
});

router.get('/covoiturages/:id', async (req,res)=>{
  const id = +req.params.id;
  const [[trajet]] = await pool.query(
    `SELECT c.*, v.marque, v.modele, v.energie
     FROM covoiturage c LEFT JOIN voiture v ON v.id=c.voiture_id WHERE c.id=?`, [id]
  );
  if (!trajet) return res.status(404).render('public/404');
  const [avis] = await pool.query(
    `SELECT a.note, a.commentaire, u.pseudo
     FROM avis a JOIN utilisateur u ON u.id=a.auteur_id
     WHERE a.chauffeur_id=? AND a.approuve=1
     ORDER BY a.created_at DESC LIMIT 50`, [trajet.chauffeur_id]
  );
  res.render('public/detail', { title:'Détail', trajet, avis });
});

module.exports = router;

router.post('/covoiturages/:id/avis', async (req, res) => {
  if (!req.session.user) { req.flash('error','Connectez-vous pour poster un avis'); return res.redirect('/auth/login'); }
  try {
    if (!process.env.MONGO_URL) { req.flash('error','Modération indisponible'); return res.redirect('/covoiturages/'+req.params.id); }

    const covoiturageId = Number(req.params.id);
    const auteurId = req.session.user.id;
    const chauffeurId = Number(req.body.chauffeurId);
    const note = Number(req.body.note);
    const commentaire = String(req.body.commentaire || '');

    if (!note || note < 1 || note > 5) {
      req.flash('error', 'Note invalide');
      return res.redirect('/covoiturages/' + covoiturageId);
    }

    await Moderation.create({ chauffeurId, auteurId, covoiturageId, note, commentaire });
    req.flash('success', 'Avis envoyé pour modération.');
  } catch (e) {
    req.flash('error', 'Impossible d\'envoyer l\'avis');
  }
  res.redirect('/covoiturages/' + req.params.id);
});

