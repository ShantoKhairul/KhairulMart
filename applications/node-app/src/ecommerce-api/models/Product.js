const mongoose = require('mongoose');

// Inline SVG fallback: no network request, so it can never break
const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><rect width="800" height="800" fill="#e5e7eb"/></svg>'
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true },
    description: { type: String, required: [true, 'Description is required'] },
    price: { type: Number, required: [true, 'Price is required'], min: 0 },
    category: { type: String, required: [true, 'Category is required'], trim: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
    image: {
      type: String,
      trim: true,
      default: PLACEHOLDER,
      match: [/^(\/(?!\/)|https?:\/\/|data:image\/)/i, 'Image must be an http(s) URL or a local path'],
    },
    discountPrice: {
      type: Number,
      min: [0, 'Discount price cannot be negative'],
      validate: {
        validator: function (v) { return v == null || v < this.price; },
        message: 'Discount price must be lower than the regular price',
      },
    },
    rating: { type: Number, default: 4.7, min: 1, max: 5 },
    isFlashSale: { type: Boolean, default: false },
  },
  { timestamps: true, id: false, toJSON: { virtuals: true } }
);

// The one pricing rule: what the customer actually pays
productSchema.virtual('finalPrice').get(function () {
  return this.discountPrice > 0 && this.discountPrice < this.price ? this.discountPrice : this.price;
});

module.exports = mongoose.model('Product', productSchema);