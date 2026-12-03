import { Router } from 'express';
import {
  obtenerToursPorAgencia,
  obtenerPasajerosPorTour,
  registrarAsistencia,
  registrarAsistenciaPorQr,
} from '../controllers/verificador.controller.js';
import { verificarToken, autorizarRoles, verificarPropiaAgencia } from '../middleware/auth.middleware.js';

const router = Router();

router.use('/verificador', verificarToken, autorizarRoles('verificador', 'asociado', 'superadmin'));

router.get(
  '/verificador/tours/agencia/:idasociado',
  verificarPropiaAgencia('idasociado'),
  obtenerToursPorAgencia,
);
router.get('/verificador/reservas/tour/:idtour', obtenerPasajerosPorTour);
router.put('/verificador/reservas/checkin/:idreserva', registrarAsistencia);
router.put('/verificador/reservas/checkin-qr', registrarAsistenciaPorQr);

export default router;
