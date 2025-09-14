CREATE DATABASE IF NOT EXISTS ecoride CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ecoride;

CREATE TABLE IF NOT EXISTS utilisateur (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pseudo VARCHAR(60) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  motdepasse_hash VARCHAR(255) NOT NULL,
  credits INT NOT NULL DEFAULT 20,
  role ENUM('utilisateur','chauffeur','passager','employe','admin') DEFAULT 'utilisateur',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS voiture (
  id INT AUTO_INCREMENT PRIMARY KEY,
  utilisateur_id INT NOT NULL,
  marque VARCHAR(60) NOT NULL,
  modele VARCHAR(60) NOT NULL,
  energie ENUM('essence','diesel','hybride','electrique') NOT NULL,
  couleur VARCHAR(30),
  immatriculation VARCHAR(20),
  date_premiere_immatriculation DATE,
  FOREIGN KEY (utilisateur_id) REFERENCES utilisateur(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS covoiturage (
  id INT AUTO_INCREMENT PRIMARY KEY,
  chauffeur_id INT NOT NULL,
  voiture_id INT NULL,
  depart_ville VARCHAR(100) NOT NULL,
  arrivee_ville VARCHAR(100) NOT NULL,
  depart_datetime DATETIME NOT NULL,
  prix DECIMAL(10,2) NOT NULL,
  places_total INT NOT NULL,
  places_restantes INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  etat ENUM('planifie','en_cours','termine') NOT NULL DEFAULT 'planifie',
  FOREIGN KEY (chauffeur_id) REFERENCES utilisateur(id) ON DELETE CASCADE,
  FOREIGN KEY (voiture_id) REFERENCES voiture(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS participe (
  id INT AUTO_INCREMENT PRIMARY KEY,
  covoiturage_id INT NOT NULL,
  passager_id INT NOT NULL,
  statut ENUM('reserve','annule','termine') DEFAULT 'reserve',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_participation (covoiturage_id, passager_id),
  FOREIGN KEY (covoiturage_id) REFERENCES covoiturage(id) ON DELETE CASCADE,
  FOREIGN KEY (passager_id) REFERENCES utilisateur(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS avis (
  id INT AUTO_INCREMENT PRIMARY KEY,
  chauffeur_id INT NOT NULL,
  auteur_id INT NOT NULL,
  note TINYINT NOT NULL CHECK (note BETWEEN 1 AND 5),
  commentaire TEXT,
  approuve BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (chauffeur_id) REFERENCES utilisateur(id) ON DELETE CASCADE,
  FOREIGN KEY (auteur_id) REFERENCES utilisateur(id) ON DELETE CASCADE
);
