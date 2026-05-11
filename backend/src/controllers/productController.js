const Product = require('../models/productModel');
const fs = require('fs');
const csv = require('csv-parser');
const NodeCache = require('node-cache');
const asyncHandler = require('../utils/asyncHandler');
const productService = require('../services/productService');

const categoriesCache = new NodeCache({ stdTTL: 60, checkperiod: 70 });

function invalidateCategoriesCache() {
    categoriesCache.flushAll();
}

exports.invalidateCategoriesCache = invalidateCategoriesCache;

exports.getCategories = asyncHandler(async (req, res) => {
    const cached = categoriesCache.get('all');
    if (cached) {
        res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
        return res.json(cached);
    }
    const data = await productService.getCategories();
    categoriesCache.set('all', data);
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    res.json(data);
});

exports.getProducts = asyncHandler(async (req, res) => {
    const result = await productService.listProducts(req.query);
    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    res.json(result);
});

exports.getProductById = asyncHandler(async (req, res) => {
    const product = await productService.getProductById(req.params.id);
    if (!product) {
        return res.status(404).json({ message: 'Product not found' });
    }
    res.set('Cache-Control', 'public, max-age=15, stale-while-revalidate=30');
    res.json(product);
});

exports.getProductsInventory = asyncHandler(async (req, res) => {
    const result = await productService.listProductsInventory(req.query);
    res.json(result);
});

exports.uploadProducts = async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    console.log("🚀 Starting Error-Free Upload...");
    const products = [];
    const cleanKey = (key) => key.trim().replace(/^\ufeff/, '');

    let rowIndex = 0;

    fs.createReadStream(req.file.path)
        .pipe(csv())
        .on('data', (rawRow) => {
            rowIndex++;
            try {
                const row = {};
                Object.keys(rawRow).forEach((key) => {
                    row[cleanKey(key)] = rawRow[key];
                });

                const name = row['wd-entities-title'] || row['name'] || `Product ${rowIndex}`;

                let basePrice = parseFloat(row['woocommerce-Price-amount'] || row['basePrice']);
                if (isNaN(basePrice)) basePrice = 0;

                let finalPrice = basePrice;
                if (basePrice > 0) {
                    if (basePrice < 100) {
                        finalPrice = basePrice * 1.05;
                    } else if (basePrice >= 100 && basePrice <= 200) {
                        finalPrice = basePrice * 1.07;
                    } else {
                        finalPrice = basePrice * 1.10;
                    }

                    finalPrice = Math.round(finalPrice);

                    if (finalPrice % 10 === 0) {
                        finalPrice -= 1;
                    }
                }

                let images = [];
                if (row.images) images = row.images.split(',');
                else if (row.image) images.push(row.image);
                else images.push('https://placehold.co/600x600?text=No+Image');

                products.push({
                    productId: `SKU-${Date.now()}-${rowIndex}`,
                    name: name.trim(),
                    category: row.category || 'Components',
                    description: row.description || name,
                    basePrice,
                    finalPrice,
                    stock: parseInt(row.stock || 50, 10),
                    image: images[0],
                    images,
                });
            } catch (err) {
                console.log('Skipping row');
            }
        })
        .on('end', async () => {
            try {
                await Product.deleteMany({});
                await Product.insertMany(products);
                console.log(`✅ SUCCESS! ${products.length} Products Uploaded.`);
                invalidateCategoriesCache();
                fs.unlinkSync(req.file.path);
                res.status(200).json({ message: 'Upload Successful!' });
            } catch (error) {
                console.error('❌ ERROR:', error.message);
                res.status(500).json({ message: error.message });
            }
        });
};

exports.deleteProduct = asyncHandler(async (req, res) => {
    await Product.deleteOne({ _id: req.params.id });
    invalidateCategoriesCache();
    res.json({ message: 'Deleted' });
});

exports.deleteAllProducts = asyncHandler(async (req, res) => {
    await Product.deleteMany({});
    invalidateCategoriesCache();
    res.json({ message: 'All Deleted' });
});

exports.createProductReview = asyncHandler(async (req, res) => {
    const { rating, comment } = req.body;

    const product = await Product.findById(req.params.id);

    if (!product) {
        return res.status(404).json({ message: 'Product not found' });
    }

    const alreadyReviewed = product.reviews.find(
        (r) => r.user.toString() === req.user._id.toString()
    );

    if (alreadyReviewed) {
        return res.status(400).json({ message: 'Product already reviewed' });
    }

    const review = {
        name: req.user.name,
        rating: Number(rating),
        comment,
        user: req.user._id,
    };

    product.reviews.push(review);

    product.rating =
        product.reviews.reduce((acc, item) => item.rating + acc, 0) /
        product.reviews.length;

    await product.save();
    invalidateCategoriesCache();
    res.status(201).json({ message: 'Review added' });
});
