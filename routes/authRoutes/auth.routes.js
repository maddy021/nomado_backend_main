import express from 'express';
import {
    registerUser,
    verifyUser,
    resendOTP,
    refreshToken,
    forgotPassword,
    resetPassword,
    loginUser
} from '../../controller/Authentication/auth.js';
import authMiddleware from '../../middleware/authMiddleware/auth.js';

const router = express.Router();

router.post('/register', registerUser);

router.post('/verify', authMiddleware, verifyUser);

router.post('/resend-otp', resendOTP);

router.post('/refresh-token', refreshToken);

router.post('/forgot-password', forgotPassword);

router.post('/reset-password', authMiddleware, resetPassword);

router.post('/login', loginUser);

export default router;