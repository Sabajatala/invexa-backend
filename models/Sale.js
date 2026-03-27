const mongoose = require('mongoose');
const Product = require('./Product');
const Customer = require('./Customer');

const saleSchema = new mongoose.Schema({
  date: { type: Date, default: Date.now },
  items: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    qty: { type: Number, required: true },
    price: { type: Number, required: true }
  }],
  total: { type: Number, required: true },
  cashierId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
  isCredit: { type: Boolean, default: false }
});

saleSchema.pre('save', async function() {
  let calculatedTotal = 0;
  for (let item of this.items) {
    const product = await Product.findById(item.productId);
    if (!product || product.qty < item.qty) throw new Error('Insufficient stock');
    product.qty -= item.qty;
    await product.save();
    calculatedTotal += item.qty * item.price;
  }
  this.total = calculatedTotal;

  const customer = await Customer.findById(this.customerId);
  customer.sales.push(this._id);
  if (this.isCredit) customer.credit += this.total;
  await customer.save();
});

module.exports = mongoose.model('Sale', saleSchema);