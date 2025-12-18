const express = require('express');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const dotenv = require('dotenv');
const path = require('path');
const productService = require('./src/services/product.service');
const { authMiddleware, isAdmin } = require('./src/middlewares/auth.middleware');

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
app.use(session({ secret: 'secretkey', resave: false, saveUninitialized: true }));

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
app.get('/register', (req, res) => res.render('register'));


//////// Pages dynamiques
// Page Produits - visible pour tout le monde
app.get('/products', async (req, res) => {
    try {
        const products = await productService.getAllProducts();
        res.render('products', { products });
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
app.get('/cart', authMiddleware, (req, res) => {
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
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).render('error', { message: 'Produit non trouvé' });

        // Initialiser le panier si inexistant
        if (!req.session.cart) req.session.cart = [];

        // Ajouter le produit au panier
        req.session.cart.push({
            id: product._id,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: 1
        });

        res.redirect('/cart'); // Redirige vers la page du panier
    } catch (err) {
        res.status(500).render('error', { message: 'Impossible d’ajouter le produit au panier' });
    }
});

// Page Checkout - seulement utilisateur connecté
app.get('/checkout', authMiddleware, (req, res) => {
    const cart = req.session.cart || [];
    res.render('checkout', { cart });
});

// Page Admin Ajouter Produits - seulement admin
app.get('/admin/products/add', authMiddleware, isAdmin, (req, res) => {
    res.render('add-product'); // créer page ejs add-product.ejs
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));