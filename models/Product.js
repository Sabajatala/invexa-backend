const mongoose = require('mongoose');
const productSchema = new mongoose.Schema({
  sku: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  qty: { type: Number, default: 0 },
  unitPrice: { type: Number, required: true },
  reorderLevel: { type: Number, default: 10 },
  category: { type: String, required: true }
});
module.exports = mongoose.model('Product', productSchema);