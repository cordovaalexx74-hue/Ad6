import { Router } from 'express';
import {
  listarSolicitudes,
  aceptarSolicitud,
  rechazarSolicitud,
} from '../../controllers/superadmin/solicitudes.controller.js';
import { verificarToken, autorizarRoles } from '../../middleware/auth.middleware.js';

const router = Router();

router.use(verificarToken, autorizarRoles('superadmin'));

router.get('/solicitudes', listarSolicitudes);
router.put('/solicitudes/aprobar/:idasociado', aceptarSolicitud);
router.delete('/solicitudes/rechazar/:idasociado', rechazarSolicitud);

export default router;
