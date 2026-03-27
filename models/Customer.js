const mongoose = require('mongoose');
const customerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  contact: { type: String },
  sales: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Sale' }],
  credit: { type: Number, default: 0 }
});
module.exports = mongoose.model('Customer', customerSchema);