import { Router } from 'express';
import { iniciarSesionController } from '../controllers/login.controller.js';
import {
  registrarClienteController,
  registrarPersonalController,
  registrarAgenciaController
} from '../controllers/register.controller.js';
import { verificarToken, autorizarRoles } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/login', iniciarSesionController);
router.post('/registro-cliente', registrarClienteController);
router.post('/registro-agencia', registrarAgenciaController);
router.post(
  '/registro-personal',
  verificarToken,
  autorizarRoles('asociado', 'superadmin'),
  registrarPersonalController
);

export default router;
