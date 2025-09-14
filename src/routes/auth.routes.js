const router = require('express').Router();
const bcrypt = require('bcrypt');
const { pool } = require('../db/mysql');

router.get('/register', (_req,res)=> res.render('auth/register', { title:'Créer un compte' }));
router.post('/register', async (req,res)=>{
  const { pseudo, email, password } = req.body;
  if (!pseudo || !email || !password) { req.flash('error','Champs manquants'); return res.redirect('/auth/register'); }
  const hash = await bcrypt.hash(password, 10);
  try {
    await pool.query(
      `INSERT INTO utilisateur (pseudo, email, motdepasse_hash, credits, role) VALUES (?,?,?,?,?)`,
      [pseudo, email, hash, 20, 'utilisateur']
    );
    req.flash('success','Compte créé. Vous pouvez vous connecter.');
    res.redirect('/auth/login');
  } catch (e) {
    req.flash('error','Email déjà utilisé');
    res.redirect('/auth/register');
  }
});

router.get('/login', (_req,res)=> res.render('auth/login', { title:'Connexion' }));
router.post('/login', async (req,res)=>{
  const { email, password } = req.body;
  const [[user]] = await pool.query(`SELECT * FROM utilisateur WHERE email=?`, [email]);
  if (!user) { req.flash('error','Identifiants invalides'); return res.redirect('/auth/login'); }
  const ok = await bcrypt.compare(password, user.motdepasse_hash);
  if (!ok) { req.flash('error','Identifiants invalides'); return res.redirect('/auth/login'); }
  req.session.user = { id:user.id, pseudo:user.pseudo, role:user.role, credits:user.credits };
  res.redirect('/user');
});

router.post('/logout', (req,res)=> { req.session.destroy(()=> res.redirect('/')); });

module.exports = router;
