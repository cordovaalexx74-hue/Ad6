// Auditoría física: calcula la huella SHA-256 de los 10 archivos del inventario
// de la auditoría en una versión etiquetada y la compara con la registrada.
// Uso: node gestion-configuracion/verificar_huella.mjs v1.0.0
import { execFileSync } from 'child_process';
import crypto from 'crypto';

const REGISTRADA = {
  'v1.0.0': '74842153363f82b6c2c48355231a57227a1f60364bdbb73d82d8d2b7f6e56375',
  'v1.1.0': '6d74f65589569bf41109fb09a69de5e12251e1886ce0f6991ef5bd206bbf1b77',
  'v1.1.1': 'f52453609fd26590d085cef265ebb4f1a66f67b6db2cc73dc7ab850e6b7a807f',
};

const INVENTARIO = [
  'backend/src/controllers/pago/pago.controller.js',
  'backend/src/repositories/pago/pago.repository.js',
  'backend/src/routes/pago/pago.routes.js',
  'backend/src/middleware/auth.middleware.js',
  'backend/src/routes/reserva/reserva.routes.js',
  'backend/src/controllers/verificador.controller.js',
  'backend/src/repositories/verificador.repository.js',
  'backend/src/routes/verificador.routes.js',
  'src/app/components/pago-reserva/pago-reserva.ts',
  'src/app/components/pago-reserva/pago-reserva.html',
];

const version = process.argv[2] || 'v1.0.0';
const hash = crypto.createHash('sha256');
for (const archivo of INVENTARIO) {
  hash.update(execFileSync('git', ['show', `${version}:${archivo}`]));
}
const calculada = hash.digest('hex');

console.log(`Versión:    ${version}`);
console.log(`Calculada:  ${calculada}`);
if (REGISTRADA[version]) {
  console.log(`Registrada: ${REGISTRADA[version]}`);
  console.log(calculada === REGISTRADA[version] ? 'Resultado:  COINCIDE' : 'Resultado:  NO COINCIDE');
  process.exitCode = calculada === REGISTRADA[version] ? 0 : 1;
}
