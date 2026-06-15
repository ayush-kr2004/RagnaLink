import { Schema, model, Document } from 'mongoose';
import { IChat } from './types';

export interface IChatDocument extends Document, Omit<IChat, '_id'> {}

const ChatSchema = new Schema<IChatDocument>({
  userId: { type: Schema.Types.ObjectId as any, ref: 'User', required: true, index: true },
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

export const ChatModel = model<IChatDocument>('Chat', ChatSchema);
