import { expect, it } from 'vitest';
import { pushHttpError } from './errors';
it('explica el límite de pruebas y no lo atribuye a la conexión', () => {
  expect(pushHttpError('/test', 429, 'RATE_LIMITED')).toContain('Esperá un minuto');
  expect(pushHttpError('/test', 429, 'RATE_LIMITED')).not.toContain('conexión');
  expect(pushHttpError('/test', 429, 'RATE_LIMITED')).toContain('PRUEBA · 429');
});
it('diferencia servidor, reloj y suscripción sin reproducir texto arbitrario remoto', () => {
  expect(pushHttpError('/device', 503, 'STORAGE_ERROR')).toContain('servidor no pudo guardar');
  expect(pushHttpError('/schedule', 400, 'CLOCK_RANGE')).toContain('fecha y hora');
  expect(pushHttpError('/device', 409)).toContain('Cambió la suscripción');
  expect(pushHttpError('/test', 503, 'secret-token-from-server')).not.toContain('secret-token');
});
