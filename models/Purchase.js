const mongoose = require('mongoose');
const Product = require('./Product');
const Supplier = require('./Supplier');

const purchaseSchema = new mongoose.Schema({
  date: { type: Date, default: Date.now },
  items: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    qty: { type: Number, required: true },
    cost: { type: Number, required: true }
  }],
  total: { type: Number, required: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' }
});

purchaseSchema.pre('save', async function() {
  let calculatedTotal = 0;
  for (let item of this.items) {
    const product = await Product.findById(item.productId);
    product.qty += item.qty;
    await product.save();
    calculatedTotal += item.qty * item.cost;
  }
  this.total = calculatedTotal;

  const supplier = await Supplier.findById(this.supplierId);
  supplier.purchases.push(this._id);
  await supplier.save();
});

module.exports = mongoose.model('Purchase', purchaseSchema);