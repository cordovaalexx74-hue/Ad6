import { Router } from 'express';
import {
  obtenerToursController,
  obtenerTourPorIdController,
  apelarTourController,
} from '../controllers/tour.controller.js';
import { verificarToken, autorizarRoles } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/tours', obtenerToursController);
router.get('/tours/:id', obtenerTourPorIdController);

router.put('/tours/:id/apelar', verificarToken, autorizarRoles('asociado'), apelarTourController);

export default router;
