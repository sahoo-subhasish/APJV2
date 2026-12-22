import mongoose, { Schema } from "mongoose";

const adminSchema = new Schema({
  adminName: {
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
  referenceToken: {
    type: String,
  },
  contactNumber: {
    type: String,
    required: true,
    unique: true
  }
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

adminSchema.methods.isPasswordCorrect = async function(password) {
  return bcrypt.compare(this.password, password);
}

adminSchema.pre("save", async function () {

  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, 10);

})

export const Admin = mongoose.model("Admin", adminSchema);
