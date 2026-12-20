import mongoose, { Schema } from "mongoose";
import bcrypt from "bcrypt";

const studentSchema = new Schema({
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  regNumber: {
    type: Number,
    required: true,
    unique: true
  },
  bed: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    enum: ["A", "B"]
  },
  role: {
    type: String,
    required: true,
    default: "general",
    trim: true,
    lowercase: true,
    enum: ["general", "committee-member"]
  },
  program: {
    type: String,
    required: true,
    trim: true,
    uppercase: true
  },
  academicYear: {
    type: Number,
    required: true
  },
  branch: {
    type: String,
    required: true,
    uppercase: true
  },
  present: {
    type: Boolean,
    required: true
  },
  roomNumber: {
    type: Number,
    required: true,
    index: true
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
  },
  parentNumber: {
    type: Number,
    required: true
  },
  birthdate: Date
}, {
  timestamps: true
});

studentSchema.methods.validateAccessToken = function () {
  return jwt.sign({
    _id: this._id,
    fullName: this.fullName,
    roomNumber: this.roomNumber,
    bed: this.bed,
    regNumber: this.regNumber,
    role: this.role,
    contactNumber: this.contactNumber
  },
    process.env.ACCESS_TOKEN_SECRET,
    {
      expiresIn: process.env.ACCESS_TOKEN_EXPIRY
    }
  )
}
studentSchema.methods.validateRefershToken = function () {
  return jwt.sign({
    _id: this._id,
  },
    process.env.REFRESH_TOKEN_SECRET,
    {
      expiresIn: process.env.REFRESH_TOKEN_EXPIRY
    }
  )
}

studentSchema.pre("save", async function (next) {

  if (!this.isModified("password")) return next();

  this.password = bcrypt.hash(this.password, 10);
  next()

})

export const Student = mongoose.model("Student", studentSchema);
