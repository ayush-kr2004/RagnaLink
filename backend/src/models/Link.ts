import { Schema, model, Document, Types } from 'mongoose';
import { ILink } from './types';

export interface ILinkDocument extends Document, Omit<ILink, '_id'> {}

const LinkSchema = new Schema<ILinkDocument>({
  userId: { type: Schema.Types.ObjectId as any, ref: 'User', required: true, index: true },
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

export const LinkModel = model<ILinkDocument>('Link', LinkSchema);
