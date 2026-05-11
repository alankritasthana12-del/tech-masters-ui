const orderRoutes = require('./routes/orderRoutes');
const productRoutes = require('./routes/productRoutes');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const authRoutes = require('./routes/authRoutes');
const { getCategories } = require('./controllers/productController');

const app = express();
app.set('trust proxy', 1);

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
});

// Middleware
app.use(compression());
app.use(express.json());
app.use(helmet());
app.use(cors());
app.use('/api/orders', orderRoutes);

// Logger
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
}

// Mount Routes
app.use('/api/auth', authLimiter, authRoutes);
app.get('/api/categories', getCategories);
app.use('/api/products', productRoutes);

// Test Route
app.get('/', (req, res) => {
    res.json({ message: 'Tech_Masters Backend is working!' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    console.error(err);
    const status = err.statusCode || 500;
    res.status(status).json({
        message: err.message || 'Server error',
    });
});

module.exports = app;