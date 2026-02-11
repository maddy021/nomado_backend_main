import express from 'express';
import {
  createChat,
  sendMessage,
  getChatMessages,
  getUserChats,
  updateChatContext,
  generateChatItinerary,
} from '../../controller/chat/chat.js';
import authMiddleware from '../../middleware/authMiddleware/auth.js';

const router = express.Router();

router.post('/', authMiddleware, createChat);

router.post('/send/messages',authMiddleware, sendMessage);

router.get('/get/messages/:chatId',authMiddleware, getChatMessages);

router.get('/user/chat',authMiddleware, getUserChats);

router.put('/:chatId/context',authMiddleware, updateChatContext);

router.post('/:chatId/itinerary',authMiddleware, generateChatItinerary);

export default router;