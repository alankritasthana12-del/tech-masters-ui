const mongoose = require('mongoose');
const Product = require('../models/productModel');

const MAX_LIMIT_PUBLIC = 100;
const DEFAULT_LIMIT = 24;

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function buildListMatch({
    category,
    categories,
    q,
    minPrice,
    maxPrice,
    inStock,
    excludeId,
    minRating,
}) {
    const match = {};

    if (categories && categories.length > 0) {
        match.category = { $in: categories };
    } else if (category) {
        match.category = category;
    }

    if (minRating !== undefined && minRating !== null && minRating !== '') {
        const r = Number(minRating);
        if (!Number.isNaN(r) && r > 0) {
            match.rating = { $gte: r };
        }
    }

    if (minPrice !== undefined && minPrice !== null && minPrice !== '') {
        const n = Number(minPrice);
        if (!Number.isNaN(n)) match.finalPrice = { ...match.finalPrice, $gte: n };
    }
    if (maxPrice !== undefined && maxPrice !== null && maxPrice !== '') {
        const n = Number(maxPrice);
        if (!Number.isNaN(n)) {
            match.finalPrice = { ...match.finalPrice, $lte: n };
        }
    }

    if (inStock === true || inStock === 'true' || inStock === '1') {
        match.stock = { $gt: 0 };
    }

    if (excludeId && mongoose.Types.ObjectId.isValid(excludeId)) {
        match._id = { $ne: new mongoose.Types.ObjectId(excludeId) };
    }

    if (q && String(q).trim()) {
        const term = String(q).trim();
        match.$or = [
            { name: { $regex: escapeRegex(term), $options: 'i' } },
            { description: { $regex: escapeRegex(term), $options: 'i' } },
            { category: { $regex: escapeRegex(term), $options: 'i' } },
        ];
    }

    return match;
}

function sortStage(sort) {
    switch (sort) {
        case 'price_asc':
            return { finalPrice: 1, _id: 1 };
        case 'price_desc':
            return { finalPrice: -1, _id: 1 };
        case 'rating':
            return { rating: -1, reviewCount: -1, _id: 1 };
        case 'newest':
            return { createdAt: -1, _id: 1 };
        case 'popular':
        default:
            return { reviewCount: -1, rating: -1, _id: 1 };
    }
}

/**
 * Paginated product list (lean-shaped docs from aggregation).
 */
async function listProducts(query) {
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    let limit = parseInt(query.limit, 10) || DEFAULT_LIMIT;
    if (Number.isNaN(limit) || limit < 1) limit = DEFAULT_LIMIT;
    limit = Math.min(limit, MAX_LIMIT_PUBLIC);

    const sort = query.sort || 'popular';
    const categoriesList = query.categories
        ? String(query.categories)
              .split(',')
              .map((c) => c.trim())
              .filter(Boolean)
        : [];

    const match = buildListMatch({
        category: categoriesList.length ? undefined : query.category,
        categories: categoriesList.length ? categoriesList : undefined,
        q: query.q,
        minPrice: query.minPrice,
        maxPrice: query.maxPrice,
        inStock: query.inStock,
        excludeId: query.exclude,
        minRating: query.minRating,
    });

    const pipeline = [
        { $match: match },
        {
            $addFields: {
                reviewCount: { $size: { $ifNull: ['$reviews', []] } },
                numReviews: { $size: { $ifNull: ['$reviews', []] } },
            },
        },
        { $sort: sortStage(sort) },
        {
            $facet: {
                metadata: [{ $count: 'total' }],
                data: [
                    { $skip: (page - 1) * limit },
                    { $limit: limit },
                    {
                        $project: {
                            name: 1,
                            category: 1,
                            subCategories: 1,
                            productId: 1,
                            finalPrice: 1,
                            basePrice: 1,
                            stock: 1,
                            images: 1,
                            image: 1,
                            rating: 1,
                            createdAt: 1,
                            reviewCount: 1,
                            numReviews: 1,
                            description: {
                                $substrCP: [{ $ifNull: ['$description', ''] }, 0, 220],
                            },
                        },
                    },
                ],
            },
        },
    ];

    const [result] = await Product.aggregate(pipeline);
    const total = result?.metadata?.[0]?.total ?? 0;
    const items = result?.data ?? [];
    const pages = Math.ceil(total / limit) || 1;

    return {
        items,
        total,
        page,
        pages,
        limit,
    };
}

async function getCategories() {
    return Product.aggregate([
        { $match: { category: { $exists: true, $ne: '' } } },
        {
            $group: {
                _id: '$category',
                count: { $sum: 1 },
            },
        },
        { $sort: { count: -1 } },
        {
            $project: {
                _id: 0,
                name: '$_id',
                slug: '$_id',
                count: 1,
            },
        },
    ]);
}

async function getProductById(id) {
    if (!id) return null;

    const or = [];
    if (mongoose.Types.ObjectId.isValid(id)) {
        or.push({ _id: new mongoose.Types.ObjectId(id) });
    }
    or.push({ productId: id });

    const doc = await Product.findOne({ $or: or }).lean();
    if (!doc) return null;

    const reviewCount = Array.isArray(doc.reviews) ? doc.reviews.length : 0;
    return {
        ...doc,
        numReviews: reviewCount,
    };
}

/**
 * Admin inventory: full fields, higher limit, still paginated.
 */
async function listProductsInventory(query) {
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    let limit = parseInt(query.limit, 10) || 100;
    if (Number.isNaN(limit) || limit < 1) limit = 100;
    const maxAdmin = 500;
    limit = Math.min(limit, maxAdmin);

    const categoriesList = query.categories
        ? String(query.categories)
              .split(',')
              .map((c) => c.trim())
              .filter(Boolean)
        : [];

    const match = buildListMatch({
        category: categoriesList.length ? undefined : query.category,
        categories: categoriesList.length ? categoriesList : undefined,
        q: query.q,
        minPrice: query.minPrice,
        maxPrice: query.maxPrice,
        inStock: query.inStock,
        excludeId: null,
        minRating: query.minRating,
    });

    const [count, items] = await Promise.all([
        Product.countDocuments(match),
        Product.find(match)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
    ]);

    const pages = Math.ceil(count / limit) || 1;

    return {
        items,
        total: count,
        page,
        pages,
        limit,
    };
}

module.exports = {
    listProducts,
    getCategories,
    getProductById,
    listProductsInventory,
    MAX_LIMIT_PUBLIC,
    DEFAULT_LIMIT,
};
