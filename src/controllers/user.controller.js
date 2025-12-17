const userService = require('../services/user.service');
const jwt = require('jsonwebtoken');

/**
 * GET /api/users/me
 * Récupérer le profil de l'utilisateur connecté
 */
exports.getProfile = async (req, res) => {
    try {
        const user = await userService.getUserById(req.user.id);
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

/**
 * PUT /api/users/me
 * Mettre à jour le profil de l'utilisateur connecté
 */
exports.updateProfile = async (req, res) => {
    try {
        const user = await userService.updateUser(req.user.id, req.body);
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

/**
 * GET /api/users
 * Récupérer tous les utilisateurs (admin)
 */
exports.getAllUsers = async (req, res) => {
    try {
        const users = await userService.getAllUsers();
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

/**
 * GET /api/users/:id
 * Récupérer un utilisateur par ID (admin)
 */
exports.getUserById = async (req, res) => {
    try {
        const user = await userService.getUserById(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

/**
 * PUT /api/users/:id
 * Mettre à jour un utilisateur par ID (admin)
 */
exports.updateUser = async (req, res) => {
    try {
        const user = await userService.updateUser(req.params.id, req.body);
        res.json({ message: 'User updated', user });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

/**
 * DELETE /api/users/:id
 * Supprimer un utilisateur par ID (admin)
 */
exports.deleteUser = async (req, res) => {
    try {
        await userService.deleteUser(req.params.id);
        res.json({ message: 'User deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};