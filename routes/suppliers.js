const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Supplier = require('../models/Supplier');

router.get('/', protect, async (req, res) => {
  try {
    const suppliers = await Supplier.find().populate('purchases');
    res.json(suppliers);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

router.post('/', protect, authorize(['Owner', 'Staff']), async (req, res) => {
  try {
    const supplier = new Supplier(req.body);
    await supplier.save();
    res.json(supplier);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

router.put('/:id', protect, authorize(['Owner', 'Staff']), async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!supplier) return res.status(404).json({ msg: 'Supplier not found' });
    res.json(supplier);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

router.delete('/:id', protect, authorize(['Owner']), async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndDelete(req.params.id);
    if (!supplier) return res.status(404).json({ msg: 'Supplier not found' });
    res.json({ msg: 'Supplier deleted' });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;