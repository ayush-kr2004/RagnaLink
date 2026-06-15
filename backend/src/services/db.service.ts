import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { IUser, ILink, IEmbedding, IChat } from '../models/types';
import { UserModel } from '../models/User';
import { LinkModel } from '../models/Link';
import { EmbeddingModel } from '../models/Embedding';
import { ChatModel } from '../models/Chat';

const DB_FILE = path.join(process.cwd(), 'db.json');

// Interface for the JSON database file structure
interface IJsonDb {
  users: IUser[];
  links: ILink[];
  embeddings: IEmbedding[];
  chats: IChat[];
}

let isMongoConnected = false;

// Default empty JSON DB state
const emptyDb: IJsonDb = {
  users: [],
  links: [],
  embeddings: [],
  chats: []
};

// JSON DB read/write helper functions
function readJsonDb(): IJsonDb {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(emptyDb, null, 2));
      return emptyDb;
    }
    const content = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(content) as IJsonDb;
  } catch (error) {
    console.error('Error reading JSON DB file:', error);
    return emptyDb;
  }
}

function writeJsonDb(data: IJsonDb) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error writing JSON DB file:', error);
  }
}

// Custom MongoDB-like query matcher for JSON database
function matches(item: any, query: any): boolean {
  for (const key in query) {
    const val = query[key];
    if (val && typeof val === 'object' && '$in' in val) {
      const arrayVal = item[key];
      const targetList = val.$in;
      if (Array.isArray(arrayVal)) {
        if (!arrayVal.some(v => targetList.includes(v))) return false;
      } else {
        if (!targetList.includes(arrayVal)) return false;
      }
    } else {
      // Direct comparison, stringify for objectId matching similarity
      const itemValStr = item[key]?.toString();
      const queryValStr = val?.toString();
      if (itemValStr !== queryValStr) return false;
    }
  }
  return true;
}

