import mongoose, { Schema } from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken"
import { Student } from "./student.model.js";

const adminSchema = new Schema({
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  role: {
    type: String,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  refreshToken: {
    type: String,
  },
  fcmToken: {
    type: String,
    default: null
  },
  contactNumber: {
    type: String,
    required: true,
    unique: true
  },
  concerns:
    [
      {
        concernId: {
          type: Schema.Types.ObjectId,
          ref: "Concern",
          required: true
        },

        forwardedBy: {
          type: Schema.Types.ObjectId,
          ref: "Student",
          required: true
        }
      }
    ]
}, {
  timestamps: true
});

adminSchema.methods.generateAccessToken = function () {
  return jwt.sign({
    _id: this._id,
    fullName: this.fullName,
    role: this.role,
    contactNumber: this.contactNumber
  },
    process.env.ACCESS_TOKEN_SECRET,
    {
      expiresIn: process.env.ACCESS_TOKEN_EXPIRY
    }
  )
}

adminSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, 10);

})

adminSchema.methods.generateRefreshToken = function () {
  return jwt.sign({
    _id: this._id,
  },
    process.env.REFRESH_TOKEN_SECRET,
    {
      expiresIn: process.env.REFRESH_TOKEN_EXPIRY
    }
  )
}

adminSchema.methods.isPasswordCorrect = async function (password) {
  return bcrypt.compare(password, this.password)
}


export const Admin = mongoose.model("Admin", adminSchema);
