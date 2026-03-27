const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Sale = require('../models/Sale');
const Purchase = require('../models/Purchase');
const Customer = require('../models/Customer');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');

// SALES REPORT - Populates customer and products
router.get('/sales', protect, authorize(['Owner', 'Accountant']), async (req, res) => {
  const { fromDate, toDate } = req.query;
  try {
    const filter = {};
    if (fromDate || toDate) {
      filter.date = {};
      if (fromDate) filter.date.$gte = new Date(fromDate);
      if (toDate) filter.date.$lte = new Date(toDate);
    }
    const sales = await Sale.find(filter)
      .populate('customerId', 'name')
      .populate('items.productId', 'name sku');
    res.json(sales);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// PURCHASES REPORT - New: Similar to sales
router.get('/purchases', protect, authorize(['Owner', 'Accountant']), async (req, res) => {
  const { fromDate, toDate } = req.query;
  try {
    const filter = {};
    if (fromDate || toDate) {
      filter.date = {};
      if (fromDate) filter.date.$gte = new Date(fromDate);
      if (toDate) filter.date.$lte = new Date(toDate);
    }
    const purchases = await Purchase.find(filter)
      .populate('supplierId', 'name')
      .populate('items.productId', 'name sku');
    res.json(purchases);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// CUSTOMER-WISE REPORT
router.get('/customers/:id', protect, authorize(['Owner', 'Accountant']), async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id)
      .populate({
        path: 'sales',
        populate: { path: 'items.productId', select: 'name sku' }
      });
    if (!customer) return res.status(404).json({ msg: 'Customer not found' });
    res.json(customer);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// SUPPLIER-WISE REPORT
router.get('/suppliers/:id', protect, authorize(['Owner', 'Accountant']), async (req, res) => {
  try {
    const supplier = await Supplier.findById(req.params.id)
      .populate({
        path: 'purchases',
        populate: { path: 'items.productId', select: 'name sku' }
      });
    if (!supplier) return res.status(404).json({ msg: 'Supplier not found' });
    res.json(supplier);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// PROFIT & LOSS
router.get('/profit', protect, authorize(['Owner', 'Accountant']), async (req, res) => {
  const { fromDate, toDate } = req.query;
  try {
    const saleFilter = {};
    const purchaseFilter = {};
    if (fromDate || toDate) {
      saleFilter.date = {};
      purchaseFilter.date = {};
      if (fromDate) {
        saleFilter.date.$gte = new Date(fromDate);
        purchaseFilter.date.$gte = new Date(fromDate);
      }
      if (toDate) {
        saleFilter.date.$lte = new Date(toDate);
        purchaseFilter.date.$lte = new Date(toDate);
      }
    }
    const salesAgg = await Sale.aggregate([
      { $match: saleFilter },
      { $group: { _id: null, totalRevenue: { $sum: '$total' } } }
    ]);
    const purchasesAgg = await Purchase.aggregate([
      { $match: purchaseFilter },
      { $group: { _id: null, totalCost: { $sum: '$total' } } }
    ]);
    const revenue = salesAgg.length ? salesAgg[0].totalRevenue : 0;
    const cost = purchasesAgg.length ? purchasesAgg[0].totalCost : 0;
    const profit = revenue - cost;
    res.json({ revenue, cost, profit });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// ADVANCED: TOP PRODUCTS (by revenue or quantity)
router.get('/top-products', protect, authorize(['Owner', 'Accountant']), async (req, res) => {
  const { fromDate, toDate, sortBy = 'revenue' } = req.query;  // sortBy: 'revenue' or 'quantity'
  try {
    const match = {};
    if (fromDate || toDate) {
      match.date = {};
      if (fromDate) match.date.$gte = new Date(fromDate);
      if (toDate) match.date.$lte = new Date(toDate);
    }
    const groupField = sortBy === 'quantity' ? { $sum: '$qty' } : { $sum: { $multiply: ['$qty', '$price'] } };
    const topProducts = await Sale.aggregate([
      { $match: match },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          total: groupField
        }
      },
      { $sort: { total: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'product' } },
      { $unwind: '$product' },
      { $project: { name: '$product.name', sku: '$product.sku', total: 1 } }
    ]);
    res.json(topProducts);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// ADVANCED: TOP CUSTOMERS (by total spend)
router.get('/top-customers', protect, authorize(['Owner', 'Accountant']), async (req, res) => {
  const { fromDate, toDate } = req.query;
  try {
    const match = {};
    if (fromDate || toDate) {
      match.date = {};
      if (fromDate) match.date.$gte = new Date(fromDate);
      if (toDate) match.date.$lte = new Date(toDate);
    }
    const topCustomers = await Sale.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$customerId',
          totalSpend: { $sum: '$total' }
        }
      },
      { $sort: { totalSpend: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'customers', localField: '_id', foreignField: '_id', as: 'customer' } },
      { $unwind: '$customer' },
      { $project: { name: '$customer.name', contact: '$customer.contact', totalSpend: 1 } }
    ]);
    res.json(topCustomers);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// ADVANCED: TOP SUPPLIERS (by total purchases)
router.get('/top-suppliers', protect, authorize(['Owner', 'Accountant']), async (req, res) => {
  const { fromDate, toDate } = req.query;
  try {
    const match = {};
    if (fromDate || toDate) {
      match.date = {};
      if (fromDate) match.date.$gte = new Date(fromDate);
      if (toDate) match.date.$lte = new Date(toDate);
    }
    const topSuppliers = await Purchase.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$supplierId',
          totalSpend: { $sum: '$total' }
        }
      },
      { $sort: { totalSpend: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'suppliers', localField: '_id', foreignField: '_id', as: 'supplier' } },
      { $unwind: '$supplier' },
      { $project: { name: '$supplier.name', contact: '$supplier.contact', totalSpend: 1 } }
    ]);
    res.json(topSuppliers);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// ADVANCED: INVENTORY SUMMARY
router.get('/inventory-summary', protect, authorize(['Owner', 'Accountant']), async (req, res) => {
  try {
    const totalItems = await Product.countDocuments();
    const totalValue = await Product.aggregate([
      { $group: { _id: null, totalValue: { $sum: { $multiply: ['$qty', '$unitPrice'] } } } }
    ]);
    const lowStock = await Product.find({ $expr: { $lt: ['$qty', '$reorderLevel'] } }).countDocuments();
    res.json({
      totalItems,
      totalValue: totalValue[0]?.totalValue || 0,
      lowStockCount: lowStock
    });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;


// const express = require('express');
// const router = express.Router();
// const { protect, authorize } = require('../middleware/auth');
// const Sale = require('../models/Sale');
// const Purchase = require('../models/Purchase');
// const Customer = require('../models/Customer');
// const Supplier = require('../models/Supplier');

// // SALES REPORT - Now populates both customer and product names
// router.get('/sales', protect, authorize(['Owner', 'Accountant']), async (req, res) => {
//   const { fromDate, toDate } = req.query;
//   try {
//     const filter = {};
//     if (fromDate || toDate) {
//       filter.date = {};
//       if (fromDate) filter.date.$gte = new Date(fromDate);
//       if (toDate) filter.date.$lte = new Date(toDate);
//     }

//     const sales = await Sale.find(filter)
//       .populate('customerId', 'name')                    // Only get customer name
//       .populate('items.productId', 'name sku');         // Get product name & SKU

//     res.json(sales);
//   } catch (err) {
//     console.error('Error in /reports/sales:', err);
//     res.status(500).json({ msg: 'Server error' });
//   }
// });

// // CUSTOMER-WISE REPORT - Populate sales with product details
// router.get('/customers/:id', protect, authorize(['Owner', 'Accountant']), async (req, res) => {
//   try {
//     const customer = await Customer.findById(req.params.id)
//       .populate({
//         path: 'sales',
//         populate: { path: 'items.productId', select: 'name sku' }
//       });

//     if (!customer) return res.status(404).json({ msg: 'Customer not found' });
//     res.json(customer);
//   } catch (err) {
//     console.error('Error in /reports/customers:', err);
//     res.status(500).json({ msg: 'Server error' });
//   }
// });

// // SUPPLIER-WISE REPORT - Populate purchases with product details
// router.get('/suppliers/:id', protect, authorize(['Owner', 'Accountant']), async (req, res) => {
//   try {
//     const supplier = await Supplier.findById(req.params.id)
//       .populate({
//         path: 'purchases',
//         populate: { path: 'items.productId', select: 'name sku' }
//       });

//     if (!supplier) return res.status(404).json({ msg: 'Supplier not found' });
//     res.json(supplier);
//   } catch (err) {
//     console.error('Error in /reports/suppliers:', err);
//     res.status(500).json({ msg: 'Server error' });
//   }
// });

// // PROFIT & LOSS - Unchanged (no population needed)
// router.get('/profit', protect, authorize(['Owner', 'Accountant']), async (req, res) => {
//   const { fromDate, toDate } = req.query;
//   try {
//     const saleFilter = {};
//     const purchaseFilter = {};
//     if (fromDate || toDate) {
//       saleFilter.date = {};
//       purchaseFilter.date = {};
//       if (fromDate) {
//         saleFilter.date.$gte = new Date(fromDate);
//         purchaseFilter.date.$gte = new Date(fromDate);
//       }
//       if (toDate) {
//         saleFilter.date.$lte = new Date(toDate);
//         purchaseFilter.date.$lte = new Date(toDate);
//       }
//     }

//     const salesAgg = await Sale.aggregate([
//       { $match: saleFilter },
//       { $group: { _id: null, totalRevenue: { $sum: '$total' } } }
//     ]);

//     const purchasesAgg = await Purchase.aggregate([
//       { $match: purchaseFilter },
//       { $group: { _id: null, totalCost: { $sum: '$total' } } }
//     ]);

//     const revenue = salesAgg.length ? salesAgg[0].totalRevenue : 0;
//     const cost = purchasesAgg.length ? purchasesAgg[0].totalCost : 0;
//     const profit = revenue - cost;

//     res.json({ revenue, cost, profit });
//   } catch (err) {
//     console.error('Error in /reports/profit:', err);
//     res.status(500).json({ msg: 'Server error' });
//   }
// });

// module.exports = router;