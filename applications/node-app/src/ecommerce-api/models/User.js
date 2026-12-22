const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,      // creates a unique index in MongoDB
      lowercase: true,   // "A@x.com" and "a@x.com" are the same user
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // WHY: password hash is never returned by queries unless asked
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
  },
  { timestamps: true } // adds createdAt / updatedAt automatically
);

// Runs before every save(): hash the password only if it was changed.
// WHY: never store plain-text passwords. bcrypt adds a random salt for us.
// (Mongoose 7+ supports async middleware without calling next().)
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10); // 10 = salt rounds
});

// Helper to compare a plain password with the stored hash during login.
userSchema.methods.matchPassword = function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
