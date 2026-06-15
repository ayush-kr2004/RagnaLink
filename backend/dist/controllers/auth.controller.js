"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authController = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const zod_1 = require("zod");
const db_service_1 = require("../services/db.service");
// Validation Schemas
const registerSchema = zod_1.z.object({
    username: zod_1.z.string().min(3, 'Username must be at least 3 characters long').max(30),
    email: zod_1.z.string().email('Invalid email address'),
    password: zod_1.z.string().min(6, 'Password must be at least 6 characters long')
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email('Invalid email address'),
    password: zod_1.z.string()
});
exports.authController = {
    register: async (req, res) => {
        try {
            const parsed = registerSchema.safeParse(req.body);
            if (!parsed.success) {
                return res.status(400).json({ error: parsed.error.errors[0].message });
            }
            const { username, email, password } = parsed.data;
            // Check if user already exists
            const existingUserByEmail = await db_service_1.dbService.users.findOne({ email: email.toLowerCase() });
            if (existingUserByEmail) {
                return res.status(400).json({ error: 'A user with this email already exists.' });
            }
            const existingUserByUsername = await db_service_1.dbService.users.findOne({ username: username.toLowerCase() });
            if (existingUserByUsername) {
                return res.status(400).json({ error: 'A user with this username already exists.' });
            }
            // Hash password
            const salt = await bcryptjs_1.default.genSalt(10);
            const hashedPassword = await bcryptjs_1.default.hash(password, salt);
            // Create user
            const user = await db_service_1.dbService.users.create({
                username: username.toLowerCase(),
                email: email.toLowerCase(),
                password: hashedPassword
            });
            // Generate token
            const secret = process.env.JWT_SECRET || 'local_dev_secret_second_brain_12345';
            const token = jsonwebtoken_1.default.sign({ id: user._id }, secret, {
                expiresIn: (process.env.JWT_EXPIRES_IN || '7d')
            });
            return res.status(201).json({
                token,
                user: {
                    id: user._id,
                    username: user.username,
                    email: user.email
                }
            });
        }
        catch (error) {
            console.error('Registration error:', error);
            return res.status(500).json({ error: 'Server error during registration.' });
        }
    },
    login: async (req, res) => {
        try {
            const parsed = loginSchema.safeParse(req.body);
            if (!parsed.success) {
                return res.status(400).json({ error: parsed.error.errors[0].message });
            }
            const { email, password } = parsed.data;
            // Check user
            const user = await db_service_1.dbService.users.findOne({ email: email.toLowerCase() });
            if (!user) {
                return res.status(400).json({ error: 'Invalid email or password.' });
            }
            // Verify password
            const isMatch = await bcryptjs_1.default.compare(password, user.password || '');
            if (!isMatch) {
                return res.status(400).json({ error: 'Invalid email or password.' });
            }
            // Generate token
            const secret = process.env.JWT_SECRET || 'local_dev_secret_second_brain_12345';
            const token = jsonwebtoken_1.default.sign({ id: user._id }, secret, {
                expiresIn: (process.env.JWT_EXPIRES_IN || '7d')
            });
            return res.json({
                token,
                user: {
                    id: user._id,
                    username: user.username,
                    email: user.email
                }
            });
        }
        catch (error) {
            console.error('Login error:', error);
            return res.status(500).json({ error: 'Server error during login.' });
        }
    },
    getProfile: async (req, res) => {
        try {
            if (!req.user || !req.user.id) {
                return res.status(401).json({ error: 'Unauthorized.' });
            }
            const user = await db_service_1.dbService.users.findById(req.user.id);
            if (!user) {
                return res.status(404).json({ error: 'User not found.' });
            }
            return res.json({
                user: {
                    id: user._id,
                    username: user.username,
                    email: user.email,
                    createdAt: user.createdAt
                }
            });
        }
        catch (error) {
            console.error('Profile fetch error:', error);
            return res.status(500).json({ error: 'Server error fetching profile.' });
        }
    }
};
