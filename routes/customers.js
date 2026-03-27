const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Customer = require('../models/Customer');

router.get('/', protect, async (req, res) => {
  try {
    const customers = await Customer.find().populate('sales');
    res.json(customers);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

router.post('/', protect, authorize(['Owner', 'Staff']), async (req, res) => {
  try {
    const customer = new Customer(req.body);
    await customer.save();
    res.json(customer);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

router.put('/:id', protect, authorize(['Owner', 'Staff']), async (req, res) => {
  try {
    const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!customer) return res.status(404).json({ msg: 'Customer not found' });
    res.json(customer);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

router.delete('/:id', protect, authorize(['Owner']), async (req, res) => {
  try {
    const customer = await Customer.findByIdAndDelete(req.params.id);
    if (!customer) return res.status(404).json({ msg: 'Customer not found' });
    res.json({ msg: 'Customer deleted' });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;