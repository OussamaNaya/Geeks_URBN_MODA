const productService = require('../services/product.service');

// GET all products
exports.getAllProducts = async (req, res) => {
    try {
        const products = await productService.getAllProducts();
        res.json(products);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// GET product by ID
exports.getProductById = async (req, res) => {
    try {
        const product = await productService.getProductById(req.params.id);
        if (!product) return res.status(404).json({ message: 'Product not found' });
        res.json(product);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// POST add product
exports.addProduct = async (req, res) => {
    try {
        const product = await productService.addProduct(req.body);
        res.status(201).json({ message: 'Product added', product });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// POST add a list of products
exports.addProducts = async (req, res) => {
    try {
        const product = await productService.addProducts(req.body);
        res.status(201).json({ message: 'Product added', product });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// PUT update product
exports.updateProduct = async (req, res) => {
    try {
        const product = await productService.updateProduct(req.params.id, req.body);
        res.json({ message: 'Product updated', product });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// DELETE product
exports.deleteProduct = async (req, res) => {
    try {
        await productService.deleteProduct(req.params.id);
        res.json({ message: 'Product deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};