// Modèle « Equipement » : toutes les requêtes SQL liées aux équipements réseau.
// On utilise des requêtes préparées (?) pour éviter les injections SQL.

const { getPool } = require('../config/db');

async function getAll() {
  const [rows] = await getPool().query('SELECT * FROM equipements ORDER BY id DESC');
  return rows;
}

async function getById(id) {
  const [rows] = await getPool().query('SELECT * FROM equipements WHERE id = ?', [id]);
  return rows[0];
}

async function create({ nom, type, adresse_ip, site }) {
  const [result] = await getPool().query(
    'INSERT INTO equipements (nom, type, adresse_ip, site) VALUES (?, ?, ?, ?)',
    [nom, type, adresse_ip, site]
  );
  return result.insertId;
}

async function update(id, { nom, type, adresse_ip, site }) {
  await getPool().query(
    'UPDATE equipements SET nom = ?, type = ?, adresse_ip = ?, site = ? WHERE id = ?',
    [nom, type, adresse_ip, site, id]
  );
}

async function remove(id) {
  await getPool().query('DELETE FROM equipements WHERE id = ?', [id]);
}

module.exports = { getAll, getById, create, update, remove };
