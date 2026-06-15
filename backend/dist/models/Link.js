"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LinkModel = void 0;
const mongoose_1 = require("mongoose");
const LinkSchema = new mongoose_1.Schema({
    userId: { type: mongoose_1.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    url: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    category: { type: String, required: true, index: true },
    tags: { type: [String], default: [] },
    content: { type: String, default: '' },
    summary: { type: String, default: '' },
    detailedSummary: { type: String, default: '' },
    keyTakeaways: { type: [String], default: [] },
    isPublic: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
});
exports.LinkModel = (0, mongoose_1.model)('Link', LinkSchema);
