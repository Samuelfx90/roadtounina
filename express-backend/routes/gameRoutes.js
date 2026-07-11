import express from 'express';
import { startGame, makeMove, getHistory, getLeaderboard, getCurrentGame, getMyStats, abandonGame } from '../controllers/gameController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
//private
router.get('/current', authenticateToken, getCurrentGame);
router.get('/mystats', authenticateToken, getMyStats);
router.post('/', authenticateToken, startGame);
router.post('/:gameId/moves', authenticateToken, makeMove);
router.put('/:gameId/abandonGame', authenticateToken, abandonGame);
//pubbliche
router.get('/history', getHistory);
router.get('/leaderboard', getLeaderboard);

export default router;