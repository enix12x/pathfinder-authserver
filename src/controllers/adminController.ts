import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { UserModel } from '../models/User';

export class AdminController {
  static async listUsers(req: AuthRequest, res: Response) {
    try {
      const users = await UserModel.findAll();
      res.json({
        success: true,
        users: users.map(u => ({
          id: u.id,
          email: u.email,
          isAdmin: u.isAdmin,
          isVerified: u.isVerified,
          createdAt: u.createdAt
        }))
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async promoteAdmin(req: AuthRequest, res: Response) {
    try {
      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({ error: 'User ID required' });
      }

      if (userId === req.user!.id) {
        return res.status(400).json({ error: 'Cannot modify your own admin status' });
      }

      await UserModel.updateAdminStatus(userId, true);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async demoteAdmin(req: AuthRequest, res: Response) {
    try {
      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({ error: 'User ID required' });
      }

      if (userId === req.user!.id) {
        return res.status(400).json({ error: 'Cannot modify your own admin status' });
      }

      await UserModel.updateAdminStatus(userId, false);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async verifyUser(req: AuthRequest, res: Response) {
    try {
      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({ error: 'User ID required' });
      }

      await UserModel.updateVerificationStatus(userId, true);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async unverifyUser(req: AuthRequest, res: Response) {
    try {
      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({ error: 'User ID required' });
      }

      await UserModel.updateVerificationStatus(userId, false);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async deleteUser(req: AuthRequest, res: Response) {
    try {
      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({ error: 'User ID required' });
      }

      if (userId === req.user!.id) {
        return res.status(400).json({ error: 'Cannot delete your own account' });
      }

      await UserModel.delete(userId);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}

