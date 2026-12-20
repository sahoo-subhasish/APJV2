import mongoose, { Schema } from "mongoose";

const noticeSchema = new Schema({
  notice: {
    type: String,
    required: true
  },
  noticeDate: {
    type: Date,
    required: true
  },
  adminId: {
    type: Schema.Types.ObjectId,
    ref: "Admin",
    required: true
  }
}, {
  timestamps: true
});

export const Notice = mongoose.model("Notice", noticeSchema);
