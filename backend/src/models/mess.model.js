import mongoose, { Schema } from "mongoose";

const mealItemSchema = new Schema(
  {
    taken: {
      type: Boolean,
      required: true,
      default: false
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      enum: [1, 2, 3, 4, 5]
    },
    comment: {
      type: String,
      trim: true
    },
    image: {
      type: String,
      trim: true
    }
  },
  { _id: false }
);

const mealSchema = new Schema({
  studentId: {
    type: Schema.Types.ObjectId,
    ref: "Student",
    required: true,
    unique : true
  },
  meals: [
    {
      breakfast: {
        type: mealItemSchema,
        default: () => ({})
      },
      lunch: {
        type: mealItemSchema,
        default: () => ({})
      },
      dinner: {
        type: mealItemSchema,
        default: () => ({})
      },
      date: {
        type: Date,
        required: true
      }
    }
  ],
}, {
  timestamps: true
});

export const Meal = mongoose.model("Meal", mealSchema);
