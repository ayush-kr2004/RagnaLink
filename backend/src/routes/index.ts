import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { linkController } from '../controllers/link.controller';
import { chatController } from '../controllers/chat.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// Authentication routes
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.get('/auth/profile', authMiddleware as any, authController.getProfile as any);

// Link storage routes
router.post('/links', authMiddleware as any, linkController.createLink as any);
router.get('/links', authMiddleware as any, linkController.getLinks as any);
router.get('/links/:id', authMiddleware as any, linkController.getLinkById as any);
router.put('/links/:id', authMiddleware as any, linkController.updateLink as any);
router.delete('/links/:id', authMiddleware as any, linkController.deleteLink as any);
router.get('/links/:id/recommendations', authMiddleware as any, linkController.getRecommendations as any);

// Dashboard routes
router.get('/dashboard/stats', authMiddleware as any, linkController.getDashboardStats as any);

// Chat & RAG routes
router.post('/chat', authMiddleware as any, chatController.askQuestion as any);
router.get('/chat/history', authMiddleware as any, chatController.getChats as any);

// Public shareable routes (No auth required)
router.get('/public/profile/:username', linkController.getPublicProfile as any);
router.post('/public/profile/:username/chat', chatController.askPublicQuestion as any);

export default router;
