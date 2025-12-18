const Product = require('../models/product.model');

// Récupérer tous les produits
// Récupérer tous les produits (avec filtres optionnels)
exports.getAllProducts = async (filters = {}) => {
    const query = {};

    if (filters.search) {
        query.name = { $regex: filters.search, $options: 'i' }; // Recherche insensible à la casse
    }
    if (filters.category) {
        query.category = filters.category;
    }
    if (filters.genre) {
        query.genre = filters.genre;
    }
    if (filters.maxPrice) {
        query.price = { $lte: filters.maxPrice };
    }
    return await Product.find(query);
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