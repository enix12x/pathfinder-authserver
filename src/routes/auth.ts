import { Router } from 'express';
import { AuthController } from '../controllers/authController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.post('/register', AuthController.register);
router.post('/login', AuthController.login);
router.post('/logout', AuthController.logout);
router.post('/change-password', requireAuth, AuthController.changePassword);
router.post('/delete-account', requireAuth, AuthController.deleteAccount);
router.get('/verify', requireAuth, AuthController.verifyToken);

export default router;

