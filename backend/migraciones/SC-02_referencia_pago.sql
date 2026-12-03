-- SC-02 · Ampliar reserva.referencia_pago
-- Los identificadores de sesión de Stripe (cs_test_... / cs_live_...) tienen 66 caracteres
-- y la columna creada en SC-01 admitía 64. Se amplía a 255 para guardar la referencia
-- de cualquier pasarela. La restricción UNIQUE reserva_referencia_pago_key se mantiene.
-- Aplicar después de SC-01_paypal.sql:
--   psql -d touristiq -f backend/migraciones/SC-02_referencia_pago.sql
ALTER TABLE public.reserva
  ALTER COLUMN referencia_pago TYPE VARCHAR(255);
