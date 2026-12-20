import mongoose, { Schema } from "mongoose";

const messMenuSchema = new Schema({
  day: {
    type: String,
    required: true,
    enum: ["Sunday", "Monday", "Tuesday", "Wednessday", "Thursday", "Friday", "Saturday"]
  },
  breakfast: {
    items: {
      type: [String],
      required: true
    },
    startTime: {
      type: Date,
      required: true
    },
    endTime: {
      type: Date,
      required: true
    }
  },
  lunch: {
    items: {
      type: [String],
      required: true
    },
    startTime: {
      type: Date,
      required: true
    },
    endTime: {
      type: Date,
      required: true
    }
  },
  dinner: {
    items: {
      type: [String],
      required: true
    },
    startTime: {
      type: Date,
      required: true
    },
    endTime: {
      type: Date,
      required: true
    }
  }
}, {
  timestamps: true
});

export const MessMenu = mongoose.model("MessMenu", messMenuSchema);