export const dbService = {
  connect: async (uri?: string) => {
    if (!uri) {
      console.log('⚠️ MONGO_URI not provided. Falling back to local JSON file-based database (db.json)');
      isMongoConnected = false;
      return false;
    }

    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      isMongoConnected = true;
      console.log('✅ Connected to MongoDB successfully.');
      return true;
    } catch (error) {
      console.error('❌ Failed to connect to MongoDB. Falling back to local JSON file-based database:', error);
      isMongoConnected = false;
      return false;
    }
  },

  isMongo: () => isMongoConnected,

  users: {
    create: async (data: Omit<IUser, '_id' | 'createdAt'>): Promise<IUser> => {
      if (isMongoConnected) {
        const doc = await UserModel.create(data);
        return doc.toObject() as unknown as IUser;
      } else {
        const db = readJsonDb();
        const newUser: IUser = {
          _id: crypto.randomUUID(),
          ...data,
          createdAt: new Date()
        };
        db.users.push(newUser);
        writeJsonDb(db);
        return newUser;
      }
    },

    findOne: async (query: Partial<IUser>): Promise<IUser | null> => {
      if (isMongoConnected) {
        const doc = await UserModel.findOne(query).lean();
        return doc as unknown as IUser | null;
      } else {
        const db = readJsonDb();
        const found = db.users.find(u => matches(u, query));
        return found || null;
      }
    },

    findById: async (id: string): Promise<IUser | null> => {
      if (isMongoConnected) {
        const doc = await UserModel.findById(id).lean();
        return doc as unknown as IUser | null;
      } else {
        const db = readJsonDb();
        const found = db.users.find(u => u._id === id);
        return found || null;
      }
    }
  },

  links: {
    create: async (data: Omit<ILink, '_id' | 'createdAt'>): Promise<ILink> => {
      if (isMongoConnected) {
        const doc = await LinkModel.create(data);
        return doc.toObject() as unknown as ILink;
      } else {
        const db = readJsonDb();
        const newLink: ILink = {
          _id: crypto.randomUUID(),
          ...data,
          createdAt: new Date()
        };
        db.links.push(newLink);
        writeJsonDb(db);
        return newLink;
      }
    },

    find: async (query: any): Promise<ILink[]> => {
      if (isMongoConnected) {
        const docs = await LinkModel.find(query).sort({ createdAt: -1 }).lean();
        return docs as unknown as ILink[];
      } else {
        const db = readJsonDb();
        return db.links
          .filter(l => matches(l, query))
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
    },

    findById: async (id: string): Promise<ILink | null> => {
      if (isMongoConnected) {
        const doc = await LinkModel.findById(id).lean();
        return doc as unknown as ILink | null;
      } else {
        const db = readJsonDb();
        const found = db.links.find(l => l._id === id);
        return found || null;
      }
    },

    findByIdAndUpdate: async (id: string, update: Partial<ILink>): Promise<ILink | null> => {
      if (isMongoConnected) {
        const doc = await LinkModel.findByIdAndUpdate(id, update, { new: true }).lean();
        return doc as unknown as ILink | null;
      } else {
        const db = readJsonDb();
        const index = db.links.findIndex(l => l._id === id);
        if (index === -1) return null;
        db.links[index] = { ...db.links[index], ...update };
        writeJsonDb(db);
        return db.links[index];
      }
    },

    findByIdAndDelete: async (id: string): Promise<boolean> => {
      if (isMongoConnected) {
        const result = await LinkModel.findByIdAndDelete(id);
        return result !== null;
      } else {
        const db = readJsonDb();
        const initialLen = db.links.length;
        db.links = db.links.filter(l => l._id !== id);
        if (db.links.length === initialLen) return false;
        // Also clean up embeddings related to the link
        db.embeddings = db.embeddings.filter(e => e.linkId !== id);
        writeJsonDb(db);
        return true;
      }
    },

    count: async (query: any): Promise<number> => {
      if (isMongoConnected) {
        return await LinkModel.countDocuments(query);
      } else {
        const db = readJsonDb();
        return db.links.filter(l => matches(l, query)).length;
      }
    }
  },

  embeddings: {
    insertMany: async (records: Omit<IEmbedding, '_id'>[]): Promise<void> => {
      if (isMongoConnected) {
        await EmbeddingModel.insertMany(records);
      } else {
        const db = readJsonDb();
        const newRecords = records.map(r => ({
          _id: crypto.randomUUID(),
          ...r
        }));
        db.embeddings.push(...newRecords);
        writeJsonDb(db);
      }
    },

    find: async (query: any): Promise<IEmbedding[]> => {
      if (isMongoConnected) {
        const docs = await EmbeddingModel.find(query).lean();
        return docs as unknown as IEmbedding[];
      } else {
        const db = readJsonDb();
        return db.embeddings.filter(e => matches(e, query));
      }
    },

    deleteMany: async (query: any): Promise<void> => {
      if (isMongoConnected) {
        await EmbeddingModel.deleteMany(query);
      } else {
        const db = readJsonDb();
        db.embeddings = db.embeddings.filter(e => !matches(e, query));
        writeJsonDb(db);
      }
    }
  },

  chats: {
    create: async (data: Omit<IChat, '_id' | 'createdAt'>): Promise<IChat> => {
      if (isMongoConnected) {
        const doc = await ChatModel.create(data);
        return doc.toObject() as unknown as IChat;
      } else {
        const db = readJsonDb();
        const newChat: IChat = {
          _id: crypto.randomUUID(),
          ...data,
          createdAt: new Date()
        };
        db.chats.push(newChat);
        writeJsonDb(db);
        return newChat;
      }
    },

    find: async (query: any): Promise<IChat[]> => {
      if (isMongoConnected) {
        const docs = await ChatModel.find(query).sort({ createdAt: 1 }).lean();
        return docs as unknown as IChat[];
      } else {
        const db = readJsonDb();
        return db.chats
          .filter(c => matches(c, query))
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      }
    }
  }
};
