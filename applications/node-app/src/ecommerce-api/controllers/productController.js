const Product = require('../models/Product');

// Whitelist: never pass req.body straight to the database (mass assignment)
const FIELDS = ['name', 'description', 'price', 'category', 'stock', 'image', 'discountPrice', 'rating', 'isFlashSale'];

const pickFields = (body) => {
  const data = {};
  FIELDS.forEach((f) => { if (body[f] !== undefined) data[f] = body[f]; });
  if (data.discountPrice === '') data.discountPrice = null; // remove the discount
  return data;
};

const handleError = (res, error) => {
  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(error.errors).map((e) => e.message).join(', ') });
  }
  if (error.name === 'CastError') return res.status(404).json({ message: 'Product not found' });
  console.error(error);
  res.status(500).json({ message: 'Server error' });
};

const createProduct = async (req, res) => {
  try {
    res.status(201).json(await Product.create(pickFields(req.body)));
  } catch (error) { handleError(res, error); }
};

const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    product.set(pickFields(req.body));
    await product.save(); // save() runs the discountPrice < price check
    res.json(product);
  } catch (error) { handleError(res, error); }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json({ message: 'Product deleted' });
  } catch (error) { handleError(res, error); }
};

const getProducts = async (req, res) => {
  try {
    const { search, category } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);
    const filter = {};
    if (search) {
      // Escape regex characters to prevent ReDoS
      filter.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    }
    if (category) filter.category = category;

    const total = await Product.countDocuments(filter);
    const products = await Product.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
    res.json({ products, page, pages: Math.ceil(total / limit), total });
  } catch (error) { handleError(res, error); }
};

const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (error) { handleError(res, error); }
};

module.exports = { createProduct, updateProduct, deleteProduct, getProducts, getProductById };