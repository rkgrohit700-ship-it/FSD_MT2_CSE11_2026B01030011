const mongoose = require('mongoose');

const normalizeIdProofType = (value) => {
  if (typeof value !== 'string') return value;
  const normalized = value.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  if (normalized === 'driving license') return 'driving licence';
  return normalized;
};

const customerSchema = new mongoose.Schema(
  {
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
    idProofType: {
      type: String,
      required: [true, 'ID proof type is required'],
      enum: {
        values: ['aadhar', 'passport', 'driving licence'],
        message: 'ID proof type must be aadhar, passport, or driving licence',
      },
      set: normalizeIdProofType,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

module.exports = mongoose.model('Customer', customerSchema);
