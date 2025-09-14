#& EcoRide — Plateforme de covoiturage écoresponsable

EcoRide est une application web de covoiturage **écoresponsable**, développée en **Node.js (Express + EJS)** avec une base de données **MySQL** (relationnelle) et **MongoDB** (non relationnelle).

---

## Fonctionnalités principales

- **Authentification** : inscription, connexion, déconnexion (bcrypt + sessions)
- **Rôles utilisateurs** :
  - Utilisateur (passager / chauffeur)
  - Employé (modération des avis)
  - Admin (accès aux métriques)
- **Covoiturages** :
  - Proposer un trajet (chauffeur)
  - Réserver un trajet (passager, débit crédits)
  - Annuler une réservation (crédits recrédités)
  - Démarrer / Arriver un trajet (crédits chauffeur crédités)
-  **Avis** :
  - Passagers soumettent un avis (stocké dans MongoDB en attente)
  - Employé valide/rejette → avis inséré en MySQL s’il est approuvé
-  **Métriques (Admin)** :
  - Nombre de trajets créés
  - Nombre de réservations
  - Crédits dépensés

---

## Stack technique

- **Back-end** : Node.js + Express
- **Vues** : EJS (SSR)
- **Base relationnelle** : MySQL
- **Base non relationnelle** : MongoDB
- **Sessions** : express-session
- **Hashage MDP** : bcrypt
- **ORM/Drivers** : mysql2, mongoose

---

## Arborescence

```
ecoride-ssr/
│ README.md
│ package.json
│ schema.sql
│ .env.example
│
├─ src/
│  ├─ server.js
│  ├─ db/ (mysql.js, mongo.js)
│  ├─ models/ (Moderation.js, Metric.js, Log.js)
│  ├─ routes/ (public.routes.js, auth.routes.js, user.routes.js, employe.routes.js, admin.routes.js)
│  ├─ utils/ (auth.js, metrics.js)
│  ├─ views/
│  │   ├─ layouts/ (main-start.ejs, main-end.ejs)
│  │   ├─ partials/ (navbar.ejs, footer.ejs)
│  │   ├─ public/ (home.ejs, covoiturages.ejs, detail.ejs, 404.ejs)
│  │   ├─ auth/ (login.ejs, register.ejs)
│  │   ├─ user/ (dashboard.ejs, trajet-form.ejs, confirm-reservation.ejs)
│  │   ├─ employe/ (avis.ejs)
│  │   └─ admin/ (metrics.ejs)
│  └─ assets/css/style.css
```

---

## Installation

### 1. Cloner et installer
```bash
git clone https://github.com/toncompte/ecoride-ssr.git
cd ecoride-ssr
npm install
```

### 2. Configurer l’environnement
Copier `.env.example` vers `.env` et adapter :
```ini
PORT=3000
SESSION_SECRET=dev-secret-ecoride
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=ecoride
MONGO_URL=mongodb://127.0.0.1:27017/ecoride
```

### 3. Initialiser la base MySQL
```bash
mysql -u root -p < schema.sql
```

### 4. Lancer MongoDB
- Local : `mongod`
- Docker :  
  ```bash
  docker run -d --name mongo -p 27017:27017 mongo:6
  ```

### 5. Démarrer le serveur
```bash
npm run dev
# http://localhost:3000
```

---

## Comptes de test

- **Admin** : `admin@example.com` / `password`  
- **Employé** : `chloe@example.com` / `password`  
- **Utilisateurs** : `alice@example.com`, `bob@example.com` / `password`  

---

## Livrables

Voir le dossier [`livrables/`](./livrables) :  
- Charte graphique (simple & complète)  
- Manuel utilisateur (simple & complet)  
- Documentation technique (simple & complète)  

---

## Déploiement (pistes)

- **Front+Back** : Render, Fly.io ou Railway  
- **MySQL** : PlanetScale, AWS RDS  
- **MongoDB** : Atlas, Railway  
- Configurer les variables d’environnement : `DB_*`, `MONGO_URL`, `SESSION_SECRET`

---

## Licence

Projet réalisé dans le cadre d’un **ECF Développeur Web & Web Mobile**.  
Libre d’utilisation pour l’évaluation pédagogique.
