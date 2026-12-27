import mongoose, { Schema } from "mongoose";

const mealReplySchema = new Schema(
  {
    reviewMealId: {
      type: Schema.Types.ObjectId,
      ref: "Meal",
      required: true,
      index: true
    },
    reviewEntryId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true
    },
    mealType: {
      type: String,
      required: true,
      enum: ["breakfast", "lunch", "dinner"]
    },
    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true
    },
    parentReplyId: {
      type: Schema.Types.ObjectId,
      ref: "MealReply",
      default: null,
      index: true
    },
    authorModel: {
      type: String,
      required: true,
      enum: ["Student", "Admin"]
    },
    authorId: {
      type: Schema.Types.ObjectId,
      required: true,
      refPath: "authorModel"
    },
    authorRoleTag: {
      type: String,
      enum: ["mess-admin", "mess-committee", "general-secretary", "warden", null],
      default: null
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },
    isDeleted: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

mealReplySchema.index({ reviewMealId: 1, reviewEntryId: 1, mealType: 1, createdAt: 1 });
mealReplySchema.index({ dateKey: 1, mealType: 1, createdAt: -1 });
mealReplySchema.index({ parentReplyId: 1, createdAt: 1 });

export const MealReply = mongoose.model("MealReply", mealReplySchema);
