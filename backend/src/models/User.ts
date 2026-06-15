import { Schema, model, Document } from 'mongoose';
import { IUser } from './types';

export interface IUserDocument extends Document, Omit<IUser, '_id'> {}

const UserSchema = new Schema<IUserDocument>({
  username: { type: String, required: true, unique: true, index: true },
  email: { type: String, required: true, unique: true, index: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

export const UserModel = model<IUserDocument>('User', UserSchema);
