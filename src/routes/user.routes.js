const router = require('express').Router();
const { pool } = require('../db/mysql');
const { requireAuth } = require('../utils/auth');
const { incMetric } = require('../utils/metrics'); // OK si Mongo actif

// Tableau de bord
router.get('/', requireAuth, async (req, res) => {
  const uid = req.session.user.id;

  const [[me]] = await pool.query(
    `SELECT id, pseudo, credits, role FROM utilisateur WHERE id=?`,
    [uid]
  );

  const [mesTrajets] = await pool.query(
    `SELECT * FROM covoiturage WHERE chauffeur_id=? ORDER BY created_at DESC LIMIT 50`,
    [uid]
  );

  const [mesResa] = await pool.query(
    `SELECT p.*, c.depart_ville, c.arrivee_ville, c.depart_datetime
     FROM participe p
     JOIN covoiturage c ON c.id = p.covoiturage_id
     WHERE p.passager_id=?
     ORDER BY p.created_at DESC LIMIT 50`,
    [uid]
  );

  res.render('user/dashboard', { title: 'Mon espace', me, mesTrajets, mesResa });
});

// Formulaire nouveau trajet
router.get('/trajets/new', requireAuth, (req, res) => {
  res.render('user/trajet-form', { title: 'Proposer un trajet' });
});

// Création d’un trajet (chauffeur)
router.post('/trajets/new', requireAuth, async (req, res) => {
  const { departVille, arriveeVille, departDate, departHeure, prix, places } = req.body;

  const errors = [];
  if (!departVille || departVille.trim().length < 2) errors.push('Ville de départ invalide');
  if (!arriveeVille || arriveeVille.trim().length < 2) errors.push('Ville d’arrivée invalide');
  if (departVille?.trim().toLowerCase() === arriveeVille?.trim().toLowerCase()) errors.push('Villes identiques');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(departDate || '')) errors.push('Date invalide');
  if (!/^\d{2}:\d{2}$/.test(departHeure || '')) errors.push('Heure invalide');

  const dt = new Date(`${departDate}T${departHeure}:00`);
  if (!(dt.getTime() > Date.now())) errors.push('Date/heure passée');

  const prixN = +prix;
  const placesN = +places;
  if (!(prixN > 0)) errors.push('Prix invalide');
  if (!(Number.isInteger(placesN) && placesN >= 1 && placesN <= 8)) errors.push('Nombre de places invalide');

  if (errors.length) {
    req.flash('error', errors.join(' • '));
    return res.redirect('/user/trajets/new');
  }

  const chauffeurId = req.session.user.id;
  const departDT = `${departDate} ${departHeure}:00`;

  await pool.query(
    `INSERT INTO covoiturage
     (chauffeur_id, depart_ville, arrivee_ville, depart_datetime, prix, places_total, places_restantes)
     VALUES (?,?,?,?,?,?,?)`,
    [chauffeurId, departVille.trim(), arriveeVille.trim(), departDT, prixN, placesN, placesN]
  );

  // métrique journalière (Mongo optionnel)
  await incMetric('covoituragesCreated', 1).catch(() => {});

  req.flash('success', 'Trajet créé');
  res.redirect('/user');
});

// Page de confirmation de réservation (passager)
router.get('/covoiturages/:id/reserver', requireAuth, async (req, res) => {
  const id = +req.params.id;
  const [[t]] = await pool.query(
    `SELECT id, prix, places_restantes AS placesRestantes, depart_ville, arrivee_ville, depart_datetime
     FROM covoiturage WHERE id=?`,
    [id]
  );
  if (!t) {
    req.flash('error', 'Trajet introuvable');
    return res.redirect('/covoiturages');
  }
  res.render('user/confirm-reservation', { title: 'Confirmer la réservation', trajet: t });
});

