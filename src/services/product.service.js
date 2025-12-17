const Product = require('../models/product.model');

// Récupérer tous les produits
exports.getAllProducts = async () => {
    return await Product.find();
};

// Récupérer un produit par ID
exports.getProductById = async (id) => {
    return await Product.findById(id);
};

// Ajouter un produit
exports.addProduct = async (productData) => {
    const product = new Product(productData);
    return await product.save();
};

// Mettre à jour un produit
exports.updateProduct = async (id, productData) => {
    return await Product.findByIdAndUpdate(id, productData, { new: true });
};

// Supprimer un produit
exports.deleteProduct = async (id) => {
    return await Product.findByIdAndDelete(id);
};