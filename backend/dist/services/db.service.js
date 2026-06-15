"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.dbService = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const crypto_1 = __importDefault(require("crypto"));
const User_1 = require("../models/User");
const Link_1 = require("../models/Link");
const Embedding_1 = require("../models/Embedding");
const Chat_1 = require("../models/Chat");
const DB_FILE = path_1.default.join(process.cwd(), 'db.json');
let isMongoConnected = false;
// Default empty JSON DB state
const emptyDb = {
    users: [],
    links: [],
    embeddings: [],
    chats: []
};
// JSON DB read/write helper functions
function readJsonDb() {
    try {
        if (!fs_1.default.existsSync(DB_FILE)) {
            fs_1.default.writeFileSync(DB_FILE, JSON.stringify(emptyDb, null, 2));
            return emptyDb;
        }
        const content = fs_1.default.readFileSync(DB_FILE, 'utf-8');
        return JSON.parse(content);
    }
    catch (error) {
        console.error('Error reading JSON DB file:', error);
        return emptyDb;
    }
}
function writeJsonDb(data) {
    try {
        fs_1.default.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
    }
    catch (error) {
        console.error('Error writing JSON DB file:', error);
    }
}
// Custom MongoDB-like query matcher for JSON database
function matches(item, query) {
    for (const key in query) {
        const val = query[key];
        if (val && typeof val === 'object' && '$in' in val) {
            const arrayVal = item[key];
            const targetList = val.$in;
            if (Array.isArray(arrayVal)) {
                if (!arrayVal.some(v => targetList.includes(v)))
                    return false;
            }
            else {
                if (!targetList.includes(arrayVal))
                    return false;
            }
        }
        else {
            // Direct comparison, stringify for objectId matching similarity
            const itemValStr = item[key]?.toString();
            const queryValStr = val?.toString();
            if (itemValStr !== queryValStr)
                return false;
        }
    }
    return true;
}
exports.dbService = {
    connect: async (uri) => {
        if (!uri) {
            console.log('⚠️ MONGO_URI not provided. Falling back to local JSON file-based database (db.json)');
            isMongoConnected = false;
            return false;
        }
        try {
            await mongoose_1.default.connect(uri, { serverSelectionTimeoutMS: 5000 });
            isMongoConnected = true;
            console.log('✅ Connected to MongoDB successfully.');
            return true;
        }
        catch (error) {
            console.error('❌ Failed to connect to MongoDB. Falling back to local JSON file-based database:', error);
            isMongoConnected = false;
            return false;
        }
    },
    isMongo: () => isMongoConnected,
    users: {
        create: async (data) => {
            if (isMongoConnected) {
                const doc = await User_1.UserModel.create(data);
                return doc.toObject();
            }
            else {
                const db = readJsonDb();
                const newUser = {
                    _id: crypto_1.default.randomUUID(),
                    ...data,
                    createdAt: new Date()
                };
                db.users.push(newUser);
                writeJsonDb(db);
                return newUser;
            }
        },
        findOne: async (query) => {
            if (isMongoConnected) {
                const doc = await User_1.UserModel.findOne(query).lean();
                return doc;
            }
            else {
                const db = readJsonDb();
                const found = db.users.find(u => matches(u, query));
                return found || null;
            }
        },
        findById: async (id) => {
            if (isMongoConnected) {
                const doc = await User_1.UserModel.findById(id).lean();
                return doc;
            }
            else {
                const db = readJsonDb();
                const found = db.users.find(u => u._id === id);
                return found || null;
            }
        }
    },
    links: {
        create: async (data) => {
            if (isMongoConnected) {
                const doc = await Link_1.LinkModel.create(data);
                return doc.toObject();
            }
            else {
                const db = readJsonDb();
                const newLink = {
                    _id: crypto_1.default.randomUUID(),
                    ...data,
                    createdAt: new Date()
                };
                db.links.push(newLink);
                writeJsonDb(db);
                return newLink;
            }
        },
        find: async (query) => {
            if (isMongoConnected) {
                const docs = await Link_1.LinkModel.find(query).sort({ createdAt: -1 }).lean();
                return docs;
            }
            else {
                const db = readJsonDb();
                return db.links
                    .filter(l => matches(l, query))
                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            }
        },
        findById: async (id) => {
            if (isMongoConnected) {
                const doc = await Link_1.LinkModel.findById(id).lean();
                return doc;
            }
            else {
                const db = readJsonDb();
                const found = db.links.find(l => l._id === id);
                return found || null;
            }
        },
        findByIdAndUpdate: async (id, update) => {
            if (isMongoConnected) {
                const doc = await Link_1.LinkModel.findByIdAndUpdate(id, update, { new: true }).lean();
                return doc;
            }
            else {
                const db = readJsonDb();
                const index = db.links.findIndex(l => l._id === id);
                if (index === -1)
                    return null;
                db.links[index] = { ...db.links[index], ...update };
                writeJsonDb(db);
                return db.links[index];
            }
        },
        findByIdAndDelete: async (id) => {
            if (isMongoConnected) {
                const result = await Link_1.LinkModel.findByIdAndDelete(id);
                return result !== null;
            }
            else {
                const db = readJsonDb();
                const initialLen = db.links.length;
                db.links = db.links.filter(l => l._id !== id);
                if (db.links.length === initialLen)
                    return false;
                // Also clean up embeddings related to the link
                db.embeddings = db.embeddings.filter(e => e.linkId !== id);
                writeJsonDb(db);
                return true;
            }
        },
        count: async (query) => {
            if (isMongoConnected) {
                return await Link_1.LinkModel.countDocuments(query);
            }
            else {
                const db = readJsonDb();
                return db.links.filter(l => matches(l, query)).length;
            }
        }
    },
    embeddings: {
        insertMany: async (records) => {
            if (isMongoConnected) {
                await Embedding_1.EmbeddingModel.insertMany(records);
            }
            else {
                const db = readJsonDb();
                const newRecords = records.map(r => ({
                    _id: crypto_1.default.randomUUID(),
                    ...r
                }));
                db.embeddings.push(...newRecords);
                writeJsonDb(db);
            }
        },
        find: async (query) => {
            if (isMongoConnected) {
                const docs = await Embedding_1.EmbeddingModel.find(query).lean();
                return docs;
            }
            else {
                const db = readJsonDb();
                return db.embeddings.filter(e => matches(e, query));
            }
        },
        deleteMany: async (query) => {
            if (isMongoConnected) {
                await Embedding_1.EmbeddingModel.deleteMany(query);
            }
            else {
                const db = readJsonDb();
                db.embeddings = db.embeddings.filter(e => !matches(e, query));
                writeJsonDb(db);
            }
        }
    },
    chats: {
        create: async (data) => {
            if (isMongoConnected) {
                const doc = await Chat_1.ChatModel.create(data);
                return doc.toObject();
            }
            else {
                const db = readJsonDb();
                const newChat = {
                    _id: crypto_1.default.randomUUID(),
                    ...data,
                    createdAt: new Date()
                };
                db.chats.push(newChat);
                writeJsonDb(db);
                return newChat;
            }
        },
        find: async (query) => {
            if (isMongoConnected) {
                const docs = await Chat_1.ChatModel.find(query).sort({ createdAt: 1 }).lean();
                return docs;
            }
            else {
                const db = readJsonDb();
                return db.chats
                    .filter(c => matches(c, query))
                    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
            }
        }
    }
};
