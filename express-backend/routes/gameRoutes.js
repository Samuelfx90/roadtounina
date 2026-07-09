import express from 'express';
import { startGame, makeMove, getHistory, getLeaderboard } from '../controllers/gameController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();
//private
router.post('/games', authenticateToken, startGame);
router.post('/games/:gameId/moves', authenticateToken, makeMove);
//pubbliche
router.get('/games/history', getHistory);
router.get('/games/leaderboard', getLeaderboard);

export default router;