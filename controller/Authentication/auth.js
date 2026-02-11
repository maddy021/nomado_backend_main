import asyncHandler from "express-async-handler";
import User from "../../model/user/user.js";
import AppError from "../../utils/Error/AppError.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import {
  passwordResetEmailTemplate,
  verificationEmailTemplate,
} from "../../utils/emailTemplate/email.js";
import {
    hashToken
} from '../../utils/hashToken/token.js';

export const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    throw new AppError("Please fill all the fields", 400);
  }

  const userExists = await User.findOne({ email });
  if (userExists) {
    throw new AppError("User already exists", 400);
  }

  const user = await User.create({
    name,
    email,
    password,
    isVerified: false,
  });

  const otpcode = await user.generateOTP();
  const tempToken = await user.generateTempToken();

  await verificationEmailTemplate(email, name, otpcode);

  res.status(201).json({
    message: "User registered successfully. Please verify your email.",
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      isVerified: user.isVerified,
    },
    tempToken,
  });
});

export const verifyUser = asyncHandler(async (req, res, next) => {
  try {
    const { otpcode } = req.body;
    const userId = req.user._id;

    const user = await User.findById(userId).select("+otp");
    console.log("user", user);
    if (!user) {
      return res.status(400).json({
        message: "User not found",
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        message: "User already verified",
      });
    }

    if (user.otp !== otpcode || user.otpExpires < Date.now()) {
      return res.status(400).json({
        message: "Invalid or expired OTP code",
      });
    }

    user.isVerified = true;
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    res.status(200).json({
      message: "User verified successfully",
    });
  } catch (error) {
    console.log(error);
    throw new AppError("User registration failed", 500);
  }
});

export const resendOTP = asyncHandler(async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400);
      throw new AppError("Please provide an email",400);
    }
    const user = await User.findOne({ email });
    if (!user) {
      res.status(400);
      throw new AppError("User not found", 401);
    }
    if (user.isVerified) {
      res.status(400);
      throw new AppError("User already verified", 400);
    }
    const otpcode = await user.generateOTP();
    const tempToken = await user.generateTempToken();
    await verificationEmailTemplate(email, user.name, otpcode);
    res.status(200).json({
      message: "OTP resent successfully. Please check your email.",
      token: tempToken,
    });
  } catch (error) {
    console.log(error);
    throw new AppError("Resend OTP failed", 500);
  }
});

export const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    throw new AppError("Refresh token missing", 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
  } catch {
    throw new AppError("Invalid or expired refresh token", 403);
  }
  console.log("decoded", decoded);
  const user = await User.findById(decoded._id).select("+refreshToken");
  if (!user) {
    throw new AppError("User not found", 401);
  }

  const hashedRefreshToken = await hashToken(refreshToken);
  if (hashedRefreshToken !== user.refreshToken) {
    throw new AppError("Invalid refresh token", 403);
  }

const { accessToken, refreshToken: NewrefreshToken } = await user.generateToken();
console.log("access token",accessToken, "refresh token new", NewrefreshToken);

  user.refreshToken = crypto
    .createHash("sha256")
    .update(NewrefreshToken)
    .digest("hex");
  await user.save();

  res.status(200).json({
    accessToken,
    refreshToken: NewrefreshToken
  });
});

export const forgotPassword = asyncHandler(async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400);
      throw new AppError("Please provide an email",400);
    }
    const user = await User.findOne({ email });
    if (!user) {
      res.status(400);
      throw new AppError("User not found", 401);
    }
    const otp = await user.generateOTP();
    const tempToken = await user.generateTempToken();
    await passwordResetEmailTemplate(email, user.name, otp);
    res.status(200).json({
      message: "Password reset token generated successfully",
      resetToken: tempToken,
    });
  } catch (error) {
    console.log(error);
    throw new AppError("Forgot password failed", 500);
  }
});

export const resetPassword = asyncHandler(async (req, res, next) => {
  try {
    const { otpcode, newPassword } = req.body;
    const userId = req.user._id;
    const user = await User.findById(userId).select("+otp +otpExpires");
    if (!user) {
      res.status(401);
      throw new AppError("User not found", 401);
    }
    if (user.otp !== otpcode || user.otpExpires < Date.now()) {
      res.status(400);
      throw new AppError("Invalid or expired OTP code", 400);
    }
    user.password = newPassword;
    user.otp = undefined;
    user.otpExpires = undefined;
    user.refreshToken = null;
    await user.save();
    res.status(200).json({
      message: "Password reset successfully",
    });
  } catch (error) {
    console.log(error);
    throw new AppError("Reset password failed", 500);
  }
});

export const loginUser = asyncHandler(async (req, res, next) => {
  
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(401);
      throw new AppError("Please provide email and password", 401);
    }
    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      res.status(400);
      throw new AppError("Invalid email or password", 400);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(400);
      throw new AppError("Invalid email or password", 400);
    }
    if (!user.isVerified) {
      res.status(401);
      throw new AppError("User not verified. Please verify your email.", 401);
    }
    const { accessToken, refreshToken } = await user.generateToken();
    user.refreshToken = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    await user.save();
    console.log("refreshed saved token", user.refreshToken);
    res.status(200).json({
      message: "Login successful",
      accessToken: accessToken,
      refreshToken: refreshToken,
    });
});
