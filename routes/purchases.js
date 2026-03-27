const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Purchase = require('../models/Purchase');

router.get('/', protect, async (req, res) => {
  try {
    const purchases = await Purchase.find().populate('items.productId').populate('supplierId');
    res.json(purchases);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

router.post('/', protect, authorize(['Owner', 'Staff']), async (req, res) => {
  try {
    const purchase = new Purchase(req.body);
    await purchase.save();
    res.json(purchase);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;