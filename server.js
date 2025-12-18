const express = require('express');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const dotenv = require('dotenv');
const path = require('path');
const productService = require('./src/services/product.service');
const { authMiddleware, isAdmin } = require('./src/middlewares/auth.middleware');
const jwt = require('jsonwebtoken');

// Middleware global pour vérifier l'utilisateur (sans bloquer)
const checkUser = (req, res, next) => {
    const token = req.cookies.token;
    if (token) {
        try {
            const verified = jwt.verify(token, process.env.JWT_SECRET);
            res.locals.user = verified;
        } catch (err) {
            res.locals.user = null;
        }
    } else {
        res.locals.user = null;
    }
    next();
};

dotenv.config();

const app = express();

// Connexion MongoDB
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log('MongoDB connected'))
    .catch(err => console.log(err));

// Middleware
app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cookieParser());
app.use(session({ secret: 'secretkey', resave: false, saveUninitialized: true }));
app.use(checkUser);

// EJS setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Routes
const userRoutes = require('./src/routes/user.routes');
const authRoutes = require('./src/routes/auth.routes');
const productRoutes = require('./src/routes/product.routes');

app.use('/api/users', userRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);

// Test 
app.get('/test', (req, res) => {
    res.send('Hello World !');
});

// Pages statiques EJS
app.get('/', (req, res) => res.render('index'));
app.get('/contact', (req, res) => res.render('contact'));
app.get('/about', (req, res) => res.render('about'));
app.get('/login', (req, res) => res.render('login'));
app.get('/login', (req, res) => res.render('login'));
app.get('/register', (req, res) => res.render('register'));
app.get('/logout', (req, res) => {
    res.clearCookie('token');
    res.redirect('/');
});


//////// Pages dynamiques
// Page Produits - visible pour tout le monde
app.get('/products', async (req, res) => {
    try {
        const { category, genre, maxPrice, search } = req.query;
        const filters = {};
        if (category) filters.category = category;
        if (genre) filters.genre = genre;
        if (maxPrice) filters.maxPrice = maxPrice;
        if (search) filters.search = search;

        const products = await productService.getAllProducts(filters);
        res.render('products', { products, filters: { category, genre, maxPrice, search } });
    } catch (err) {
        res.status(500).send('Erreur lors du chargement des produits');
    }
});

// Page Détails Produit - visible pour tout le monde
app.get('/products/:id', async (req, res) => {
    try {
        const product = await productService.getProductById(req.params.id);
        if (!product) return res.status(404).send('Produit non trouvé');
        res.render('product-details', { product });
    } catch (err) {
        res.status(500).send('Erreur lors du chargement du produit');
    }
});

// Page Cart - seulement utilisateur connecté
app.get('/cart', (req, res) => {
    try {
        const cart = req.session.cart || [];
        res.render('cart', { cart });
    } catch {
        res.status(500).render('error', { message: 'Erreur lors de la page cart' });
    }

});

// Ajouter un produit au panier
app.get('/cart/add/:id', async (req, res) => {
    try {
        const product = await productService.getProductById(req.params.id);
        if (!product) return res.status(404).render('error', { message: 'Produit non trouvé' });

        // Initialiser le panier si inexistant
        if (!req.session.cart) req.session.cart = [];

        // Vérifier si le produit existe déjà
        const existingItemIndex = req.session.cart.findIndex(item => item.id == product._id);

        if (existingItemIndex > -1) {
            // Incrémenter la quantité
            req.session.cart[existingItemIndex].quantity += 1;
        } else {
            // Ajouter le produit au panier
            req.session.cart.push({
                id: product._id,
                name: product.name,
                price: product.price,
                image: product.image,
                quantity: 1
            });
        }

        res.redirect('/cart');
    } catch (err) {
        res.status(500).render('error', { message: 'Impossible d’ajouter le produit au panier' });
    }
});

// Mettre à jour la quantité (API for AJAX or Redirect)
app.get('/cart/update/:id', (req, res) => {
    const { action } = req.query;
    const productId = req.params.id;

    if (!req.session.cart) return res.redirect('/cart');

    const itemIndex = req.session.cart.findIndex(item => item.id == productId);

    if (itemIndex > -1) {
        if (action === 'increase') {
            req.session.cart[itemIndex].quantity += 1;
        } else if (action === 'decrease') {
            req.session.cart[itemIndex].quantity -= 1;
            if (req.session.cart[itemIndex].quantity <= 0) {
                req.session.cart.splice(itemIndex, 1);
            }
        }
    }
    res.redirect('/cart');
});

// Page Checkout - seulement utilisateur connecté
app.get('/checkout', (req, res) => {
    const cart = req.session.cart || [];
    res.render('checkout', { cart });
});

// Traitement du Checkout
const nodemailer = require('nodemailer');
const Order = require('./src/models/order.model');

