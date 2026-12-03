import { obtenerReportesRepo } from '../../repositories/superadmin/reportes.repository.js';

export const listarReportes = async (req, res) => {
  try {
    const reporte = await obtenerReportesRepo();
    res.json(reporte);
  } catch (error) {
    res.status(500).json({ message: "Error interno al generar el reporte" });
  }
};
