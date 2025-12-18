const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
    customer: {
        fullname: String,
        email: String,
        phone: String,
        address: String
    },
    items: [
        {
            productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
            name: String,
            price: Number,
            quantity: Number
        }
    ],
    totalAmount: Number,
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', OrderSchema);
