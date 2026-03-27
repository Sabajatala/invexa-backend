const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Product = require('../models/Product');

// Barcode scan endpoint: Fetch product by SKU
router.get('/scan/:sku', protect, async (req, res) => {
  try {
    const product = await Product.findOne({ sku: req.params.sku });
    if (!product) return res.status(404).json({ msg: 'Product not found with this barcode' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ msg: 'Server error during barcode scan' });
  }
});

// Get all or filtered products
router.get('/', protect, async (req, res) => {
  try {
    let products;
    if (req.query.sku) {
      products = await Product.findOne({ sku: req.query.sku });
      if (!products) return res.status(404).json({ msg: 'Product not found' });
      return res.json(products);
    } else if (req.query.lowStock === 'true') {
      products = await Product.find({ $expr: { $lt: ["$qty", "$reorderLevel"] } });
    } else {
      products = await Product.find();
    }
    res.json(products);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// Add product
router.post('/', protect, authorize(['Owner', 'Staff']), async (req, res) => {
  try {
    const { sku } = req.body;
    const existing = await Product.findOne({ sku });
    if (existing) return res.status(400).json({ msg: 'Product with this SKU already exists' });
    const product = new Product(req.body);
    await product.save();
    res.json(product);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// Update product
router.put('/:id', protect, authorize(['Owner', 'Staff']), async (req, res) => {
  try {
    const { sku } = req.body;
    if (sku) {
      const existing = await Product.findOne({ sku, _id: { $ne: req.params.id } });
      if (existing) return res.status(400).json({ msg: 'Another product already uses this SKU' });
    }
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!product) return res.status(404).json({ msg: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// Delete product
router.delete('/:id', protect, authorize(['Owner']), async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ msg: 'Product not found' });
    res.json({ msg: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;