// Confirmer la réservation (transaction)
router.post('/covoiturages/:id/reserver', requireAuth, async (req, res) => {
  const covoiturageId = +req.params.id;
  const uid = req.session.user.id;
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [[c]] = await conn.query(
      `SELECT id, prix, places_restantes AS placesRestantes
       FROM covoiturage WHERE id=? FOR UPDATE`,
      [covoiturageId]
    );
    if (!c) throw new Error('Trajet introuvable');
    if (c.placesRestantes <= 0) throw new Error('Plus de place');

    const [[me]] = await conn.query(`SELECT credits FROM utilisateur WHERE id=? FOR UPDATE`, [uid]);
    if (!me || me.credits < c.prix) throw new Error('Crédits insuffisants');

    const [[exists]] = await conn.query(
      `SELECT id FROM participe WHERE covoiturage_id=? AND passager_id=?`,
      [covoiturageId, uid]
    );
    if (exists) throw new Error('Déjà réservé');

    await conn.query(`UPDATE utilisateur SET credits = credits - ? WHERE id=?`, [c.prix, uid]);
    await conn.query(`UPDATE covoiturage SET places_restantes = places_restantes - 1 WHERE id=?`, [covoiturageId]);
    await conn.query(
      `INSERT INTO participe (covoiturage_id, passager_id, statut) VALUES (?,?, 'reserve')`,
      [covoiturageId, uid]
    );

    await conn.commit();

    // métriques (Mongo optionnel)
    await incMetric('reservations', 1).catch(() => {});
    await incMetric('creditsSpent', c.prix).catch(() => {});

    req.flash('success', 'Réservation confirmée — crédits débités');
  } catch (e) {
    await conn.rollback();
    req.flash('error', e.message || 'Réservation impossible');
  } finally {
    conn.release();
  }

  res.redirect('/user');
});

// Annuler une réservation (passager)
router.post('/reservations/:id/annuler', requireAuth, async (req, res) => {
  const resaId = +req.params.id;
  const uid = req.session.user.id;
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [[p]] = await conn.query(
      `SELECT p.id, p.statut, p.covoiturage_id, c.prix
       FROM participe p
       JOIN covoiturage c ON c.id = p.covoiturage_id
       WHERE p.id=? AND p.passager_id=? FOR UPDATE`,
      [resaId, uid]
    );
    if (!p) throw new Error('Réservation introuvable');
    if (p.statut !== 'reserve') throw new Error('Réservation non annulable');

    await conn.query(`UPDATE participe SET statut='annule' WHERE id=?`, [resaId]);
    await conn.query(`UPDATE covoiturage SET places_restantes = places_restantes + 1 WHERE id=?`, [p.covoiturage_id]);
    await conn.query(`UPDATE utilisateur SET credits = credits + ? WHERE id=?`, [p.prix, uid]);

    await conn.commit();
    req.flash('success', 'Réservation annulée, crédits recrédités');
  } catch (e) {
    await conn.rollback();
    req.flash('error', e.message || 'Annulation impossible');
  } finally {
    conn.release();
  }

  res.redirect('/user');
});

// Démarrer un covoiturage (chauffeur)
router.post('/covoiturages/:id/demarrer', requireAuth, async (req, res) => {
  const id = +req.params.id;
  const uid = req.session.user.id;

  const [r] = await pool.query(
    `UPDATE covoiturage
     SET etat='en_cours'
     WHERE id=? AND chauffeur_id=? AND etat='planifie'`,
    [id, uid]
  );

  if (r.affectedRows) req.flash('success', 'Trajet démarré');
  else req.flash('error', 'Action impossible');

  res.redirect('/user');
});

// Terminer un covoiturage (chauffeur) — crédite le chauffeur
router.post('/covoiturages/:id/arriver', requireAuth, async (req, res) => {
  const id = +req.params.id;
  const uid = req.session.user.id;
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [[c]] = await conn.query(
      `SELECT id, prix
       FROM covoiturage
       WHERE id=? AND chauffeur_id=? AND etat IN ('planifie','en_cours') FOR UPDATE`,
      [id, uid]
    );
    if (!c) throw new Error('Trajet introuvable');

    const [[agg]] = await conn.query(
      `SELECT COUNT(*) AS nb
       FROM participe
       WHERE covoiturage_id=? AND statut='reserve' FOR UPDATE`,
      [id]
    );
    const nb = agg.nb || 0;

    if (nb > 0) {
      await conn.query(`UPDATE utilisateur SET credits = credits + ? WHERE id=?`, [nb * c.prix, uid]);
      await conn.query(
        `UPDATE participe SET statut='termine' WHERE covoiturage_id=? AND statut='reserve'`,
        [id]
      );
    }

    await conn.query(`UPDATE covoiturage SET etat='termine' WHERE id=?`, [id]);

    await conn.commit();
    req.flash('success', `Trajet terminé — gains crédités (${nb * c.prix} crédits)`);
  } catch (e) {
    await conn.rollback();
    req.flash('error', e.message || 'Impossible de terminer');
  } finally {
    conn.release();
  }

  res.redirect('/user');
});

module.exports = router;
