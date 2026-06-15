"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatModel = void 0;
const mongoose_1 = require("mongoose");
const ChatSchema = new mongoose_1.Schema({
    userId: { type: mongoose_1.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    question: { type: String, required: true },
    answer: { type: String, required: true },
    citations: [
        {
            title: { type: String, required: true },
            url: { type: String, required: true }
        }
    ],
    createdAt: { type: Date, default: Date.now }
});
exports.ChatModel = (0, mongoose_1.model)('Chat', ChatSchema);
