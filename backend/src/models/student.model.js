import mongoose, { Schema } from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken"

const studentSchema = new Schema({
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  regNumber: {
    type: String,
    required: true,
    unique: true
  },
  bed: {
    type: String,
    required: true,
    uppercase: true,
    enum: ["A", "B"]
  },
  role: {
    type: String,
    required: true,
    default: "general",
    trim: true,
    lowercase: true,
    enum: ["general", "committee-member", "general-secretary"]
  },
  committeeSubjects: {
    type: [String],
    default: [],
    enum: [
      "electricity",
      "mess",
      "antiragging",
      "plumbing",
      "hygiene",
      "sports",
      "cultural",
      "antidrug"
    ]
  },
  program: {
    type: String,
    required: true,
    trim: true,
    uppercase: true
  },
  academicYear: {
    type: String,
    required: true
  },
  branch: {
    type: String,
    required: true,
    uppercase: true
  },
  present: {
    type: Boolean,
    default: true,
    required: true
  },
  roomNumber: {
    type: String,
    required: true,
    index: true
  },
  password: {
    type: String,
    required: true
  },
  refreshToken: {
    type: String,
  },
  contactNumber: {
    type: String,
    required: true,
    unique: true
  },
  parentNumber: {
    type: String,
    required: true
  },
  fcmToken: {
    type: String,
    default: null
  },
  lastSeenNoticeAt: {
    type: Date,
    default: null
  },
  readNoticeIds: [
    {
      type: Schema.Types.ObjectId,
      ref: "Notice"
    }
  ],
  birthdate: Date
}, {
  timestamps: true
});

studentSchema.methods.generateAccessToken = function () {
  return jwt.sign({
    _id: this._id,
    fullName: this.fullName,
    roomNumber: this.roomNumber,
    bed: this.bed,
    regNumber: this.regNumber,
    role: this.role,
    contactNumber: this.contactNumber,
    birthdate : this.birthdate
  },
    process.env.ACCESS_TOKEN_SECRET,
    {
      expiresIn: process.env.ACCESS_TOKEN_EXPIRY
    }
  )
}
studentSchema.methods.generateRefreshToken = function () {
  return jwt.sign({
    _id: this._id,
  },
    process.env.REFRESH_TOKEN_SECRET,
    {
      expiresIn: process.env.REFRESH_TOKEN_EXPIRY
    }
  )
}

studentSchema.methods.isPasswordCorrect = async function (password) {
  return bcrypt.compare(password, this.password)
}

studentSchema.pre("save", async function () {

  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, 10);

})

export const Student = mongoose.model("Student", studentSchema);
