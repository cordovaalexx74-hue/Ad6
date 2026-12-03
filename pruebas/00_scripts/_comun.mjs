// Utilidades compartidas por los scripts de evidencia.
// Carga pg, bcrypt y dotenv desde el backend de TuristiQ para no instalar nada nuevo.
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
export const BACKEND =
  process.env.TURISTIQ_BACKEND ||
  path.resolve(aqui, '..', '..', 'backend');
export const RESULTADOS = path.resolve(aqui, '..', '01_resultados');

const req = createRequire(path.join(BACKEND, 'package.json'));
export const pg = req('pg');
export const bcrypt = req('bcrypt');
req('dotenv').config({ path: path.join(BACKEND, '.env'), quiet: true });

export const API = process.env.TURISTIQ_API || 'http://127.0.0.1:3000/api';

export const nuevoCliente = () =>
  new pg.Client({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT),
  });

// Cuentas de prueba (valores ficticios, solo para el entorno local de auditoría).
export const CLAVE_QA = 'QaTuristiq-2026';
export const CUENTAS = {
  clienteA: { tabla: 'cliente', correo: 'qa.cliente.a@touristiq.test', nombre: 'QA Cliente', apellido: 'A' },
  clienteB: { tabla: 'cliente', correo: 'qa.cliente.b@touristiq.test', nombre: 'QA Cliente', apellido: 'B' },
  asociado1: { tabla: 'personal', correo: 'qa.asociado1@touristiq.test', nombre: 'QA Asociado Andes', rol: 'asociado', idasociado: 1 },
  verif1: { tabla: 'personal', correo: 'qa.verif1@touristiq.test', nombre: 'QA Verificador Andes', rol: 'verificador', idasociado: 1 },
  verif2: { tabla: 'personal', correo: 'qa.verif2@touristiq.test', nombre: 'QA Verificador Galapagos', rol: 'verificador', idasociado: 2 },
};
// Reservas de prueba: tour 3 es de la agencia 1 (Andes) y tour 4 de la agencia 2 (Galápagos).
export const RESERVAS_QA = [
  { qr: 'QR-QA0000000001', idtour: 3, cupos: 1, estado: 'Pagado', cliente: 'clienteA' },
  { qr: 'QR-QA0000000002', idtour: 4, cupos: 1, estado: 'Activo', cliente: 'clienteA' },
  { qr: 'QR-QA0000000003', idtour: 4, cupos: 1, estado: 'Pagado', cliente: 'clienteA' },
  { qr: 'QR-QA0000000004', idtour: 4, cupos: 1, estado: 'Pagado', cliente: 'clienteA' },
];
