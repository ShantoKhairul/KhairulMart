const mongoose = require('mongoose');

const cartSchema = new mongoose.Schema(
  {
    // One cart per user (unique) - keeps the logic simple.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Product', // lets us use .populate('items.product') later
          required: true,
        },
        quantity: { type: Number, required: true, min: 1, default: 1 },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Cart', cartSchema);
