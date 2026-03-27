const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Sale = require('../models/Sale');

router.get('/', protect, async (req, res) => {
  try {
    const sales = await Sale.find().populate('items.productId').populate('customerId').populate('cashierId');
    res.json(sales);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

router.post('/', protect, authorize(['Owner', 'Staff']), async (req, res) => {
  try {
    const sale = new Sale({ ...req.body, cashierId: req.user.id });
    await sale.save();
    res.json(sale);
  } catch (err) {
    res.status(400).json({ msg: err.message });
  }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id).populate('items.productId').populate('customerId').populate('cashierId');
    if (!sale) return res.status(404).json({ msg: 'Sale not found' });
    res.json(sale);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;