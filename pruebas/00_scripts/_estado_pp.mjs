// Consulta el estado en PayPal de las órdenes guardadas en np_estado.json (apoyo de np_pruebas.mjs)
import fs from 'fs';
import './_comun.mjs';
const e = JSON.parse(fs.readFileSync('../01_resultados/np_estado.json', 'utf8'));
const b = Buffer.from(process.env.PAYPAL_CLIENT_ID + ':' + process.env.PAYPAL_CLIENT_SECRET).toString('base64');
const t = (await (await fetch('https://api-m.sandbox.paypal.com/v1/oauth2/token', { method: 'POST', headers: { Authorization: 'Basic ' + b, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' })).json()).access_token;
for (const k of Object.keys(e).filter((k) => k.startsWith('orden'))) {
  const o = await (await fetch('https://api-m.sandbox.paypal.com/v2/checkout/orders/' + e[k], { headers: { Authorization: 'Bearer ' + t } })).json();
  console.log(k.padEnd(12), e[k], o.status);
}
