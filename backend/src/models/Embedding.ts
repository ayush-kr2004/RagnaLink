import { Schema, model, Document } from 'mongoose';
import { IEmbedding } from './types';

export interface IEmbeddingDocument extends Document, Omit<IEmbedding, '_id'> {}

const EmbeddingSchema = new Schema<IEmbeddingDocument>({
  linkId: { type: Schema.Types.ObjectId as any, ref: 'Link', required: true, index: true },
  userId: { type: Schema.Types.ObjectId as any, ref: 'User', required: true, index: true },
  chunk: { type: String, required: true },
  embedding: { type: [Number], required: true }
});

export const EmbeddingModel = model<IEmbeddingDocument>('Embedding', EmbeddingSchema);
