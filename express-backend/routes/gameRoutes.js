import express from 'express';
import { startGame, makeMove, getHistory, getLeaderboard, getCurrentGame } from '../controllers/gameController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
//private
router.get('/current', authenticateToken, getCurrentGame);
router.post('/', authenticateToken, startGame);
router.post('/:gameId/moves', authenticateToken, makeMove);
//pubbliche
router.get('/history', getHistory);
router.get('/leaderboard', getLeaderboard);

export default router;