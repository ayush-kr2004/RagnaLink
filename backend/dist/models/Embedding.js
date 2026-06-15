"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmbeddingModel = void 0;
const mongoose_1 = require("mongoose");
const EmbeddingSchema = new mongoose_1.Schema({
    linkId: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Link', required: true, index: true },
    userId: { type: mongoose_1.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    chunk: { type: String, required: true },
    embedding: { type: [Number], required: true }
});
exports.EmbeddingModel = (0, mongoose_1.model)('Embedding', EmbeddingSchema);
