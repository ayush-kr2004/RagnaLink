import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { dbService } from '../services/db.service';
import { IAuthRequest } from '../middleware/auth.middleware';

// Validation Schemas
const registerSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters long').max(30),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long')
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string()
});

export const authController = {
  register: async (req: Request, res: Response) => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors[0].message });
      }

      const { username, email, password } = parsed.data;

      // Check if user already exists
      const existingUserByEmail = await dbService.users.findOne({ email: email.toLowerCase() });
      if (existingUserByEmail) {
        return res.status(400).json({ error: 'A user with this email already exists.' });
      }

      const existingUserByUsername = await dbService.users.findOne({ username: username.toLowerCase() });
      if (existingUserByUsername) {
        return res.status(400).json({ error: 'A user with this username already exists.' });
      }

      // Hash password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      // Create user
      const user = await dbService.users.create({
        username: username.toLowerCase(),
        email: email.toLowerCase(),
        password: hashedPassword
      });

      // Generate token
      const secret = process.env.JWT_SECRET || 'local_dev_secret_second_brain_12345';
      const token = jwt.sign({ id: user._id }, secret, {
        expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as any
      });

      return res.status(201).json({
        token,
        user: {
          id: user._id,
          username: user.username,
          email: user.email
        }
      });
    } catch (error: any) {
      console.error('Registration error:', error);
      return res.status(500).json({ error: 'Server error during registration.' });
    }
  },

  login: async (req: Request, res: Response) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors[0].message });
      }

      const { email, password } = parsed.data;

      // Check user
      const user = await dbService.users.findOne({ email: email.toLowerCase() });
      if (!user) {
        return res.status(400).json({ error: 'Invalid email or password.' });
      }

      // Verify password
      const isMatch = await bcrypt.compare(password, user.password || '');
      if (!isMatch) {
        return res.status(400).json({ error: 'Invalid email or password.' });
      }

      // Generate token
      const secret = process.env.JWT_SECRET || 'local_dev_secret_second_brain_12345';
      const token = jwt.sign({ id: user._id }, secret, {
        expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as any
      });

      return res.json({
        token,
        user: {
          id: user._id,
          username: user.username,
          email: user.email
        }
      });
    } catch (error: any) {
      console.error('Login error:', error);
      return res.status(500).json({ error: 'Server error during login.' });
    }
  },

  getProfile: async (req: IAuthRequest, res: Response) => {
    try {
      if (!req.user || !req.user.id) {
        return res.status(401).json({ error: 'Unauthorized.' });
      }

      const user = await dbService.users.findById(req.user.id);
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
    } catch (error: any) {
      console.error('Profile fetch error:', error);
      return res.status(500).json({ error: 'Server error fetching profile.' });
    }
  }
};
