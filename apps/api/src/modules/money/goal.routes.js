import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { Goal } from '../../models/goal.model.js';

const router = Router();
router.use(requireAuth);

// List all goals for the logged-in user
router.get('/', async (req, res, next) => {
  try {
    const items = await Goal.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// Create a new goal
router.post('/', async (req, res, next) => {
  try {
    const { name, targetAmount, savedAmount = 0, deadline, color } = req.body;
    const userId = req.user.id || req.user._id || req.user.userId;
    const goal = await Goal.create({
      userId,
      name,
      targetAmount,
      savedAmount,
      deadline: deadline || null,
      color: color || '#10b981',
    });
    res.status(201).json(goal);
  } catch (err) {
    next(err);
  }
});

// Add a contribution to a goal
router.post('/:id/contribute', async (req, res, next) => {
  try {
    const amount = Number(req.body?.amount);
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Valid contribution amount is required' });
    }
    const goal = await Goal.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $inc: { savedAmount: amount } },
      { new: true }
    );
    if (!goal) return res.status(404).json({ message: 'Goal not found' });
    res.json(goal);
  } catch (err) {
    next(err);
  }
});

// Delete a goal
router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await Goal.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!deleted) return res.status(404).json({ message: 'Goal not found' });
    res.json({ message: 'Goal deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;