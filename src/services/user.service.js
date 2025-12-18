const User = require('../models/user.model');
const bcrypt = require('bcryptjs');

/**
 * Créer un nouvel utilisateur
 * @param {Object} userData {name, email, password, role}
 */
exports.createUser = async (userData) => {
  const { name, email, password } = userData;

  // valeur par défaut + normalisation
  let role = userData.role?.toLowerCase().trim() || "user";


  if (role != "user" && role != "admin") {
    throw new Error("Role invalid !");
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new Error("User already exists");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    role: role
  });

  return user;
};

/**
 * Récupérer tous les utilisateurs
 */
exports.getAllUsers = async () => {
  return await User.find().select('-password');
};

/**
 * Récupérer un utilisateur par ID
 * @param {String} id
 */
exports.getUserById = async (id) => {
  return await User.findById(id).select('-password');
};

/**
 * Récupérer un utilisateur par email
 * @param {String} email
 */
exports.getUserByEmail = async (email) => {
  return await User.findOne({ email });
};

/**
 * Mettre à jour un utilisateur
 * @param {String} id
 * @param {Object} updateData
 */
exports.updateUser = async (id, updateData) => {
  // Si le mot de passe est modifié, le hasher
  if (updateData.password) {
    const salt = await bcrypt.genSalt(10);
    updateData.password = await bcrypt.hash(updateData.password, salt);
  }
  return await User.findByIdAndUpdate(id, updateData, { new: true }).select('-password');
};

/**
 * Supprimer un utilisateur
 * @param {String} id
 */
exports.deleteUser = async (id) => {
  return await User.findByIdAndDelete(id);
};