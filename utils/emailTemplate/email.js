import { sendEmail } from "../email/send.email.js";
import asyncHandler from 'express-async-handler';

export const verificationEmailTemplate = asyncHandler(async(email, name, otpCode) => {
  const subject = "Email Verification Code - Nomado";
  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6;">
      <h2 style="color: #333;">Email Verification</h2>
      <p>Dear ${name},</p>
      <p>Thank you for registering with Nomado! Please use the following One-Time Password (OTP) to verify your email address:</p>
      <h3 style="background-color: #f4f4f4; padding: 10px; border-radius: 5px; display: inline-block;">${otpCode}</h3>
      <p>This OTP is valid for the next 10 minutes. If you did not request this, please ignore this email.</p>
      <p>Best regards,<br/>The Nomado Team</p>
    </div>
  `;
  await sendEmail(email, subject, html);
  console.log("Verification email sent to:", email);
});

export const passwordResetEmailTemplate = asyncHandler(async(email, name, otpCode) => {
  const subject = "Email password Reset Code - Nomado";
  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6;">
      <h2 style="color: #333;">Email passwordReset</h2>
      <p>Dear ${name},</p>
      <p>Thank you for registering with Nomado! Please use the following One-Time Password (OTP) to reset your password:</p>
      <h3 style="background-color: #f4f4f4; padding: 10px; border-radius: 5px; display: inline-block;">${otpCode}</h3>
      <p>This OTP is valid for the next 10 minutes. If you did not request this, please ignore this email.</p>
      <p>Best regards,<br/>The Nomado Team</p>
    </div>
  `;
  await sendEmail(email, subject, html);
  console.log("passwordReset email sent to:", email);
});