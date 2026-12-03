import { Router } from 'express';
import {
  comentarTour,
  obtenerReservasPorCliente,
  verificarCompraTour,
  eliminarOpinon,
} from '../../controllers/reserva/reserva.controller.js';
import {
  verificarToken,
  autorizarRoles,
  verificarPropioId,
  verificarPropioIdBody,
} from '../../middleware/auth.middleware.js';

const router = Router();

router.post(
  '/opiniones/comentar',
  verificarToken,
  autorizarRoles('cliente'),
  verificarPropioIdBody('idcliente'),
  comentarTour,
);
router.get(
  '/reservas/cliente/:idcliente',
  verificarToken,
  autorizarRoles('cliente'),
  verificarPropioId('idcliente'),
  obtenerReservasPorCliente,
);
router.delete('/opiniones/:idopinion', verificarToken, autorizarRoles('cliente'), eliminarOpinon);
router.get(
  '/opiniones/verificar-compra/:idtour/:idcliente',
  verificarToken,
  autorizarRoles('cliente', 'superadmin'),
  (req, res, next) => {
    if (req.usuario && req.usuario.rol === 'superadmin') {
      return next();
    }
    return verificarPropioId('idcliente')(req, res, next);
  },
  verificarCompraTour,
);

export default router;
