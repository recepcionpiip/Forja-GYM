const codes: Record<string, string> = {
  RATE_LIMITED: 'Se hicieron demasiados intentos. Esperá un minuto antes de volver a probar.',
  DAILY_LIMIT: 'Se alcanzó el límite diario de avisos. Podés volver a probar mañana.',
  SUBSCRIPTION_CHANGED: 'Cambió la suscripción del iPhone. Desactivá y volvé a activar los avisos.',
  EXPIRED: 'La suscripción venció. Desactivá y volvé a activar los avisos.',
  SUBSCRIPTION_ENDPOINT: 'El servidor no reconoce el servicio de notificaciones del dispositivo.',
  SUBSCRIPTION_KEYS: 'No se pudo registrar la suscripción. Desactivá y volvé a activar los avisos.',
  INVALID_SCHEDULE: 'No se pudo validar el horario del aviso.',
  CLOCK_RANGE: 'Revisá que la fecha y hora del dispositivo estén configuradas automáticamente.',
  STORAGE_ERROR: 'El servidor no pudo guardar el aviso. Reintentá en un momento.',
};
export function pushHttpError(path: string, status: number, code?: unknown) {
  const stage: Record<string, string> = {
    '/config': 'CONFIGURACIÓN',
    '/device': 'REGISTRO',
    '/schedule': 'HORARIOS',
    '/test': 'PRUEBA',
  };
  const message =
    typeof code === 'string' && codes[code]
      ? codes[code]
      : status === 429
        ? codes.RATE_LIMITED
        : status === 410
          ? codes.EXPIRED
          : status === 409
            ? codes.SUBSCRIPTION_CHANGED
            : status >= 500
              ? 'El servidor de avisos no está disponible en este momento. Reintentá más tarde.'
              : 'El servidor rechazó la solicitud de avisos.';
  return `${message} (${stage[path] ?? 'AVISOS'} · ${status})`;
}
