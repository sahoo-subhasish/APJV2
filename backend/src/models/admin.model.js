import mongoose, { Schema } from "mongoose";

const adminSchema = new Schema({
  adminName: {
    type: String,
    required: true,
    trim: true
  },
  role: {
    type: String,
    required: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  referenceToken: {
    type: String,
    required: true
  },
  contactNumber: {
    type: Number,
    required: true,
    unique: true
  }
}, {
  timestamps: true
});

export const Admin = mongoose.model("Admin", adminSchema);
