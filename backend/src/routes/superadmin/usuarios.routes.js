import { Router } from 'express';
import { listarUsuarios, eliminarUsuario } from '../../controllers/superadmin/usuarios.controller.js';
import { verificarToken, autorizarRoles } from '../../middleware/auth.middleware.js';

const router = Router();

router.use(verificarToken, autorizarRoles('superadmin'));

router.get('/usuarios', listarUsuarios);
router.delete('/usuarios/:idusuario', eliminarUsuario);

export default router;
