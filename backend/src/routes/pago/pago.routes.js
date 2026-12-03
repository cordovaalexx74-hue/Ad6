import { Router } from 'express';
import { crearCheckoutSession, confirmarPago } from '../../controllers/pago/pago.controller.js';
import {
  estadoPaypal,
  crearOrdenPaypal,
  capturarOrdenPaypal,
  conciliarPaypal,
} from '../../controllers/pago/paypal.controller.js';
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

// SC-01 / RF-38: Pago con PayPal
router.get('/pagos/paypal/estado', estadoPaypal);
router.post(
  '/pagos/paypal/crear-orden',
  verificarToken,
  autorizarRoles('cliente'),
  verificarPropioIdBody('idcliente'),
  crearOrdenPaypal
);
router.post('/pagos/paypal/capturar', verificarToken, autorizarRoles('cliente'), capturarOrdenPaypal);
router.post(
  '/pagos/paypal/conciliar',
  verificarToken,
  autorizarRoles('cliente', 'superadmin'),
  conciliarPaypal
);

export default router;
