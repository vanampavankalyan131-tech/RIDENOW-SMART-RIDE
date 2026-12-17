import express from 'express';
import {
  registerUser,
  loginUser,
  getUserProfile,
  updateProfile,
  topupWallet,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/me', protect, getUserProfile);
router.put('/profile', protect, updateProfile);
router.post('/wallet/topup', protect, topupWallet);

export default router;
