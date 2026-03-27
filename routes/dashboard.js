const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Product = require('../models/Product');
const Sale = require('../models/Sale');
const Purchase = require('../models/Purchase');

router.get('/', protect, async (req, res) => {
  try {
    const totalStockAgg = await Product.aggregate([{ $group: { _id: null, totalValue: { $sum: { $multiply: ['$qty', '$unitPrice'] } } } }]);
    const totalSalesAgg = await Sale.aggregate([{ $group: { _id: null, total: { $sum: '$total' } } }]);
    const totalPurchasesAgg = await Purchase.aggregate([{ $group: { _id: null, total: { $sum: '$total' } } }]);
    const lowStock = await Product.find({ $expr: { $lt: ["$qty", "$reorderLevel"] } });
    res.json({
      totalStockValue: totalStockAgg.length ? totalStockAgg[0].totalValue : 0,
      totalSales: totalSalesAgg.length ? totalSalesAgg[0].total : 0,
      totalPurchases: totalPurchasesAgg.length ? totalPurchasesAgg[0].total : 0,
      lowStockItems: lowStock
    });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;