app.post('/api/checkout/process', async (req, res) => {
    const { fullname, email, phone, address } = req.body;
    const cart = req.session.cart || [];

    if (cart.length === 0) {
        return res.redirect('/cart');
    }

    try {
        const totalAmount = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

        // 1. Sauvegarder la commande en BDD
        const newOrder = new Order({
            customer: { fullname, email, phone, address },
            items: cart.map(item => ({
                productId: item.id,
                name: item.name,
                price: item.price,
                quantity: item.quantity
            })),
            totalAmount: totalAmount
        });

        await newOrder.save();

        // 2. Envoyer l'email
        const transporter = nodemailer.createTransport({
            service: 'gmail', // ou autre
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD
            }
        });

        const mailOptions = {
            from: 'URBN MODA <no-reply@urbnmoda.com>',
            to: email,
            subject: 'Confirmation de votre commande - URBN MODA',
            html: `
                <h1>Merci pour votre commande, ${fullname} !</h1>
                <p>Nous avons bien reçu votre commande #${newOrder._id}.</p>
                <h3>Détails :</h3>
                <ul>
                    ${cart.map(item => `<li>${item.name} x${item.quantity} - ${item.price * item.quantity} €</li>`).join('')}
                </ul>
                <p><strong>Total : ${totalAmount} €</strong></p>
                <p>Adresse de livraison : ${address}</p>
                <p>Téléphone : ${phone}</p>
                <p>À bientôt sur URBN MODA !</p>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`[EMAIL COMPLETED] Order ${newOrder._id} saved and email sent to ${email}`);

        // Vider le panier
        req.session.cart = [];

        res.render('checkout-success', { fullname, email });
    } catch (err) {
        console.error(err);
        res.status(500).render('error', { message: 'Erreur lors de la validation de la commande' });
    }
});

// Helper for Date Range
const getDateRange = (year, month) => {
    // If no month/year provided, default to current month/year or all time? 
    // User asked for "static plot default" then possibility to select. 
    // Let's default to current Year/Month if not provided, or handle "all time" if needed.
    // Assuming filters are always provided by frontend defaults.
    const y = parseInt(year) || new Date().getFullYear();
    const m = parseInt(month) || (new Date().getMonth() + 1);
    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 0, 23, 59, 59);
    return { start, end };
};

// 1. API Sales per Day (Prix/Jour)
app.get('/api/admin/analytics/daily', authMiddleware, isAdmin, async (req, res) => {
    try {
        const { year, month } = req.query;
        const { start, end } = getDateRange(year, month);

        const stats = await Order.aggregate([
            { $match: { createdAt: { $gte: start, $lte: end } } },
            {
                $group: {
                    _id: { $dayOfMonth: "$createdAt" },
                    total: { $sum: "$totalAmount" }
                }
            },
            { $sort: { _id: 1 } }
        ]);
        res.json(stats);
    } catch (err) { res.status(500).json({ error: 'Error daily stats' }); }
});

// 2. API Sales per Category (Prix/Categories)
app.get('/api/admin/analytics/categories', authMiddleware, isAdmin, async (req, res) => {
    try {
        const { year, month } = req.query;
        const { start, end } = getDateRange(year, month);
        const allCategories = ['chaussure', 'pantalon', 'jacket', 'robe', 'haut', 'bas', 'accessoire'];

        const stats = await Order.aggregate([
            { $match: { createdAt: { $gte: start, $lte: end } } },
            { $unwind: "$items" },
            {
                $lookup: {
                    from: "products",
                    localField: "items.productId",
                    foreignField: "_id",
                    as: "productInfo"
                }
            },
            { $unwind: "$productInfo" },
            {
                $group: {
                    _id: "$productInfo.category",
                    revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } }
                }
            }
        ]);

        // Merge with all categories
        const finalStats = allCategories.map(cat => {
            const found = stats.find(s => s._id === cat);
            return { _id: cat, revenue: found ? found.revenue : 0 };
        });

        res.json(finalStats);
    } catch (err) { res.status(500).json({ error: 'Error category stats' }); }
});

// 3. API Sales per Genre (Prix/Genre)
app.get('/api/admin/analytics/genres', authMiddleware, isAdmin, async (req, res) => {
    try {
        const { year, month } = req.query;
        const { start, end } = getDateRange(year, month);
        const allGenres = ['homme', 'femme'];

        const stats = await Order.aggregate([
            { $match: { createdAt: { $gte: start, $lte: end } } },
            { $unwind: "$items" },
            {
                $lookup: {
                    from: "products",
                    localField: "items.productId",
                    foreignField: "_id",
                    as: "productInfo"
                }
            },
            { $unwind: "$productInfo" },
            {
                $group: {
                    _id: "$productInfo.genre",
                    revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } }
                }
            }
        ]);

        // Merge with all genres
        const finalStats = allGenres.map(g => {
            const found = stats.find(s => s._id === g);
            return { _id: g, revenue: found ? found.revenue : 0 };
        });

        res.json(finalStats);
    } catch (err) { res.status(500).json({ error: 'Error genre stats' }); }
});

// Page Admin Ajouter Produits - seulement admin
app.get('/admin/products/add', authMiddleware, isAdmin, (req, res) => {
    res.render('add-product'); // créer page ejs add-product.ejs
});

// Page Admin Dashboard
app.get('/admin/dashboard', authMiddleware, isAdmin, async (req, res) => {
    try {
        const productsCount = await productService.getAllProducts();
        const usersCount = await require('./src/services/user.service').getAllUsers();

        res.render('admin-dashboard', {
            stats: {
                products: productsCount.length,
                users: usersCount.length
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Erreur dashboard');
    }
});

// Page Admin Users
app.get('/admin/users', authMiddleware, isAdmin, async (req, res) => {
    try {
        const users = await require('./src/services/user.service').getAllUsers();
        res.render('admin-users', { users });
    } catch (err) {
        res.status(500).send('Erreur chargement utilisateurs');
    }
});

// Admin Delete User API
app.delete('/api/users/:id', authMiddleware, isAdmin, async (req, res) => {
    try {
        await require('./src/services/user.service').deleteUser(req.params.id);
        res.status(200).send('Utilisateur supprimé');
    } catch (err) {
        res.status(500).send('Erreur suppression');
    }
});

app.get('/admin/products/edit/:id', authMiddleware, isAdmin, async (req, res) => {
    try {
        const product = await productService.getProductById(req.params.id);
        if (!product) return res.status(404).send('Produit non trouvé');
        res.render('edit-product', { product });
    } catch (err) {
        res.status(500).send('Erreur lors du chargement du produit');
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));