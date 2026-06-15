"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const link_controller_1 = require("../controllers/link.controller");
const chat_controller_1 = require("../controllers/chat.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const router = (0, express_1.Router)();
// Authentication routes
router.post('/auth/register', auth_controller_1.authController.register);
router.post('/auth/login', auth_controller_1.authController.login);
router.get('/auth/profile', auth_middleware_1.authMiddleware, auth_controller_1.authController.getProfile);
// Link storage routes
router.post('/links', auth_middleware_1.authMiddleware, link_controller_1.linkController.createLink);
router.get('/links', auth_middleware_1.authMiddleware, link_controller_1.linkController.getLinks);
router.get('/links/:id', auth_middleware_1.authMiddleware, link_controller_1.linkController.getLinkById);
router.put('/links/:id', auth_middleware_1.authMiddleware, link_controller_1.linkController.updateLink);
router.delete('/links/:id', auth_middleware_1.authMiddleware, link_controller_1.linkController.deleteLink);
router.get('/links/:id/recommendations', auth_middleware_1.authMiddleware, link_controller_1.linkController.getRecommendations);
// Dashboard routes
router.get('/dashboard/stats', auth_middleware_1.authMiddleware, link_controller_1.linkController.getDashboardStats);
// Chat & RAG routes
router.post('/chat', auth_middleware_1.authMiddleware, chat_controller_1.chatController.askQuestion);
router.get('/chat/history', auth_middleware_1.authMiddleware, chat_controller_1.chatController.getChats);
// Public shareable routes (No auth required)
router.get('/public/profile/:username', link_controller_1.linkController.getPublicProfile);
router.post('/public/profile/:username/chat', chat_controller_1.chatController.askPublicQuestion);
exports.default = router;
