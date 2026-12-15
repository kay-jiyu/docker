// Configuration et initialisation de la connexion MySQL.
//
// On utilise le paquet « mysql2 » (et non l'ancien « mysql ») : il supporte
// nativement le mode d'authentification par défaut de MySQL 8.0
// (caching_sha2_password). Aucune option spéciale n'est donc nécessaire.

const mysql = require('mysql2/promise');
require('dotenv').config();

const {
  DB_HOST = 'localhost',
  DB_PORT = '3306',
  DB_USER = 'root',
  DB_PASSWORD = '',
  DB_NAME = 'samourai_lapin',
} = process.env;

let pool;

// Attend que le serveur MySQL soit prêt à accepter des connexions, puis
// crée la base de données si elle n'existe pas encore.
// Utile lorsque le conteneur de l'application démarre avant que MySQL ne
// soit complètement initialisé (cas fréquent avec Docker).
async function waitForDatabaseServer(retries = 30, delayMs = 2000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const connection = await mysql.createConnection({
        host: DB_HOST,
        port: Number(DB_PORT),
        user: DB_USER,
        password: DB_PASSWORD,
        allowPublicKeyRetrieval: true,
        charset: 'utf8mb4',
      });

      await connection.query(
        `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` ` +
        'CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci'
      );
      await connection.end();
      return;
    } catch (err) {
      console.log(
        `MySQL indisponible (tentative ${attempt}/${retries}) : ${err.code || err.message}`
      );
      if (attempt === retries) throw err;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

// Crée le pool de connexions et la table « equipements » si nécessaire.
async function initDatabase() {
  await waitForDatabaseServer();

  pool = mysql.createPool({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    allowPublicKeyRetrieval: true,
    database: DB_NAME,
    charset: 'utf8mb4',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS equipements (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nom VARCHAR(150) NOT NULL,
      type VARCHAR(50) NOT NULL,
      adresse_ip VARCHAR(45) NOT NULL,
      site VARCHAR(120) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // Quelques équipements de démonstration, uniquement si la table est vide.
  const [rows] = await pool.query('SELECT COUNT(*) AS count FROM equipements');
  if (rows[0].count === 0) {
    await pool.query(
      'INSERT INTO equipements (nom, type, adresse_ip, site) VALUES ?',
      [[
        ['Routeur de bordure', 'Routeur', '10.10.0.1', 'Siège Cotonou'],
        ['Switch coeur de réseau', 'Switch', '10.10.0.2', 'Siège Cotonou'],
        ['Point d\'accès Salle A', 'Point d\'accès', '10.10.20.15', 'Campus Godomey'],
      ]]
    );
  }

  console.log(`Base de données "${DB_NAME}" prête (table "equipements").`);
  return pool;
}

// Renvoie le pool déjà initialisé (utilisé par le modèle).
function getPool() {
  if (!pool) {
    throw new Error("Le pool MySQL n'est pas initialisé. Appelez initDatabase() au démarrage.");
  }
  return pool;
}

module.exports = { initDatabase, getPool };
