import { expect, it } from 'vitest';
import { deadlines } from './schedule';
import { protocolFixture } from '../test-fixtures/protocols';
it('envía únicamente horarios futuros de una sesión activa, nunca datos de entrenamiento', () => {
  const now = Date.now(),
    s = protocolFixture(now).draft!;
  s.lastActivityAt = now;
  s.restEndsAt = now + 90000;
  expect(deadlines(s, { idle: true, rest: true }, now)).toEqual({
    idle: now + 900000,
    rest: now + 90000,
  });
  expect(deadlines({ ...s, status: 'paused' }, { idle: true, rest: true }, now)).toEqual({
    idle: null,
    rest: null,
  });
  expect(deadlines(s, { idle: false, rest: false }, now)).toEqual({ idle: null, rest: null });
  expect(deadlines(s, { idle: true, rest: true }, now + 900001)).toEqual({
    idle: null,
    rest: null,
  });
});
