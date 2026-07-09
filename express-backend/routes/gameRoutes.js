import express from 'express';
import { startGame, makeMove, getHistory, getLeaderboard } from '../controllers/gameController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
//private
router.post('/', authenticateToken, startGame);
router.post('/:gameId/moves', authenticateToken, makeMove);
//pubbliche
router.get('/history', getHistory);
router.get('/leaderboard', getLeaderboard);

export default router;