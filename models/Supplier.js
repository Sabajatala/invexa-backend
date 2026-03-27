const mongoose = require('mongoose');
const supplierSchema = new mongoose.Schema({
  name: { type: String, required: true },
  contact: { type: String },
  purchases: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Purchase' }]
});
module.exports = mongoose.model('Supplier', supplierSchema);