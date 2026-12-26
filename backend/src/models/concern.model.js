import mongoose, { Schema } from "mongoose";

const concernSchema = new Schema({
  studentId: {
    type: Schema.Types.ObjectId,
    ref: "Student",
    required: true
  },
  complaint: {
    type: String,
    required: true
  },
  complaintDate: {
    type: Date,
    default: Date.now,
    required: true
  },
  status: {
    type: String,
    required: true,

    default : "pending",
    enum: ["pending", "forwarded", "resolved", "rejected"]
  },
  subject: {
    type: String,
    required: true,
    lowercase : true,
    index: true,
    enum: ["electricity", "mess", "antiragging", "plumbing", "hygiene", "sports", "cultural", "antidrug"]
  },
  image: {
    type : String
  },
  isAnonymous: {
    type: Boolean,
    default: false
  },
  wasForwarded: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

export const Concern = mongoose.model("Concern", concernSchema);
