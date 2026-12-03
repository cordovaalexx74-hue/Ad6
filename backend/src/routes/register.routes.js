import { Router } from 'express';
import {
  registrarClienteController,
  registrarAgenciaController,
  actualizarPerfilClienteController,
} from '../controllers/register.controller.js';
import { verificarToken, autorizarRoles, verificarPropioId } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/registro-cliente', registrarClienteController);
router.post('/registro-agencia', registrarAgenciaController);
router.put(
  '/cliente/:idcliente',
  verificarToken,
  autorizarRoles('cliente'),
  verificarPropioId('idcliente'),
  actualizarPerfilClienteController
);

export default router;
