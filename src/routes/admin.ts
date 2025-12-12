import { Router } from 'express';
import { AdminController } from '../controllers/adminController';
import { requireAdmin } from '../middleware/auth';

const router = Router();

router.use(requireAdmin);

router.get('/users', AdminController.listUsers);
router.post('/users/promote', AdminController.promoteAdmin);
router.post('/users/demote', AdminController.demoteAdmin);
router.post('/users/verify', AdminController.verifyUser);
router.post('/users/unverify', AdminController.unverifyUser);
router.post('/users/delete', AdminController.deleteUser);

export default router;

