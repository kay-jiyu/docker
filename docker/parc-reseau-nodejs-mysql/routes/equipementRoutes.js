// Définition des routes de l'application.
// On utilise uniquement GET et POST (formulaires HTML classiques).

const express = require('express');
const router = express.Router();
const controller = require('../controllers/equipementController');

// Liste des équipements (page d'accueil)
router.get('/', controller.index);

// Création
router.get('/equipements/new', controller.newForm);
router.post('/equipements', controller.create);

// Modification
router.get('/equipements/:id/edit', controller.editForm);
router.post('/equipements/:id', controller.update);

// Suppression
router.post('/equipements/:id/delete', controller.remove);

module.exports = router;
