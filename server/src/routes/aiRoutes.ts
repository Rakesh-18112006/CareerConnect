import { Router } from 'express';
import {
  chatWithAI,
  getChatHistories,
  getChatHistoryById,
  deleteChatHistory,
} from '../controllers/aiController';
import { authenticateStudent } from '../middleware/authMiddleware';
import { aiChatLimiter } from '../middleware/rateLimiter';

const router = Router();

router.use(authenticateStudent);

router.post('/chat', aiChatLimiter, chatWithAI);
router.get('/history', getChatHistories);
router.get('/history/:id', getChatHistoryById);
router.delete('/history/:id', deleteChatHistory);

export default router;

