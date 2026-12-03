import { Router } from 'express';
import { crearCheckoutSession, confirmarPago } from '../../controllers/pago/pago.controller.js';
import { verificarToken, autorizarRoles, verificarPropioIdBody } from '../../middleware/auth.middleware.js';

const router = Router();

router.post(
  '/pagos/crear-checkout',
  verificarToken,
  autorizarRoles('cliente'),
  verificarPropioIdBody('idcliente'),
  crearCheckoutSession
);
router.post('/pagos/confirmar', verificarToken, autorizarRoles('cliente'), confirmarPago);

export default router;
