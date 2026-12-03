import { Router } from 'express';
import {
  listarTodosLosToursController,
  suspenderTourController,
  habilitarTourController,
  listarApelacionesController,
} from '../../controllers/superadmin/tours.controller.js';
import { verificarToken, autorizarRoles } from '../../middleware/auth.middleware.js';

const router = Router();

router.use(verificarToken, autorizarRoles('superadmin'));

router.get('/tours', listarTodosLosToursController);
router.get('/tours/apelaciones', listarApelacionesController);
router.put('/tours/:idtour/suspender', suspenderTourController);
router.put('/tours/:idtour/habilitar', habilitarTourController);

export default router;
