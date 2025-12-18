const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
    name: String,
    description: String,
    descriptionDetail: String,
    price: Number,
    category: { type: String, enum: ['chaussure', 'pantalon', 'jacket', 'robe', 'haut', 'bas', 'accessoire'] },
    genre: { type: String, enum: ['homme', 'femme'] },
    color: String,
    image: String,
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Product', ProductSchema);