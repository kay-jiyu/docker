// Contrôleur « Equipement » : fait le lien entre les routes, le modèle et les vues.

const Equipement = require('../models/equipementModel');

// Types d'équipements proposés dans le formulaire.
const TYPES = ['Routeur', 'Switch', 'Point d\'accès', 'Pare-feu', 'Serveur'];

// Liste de tous les équipements.
async function index(req, res, next) {
  try {
    const equipements = await Equipement.getAll();
    res.render('index', { equipements });
  } catch (err) {
    next(err);
  }
}

// Affiche le formulaire de création.
function newForm(req, res) {
  res.render('form', {
    equipement: null,
    types: TYPES,
    formAction: '/equipements',
    title: 'Ajouter un équipement',
  });
}

// Crée un nouvel équipement.
async function create(req, res, next) {
  try {
    const { nom, type, adresse_ip, site } = req.body;
    await Equipement.create({
      nom: (nom || '').trim(),
      type: (type || '').trim(),
      adresse_ip: (adresse_ip || '').trim(),
      site: (site || '').trim(),
    });
    res.redirect('/');
  } catch (err) {
    next(err);
  }
}

// Affiche le formulaire de modification.
async function editForm(req, res, next) {
  try {
    const equipement = await Equipement.getById(req.params.id);
    if (!equipement) {
      return res.status(404).send('Équipement introuvable');
    }
    res.render('form', {
      equipement,
      types: TYPES,
      formAction: `/equipements/${equipement.id}`,
      title: 'Modifier l\'équipement',
    });
  } catch (err) {
    next(err);
  }
}

// Met à jour un équipement existant.
async function update(req, res, next) {
  try {
    const { nom, type, adresse_ip, site } = req.body;
    await Equipement.update(req.params.id, {
      nom: (nom || '').trim(),
      type: (type || '').trim(),
      adresse_ip: (adresse_ip || '').trim(),
      site: (site || '').trim(),
    });
    res.redirect('/');
  } catch (err) {
    next(err);
  }
}

// Supprime un équipement.
async function remove(req, res, next) {
  try {
    await Equipement.remove(req.params.id);
    res.redirect('/');
  } catch (err) {
    next(err);
  }
}

module.exports = { index, newForm, create, editForm, update, remove };
