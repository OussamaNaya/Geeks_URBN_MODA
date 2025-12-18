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

// Ajouter plusieurs produits (liste)
exports.addProducts = async (productsList) => {
    if (!Array.isArray(productsList)) {
        throw new Error("Veuillez fournir un tableau de produits !");
    }
    return await Product.insertMany(productsList);
};

// Mettre à jour un produit
exports.updateProduct = async (id, productData) => {
    return await Product.findByIdAndUpdate(id, productData, { new: true });
};

// Supprimer un produit
exports.deleteProduct = async (id) => {
    return await Product.findByIdAndDelete(id);
};