import mongoose, { Schema } from "mongoose";

const mealQRSessionSchema = new Schema(
  {
    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/
    },
    type: {
      type: String,
      required: true,
      enum: ["breakfast", "lunch", "dinner"]
    },
    token: {
      type: String,
      required: true,
      unique: true
    },
    startsAt: {
      type: Date,
      required: true
    },
    expiresAt: {
      type: Date,
      required: true
    },
    isActive: {
      type: Boolean,
      default: true
    },
    lastRegeneratedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

mealQRSessionSchema.index({ dateKey: 1, type: 1 }, { unique: true });
mealQRSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 86400 });

export const MealQRSession = mongoose.model("MealQRSession", mealQRSessionSchema);
