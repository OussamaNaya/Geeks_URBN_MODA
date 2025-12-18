const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
// const authMiddleware = require('../middlewares/auth.middleware');
const { authMiddleware, isAdmin } = require('../middlewares/auth.middleware');


// Profil utilisateur connecté
router.get('/me', authMiddleware, userController.getProfile);
router.put('/me', authMiddleware, userController.updateProfile);

// Routes admin pour gérer les utilisateurs
router.get('/', authMiddleware, isAdmin, userController.getAllUsers);
router.get('/:id', authMiddleware, userController.getUserById);
router.put('/:id', authMiddleware, isAdmin, userController.updateUser);
router.delete('/:id', authMiddleware, isAdmin, userController.deleteUser);

module.exports = router;