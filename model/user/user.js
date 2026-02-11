import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

const jwtsecret = process.env.JWT_SECRET;
const refreshSecret = process.env.REFRESH_TOKEN_SECRET;
const saltRounds = 10;
const UserSchema = new mongoose.Schema({
  name: {
    type: String,
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [/.+\@.+\..+/, "Please fill a valid email address"],
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
    select: false,
  },
  otp: {
    type: String,
    select: false,
  },

  otpExpires: {
    type: Date,
  },

  isVerified: {
    type: Boolean,
    default: false,
  },
  refreshToken: {
    type: String,
    select: false,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

UserSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(saltRounds);
  this.password = await bcrypt.hash(this.password, salt);
});

UserSchema.methods.comparePassword = async function (Enteredpassword) {
  return await bcrypt.compare(Enteredpassword, this.password);
};

UserSchema.methods.generateToken = async function () {
  const accessToken = jwt.sign(
    {
      _id: this._id,
      name: this.name,
      email: this.email,
      status: this.status,
    },
    jwtsecret,
    {
      expiresIn: "1d",
    }
  );

  const refreshToken = jwt.sign({ _id: this._id }, refreshSecret, {
    expiresIn: "15d",
  });

  return { accessToken, refreshToken };
};

UserSchema.methods.generateOTP = async function () {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.otp = otp;
  this.otpExpires = Date.now() + 10 * 60 * 1000;
  await this.save();
  return otp;
};

UserSchema.methods.generateTempToken = async function () {
  const tempToken = jwt.sign(
    {
      _id: this._id,
      email: this.email,
    },
    jwtsecret,
    { expiresIn: "10m" }
  );
  return tempToken;
};

const User = mongoose.model("User", UserSchema);
export default User;