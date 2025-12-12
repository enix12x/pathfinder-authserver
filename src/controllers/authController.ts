import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { loadConfig } from '../config';
import { UserModel } from '../models/User';
import { AuthRequest } from '../middleware/auth';

export class AuthController {
  static async register(req: Request, res: Response) {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password required' });
      }

      const config = loadConfig();

      // Check email domain whitelist
      if (config.email.checkDomain) {
        const emailDomain = email.split('@')[1]?.toLowerCase();
        if (!config.email.whitelist.includes(emailDomain)) {
          return res.status(400).json({ error: 'Email domain not allowed' });
        }
      }

      // Check if user exists
      const existingUser = await UserModel.findByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: 'User already exists' });
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);

      // Create user
      const user = await UserModel.create(email, passwordHash);

      // Only generate token and set cookie if user is verified
      // If verification is required and user is not verified, don't log them in
      if (user.isVerified || !config.registration.requireAdminVerification) {
        // Generate token
        const token = jwt.sign(
          { userId: user.id },
          config.server.apiSecret,
          { expiresIn: '7d' }
        );

        res.cookie('token', token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          maxAge: 7 * 24 * 60 * 60 * 1000
        });

        res.json({
          success: true,
          user: {
            id: user.id,
            email: user.email,
            isAdmin: user.isAdmin,
            isVerified: user.isVerified
          }
        });
      } else {
        // User registered but needs verification - don't log them in
        res.json({
          success: true,
          user: {
            id: user.id,
            email: user.email,
            isAdmin: user.isAdmin,
            isVerified: user.isVerified
          },
          requiresVerification: true
        });
      }
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password required' });
      }

      const user = await UserModel.findByEmail(email);
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const config = loadConfig();

      // Check verification requirement
      if (config.registration.requireAdminVerification && !user.isVerified) {
        return res.status(403).json({ error: 'Account pending verification' });
      }

      // Verify password
      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Generate token
      const token = jwt.sign(
        { userId: user.id },
        config.server.apiSecret,
        { expiresIn: '7d' }
      );

      res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      res.json({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          isAdmin: user.isAdmin,
          isVerified: user.isVerified
        }
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async logout(req: Request, res: Response) {
    res.clearCookie('token');
    res.json({ success: true });
  }

  static async changePassword(req: AuthRequest, res: Response) {
    try {
      const { currentPassword, newPassword } = req.body;
      
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: 'Current and new password required' });
      }

      const user = await UserModel.findById(req.user!.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Verify current password
      const valid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid current password' });
      }

      // Hash new password
      const passwordHash = await bcrypt.hash(newPassword, 10);
      await UserModel.updatePassword(user.id, passwordHash);

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async deleteAccount(req: AuthRequest, res: Response) {
    try {
      await UserModel.delete(req.user!.id);
      res.clearCookie('token');
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async verifyToken(req: AuthRequest, res: Response) {
    try {
      const user = await UserModel.findById(req.user!.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          isAdmin: user.isAdmin,
          isVerified: user.isVerified
        }
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}

