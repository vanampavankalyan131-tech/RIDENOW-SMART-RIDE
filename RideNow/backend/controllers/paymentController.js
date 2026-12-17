import Payment from '../models/Payment.js';

export const getMyPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({ user: req.user._id }).sort({
      createdAt: -1,
    });
    res.json({ success: true, data: payments });
  } catch (error) {
    next(error);
  }
};
