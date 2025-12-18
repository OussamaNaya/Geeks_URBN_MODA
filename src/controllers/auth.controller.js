const User = require('../models/user.model');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userService = require('../services/user.service');

exports.register = async (req, res) => {
    try {
        userService.createUser(req.body)
        // res.status(201).json({ message: 'User registered successfully' });
        res.redirect('/login');
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.render('login', { error: 'Email ou mot de passe manquant' });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.render('login', { error: 'Utilisateur non trouvé' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.render('login', { error: 'Mot de passe invalide' });
        }

        const token = jwt.sign(
            { id: user._id, name: user.name, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.cookie('token', token, { httpOnly: true });
        res.redirect('/'); // ou vers une autre page après login
    } catch (err) {
        res.render('login', { error: 'Erreur serveur' });
    }
};


exports.logout = (req, res) => {
    res.clearCookie('token');
    res.json({ message: 'Logged out successfully' });
};