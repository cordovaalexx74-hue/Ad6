import { Router } from 'express';
import { listarReportes } from '../../controllers/superadmin/reportes.controller.js';
import { verificarToken, autorizarRoles } from '../../middleware/auth.middleware.js';

const router = Router();

router.use(verificarToken, autorizarRoles('superadmin'));

router.get('/reportes', listarReportes);

export default router;
