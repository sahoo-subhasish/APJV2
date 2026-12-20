import mongoose, { Schema } from "mongoose";

const messSchema = new Schema({
  studentId: {
    type: Schema.Types.ObjectId,
    ref: "Student",
    required: true
  },
  meal: [
    {
      breakfast: {
        type: Boolean,
        required: true,
        default: false
      },
      lunch: {
        type: Boolean,
        required: true,
        default: false
      },
      dinner: {
        type: Boolean,
        required: true,
        default: false
      },
      date: {
        type: Date,
        required: true
      }
    }
  ],
  bill: {
    type: Number,
    required: true,
    default: 0
  },
  ratings: {
    type: [
      {
        breakfast: {
          type: Number,
          required: true,
          min: 1,
          max: 5,
          enum: [1, 2, 3, 4, 5]
        },
        lunch: {
          type: Number,
          required: true,
          min: 1,
          max: 5,
          enum: [1, 2, 3, 4, 5]
        },
        dinner: {
          type: Number,
          required: true,
          min: 1,
          max: 5,
          enum: [1, 2, 3, 4, 5]
        },
        date: {
          type: Date,
          required: true
        },
        comment: String
      }
    ],
    required: true
  }
}, {
  timestamps: true
});

export const Mess = mongoose.model("Mess", messSchema);
