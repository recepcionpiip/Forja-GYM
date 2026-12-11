/** Captions for locally bundled artwork; no external image requests. */
export interface ExerciseGuide {
  captions: readonly string[];
  note?: string;
  counting?: string;
}
export const exerciseGuides: Record<string, ExerciseGuide> = {
  'cable-crossover': {
    captions: ['Apertura controlada', 'Acercá las manos delante del pecho'],
    note: 'Dos poleas a altura de hombros; mantené una leve flexión de codos y el tronco estable. No hace falta cruzar mucho las manos.',
    counting:
      'Registrá los kg por lado, no la suma de las dos torres. Usá la misma carga a ambos lados.',
  },
  crunch: {
    captions: ['Posición inicial', 'Elevación corta del tronco'],
    note: 'Despegá sólo los omóplatos. No te sientes ni tires del cuello.',
  },
  'reverse-crunch': {
    captions: ['Rodillas flexionadas', 'Pequeña elevación de la pelvis'],
    note: 'La cabeza y los hombros siguen apoyados; evitá balancear las piernas.',
  },
  'heel-taps': {
    captions: ['Un lado', 'Lado contrario'],
    counting: 'Cada toque cuenta como 1 repetición. Repartí el total entre ambos lados.',
  },
  'bicycle-crunch': {
    captions: ['Preparación', 'Giro hacia la rodilla contraria'],
    note: 'Alterná el giro hacia ambos lados; no hace falta tocar la rodilla con el codo.',
    counting: 'Cada lado cuenta como 1 repetición. Repartí el total entre ambos lados.',
  },
  'side-plank-knees': {
    captions: ['Sostén con rodillas apoyadas'],
    counting:
      'Registrá segundos totales de ambos lados: 30 s = 15 s por lado. Ambos lados forman 1 serie.',
  },
  'side-plank': {
    captions: ['Sostén lateral'],
    counting:
      'Registrá segundos totales de ambos lados: 30 s = 15 s por lado. Ambos lados forman 1 serie.',
  },
  'hollow-hold-tuck': {
    captions: ['Sostén con rodillas flexionadas'],
    counting: 'Registrá segundos manteniendo la postura, no repeticiones.',
    note: 'Respirá con normalidad y mantené la espalda baja apoyada.',
  },
  'plank-shoulder-taps': {
    captions: ['Toque al hombro contrario', 'Alterná la mano'],
    counting: 'Cada toque cuenta como 1 repetición. Repartí el total entre ambos lados.',
  },
  'goblet-squat': {
    captions: ['De pie', 'Descenso'],
  },
  'body-squat': {
    captions: ['De pie', 'Descenso'],
  },
  'barbell-squat': {
    captions: ['De pie', 'Descenso'],
  },
  'split-squat': {
    captions: ['Base dividida', 'Descenso vertical'],
  },
  'leg-press': {
    captions: ['Descenso controlado', 'Empuje de plataforma'],
  },
  'dumbbell-rdl': {
    captions: ['De pie', 'Cadera atrás'],
  },
  'barbell-rdl': {
    captions: ['De pie', 'Cadera atrás'],
  },
  'band-hinge': {
    captions: ['Cadera atrás', 'Volvé a erguirte'],
    note: 'Banda bajo los pies y extremos en las manos; no pasa por el cuello.',
  },
  'body-hinge': {
    captions: ['Cadera atrás', 'Volvé a erguirte'],
  },
  'chest-press': {
    captions: ['Codos flexionados', 'Empuje'],
  },
  'dumbbell-bench': {
    captions: ['Bajada controlada', 'Empuje'],
  },
  'barbell-bench': {
    captions: ['Bajada controlada', 'Empuje'],
  },
  'floor-press': {
    captions: ['Bajada controlada', 'Empuje'],
  },
  'wall-pushup': {
    captions: ['Brazos extendidos', 'Acercá el pecho'],
  },
  pushup: {
    captions: ['Brazos extendidos', 'Descenso en bloque'],
  },
  'band-chest-press': {
    captions: ['Banda detrás de la espalda', 'Empuje al frente'],
    note: 'La banda rodea la parte alta de la espalda, por debajo de los hombros.',
  },
  'dumbbell-overhead': {
    captions: ['A la altura de hombros', 'Empuje arriba'],
  },
  'machine-overhead': {
    captions: ['A la altura de hombros', 'Empuje arriba'],
  },
  'band-overhead': {
    captions: ['A la altura de hombros', 'Empuje arriba'],
  },
  'cable-row': {
    captions: ['Brazos extendidos', 'Codos hacia atrás'],
  },
  'machine-row': {
    captions: ['Pecho apoyado', 'Tirón hacia el cuerpo'],
  },
  'dumbbell-row': {
    captions: ['Brazo abajo', 'Codo hacia la cadera'],
    note: 'Una mano y una rodilla sobre el banco; la otra mano sostiene la mancuerna.',
  },
  'band-row': {
    captions: ['Banda en los pies', 'Tirón al abdomen'],
  },
  'lat-pulldown': {
    captions: ['Brazos arriba', 'Agarre hacia el pecho'],
  },
  'machine-pulldown': {
    captions: ['Palancas arriba', 'Tirón hacia abajo'],
  },
  pullup: {
    captions: ['Suspensión controlada', 'Elevá el cuerpo'],
  },
  'leg-curl': {
    captions: ['Piernas extendidas', 'Flexión de rodillas'],
    note: 'Se muestra una máquina sentada. Ajustá eje y rodillos al modelo de tu gimnasio.',
  },
  'seated-leg-curl': {
    captions: ['Piernas extendidas', 'Flexión de rodillas'],
  },
  'lying-leg-curl': {
    captions: ['Piernas extendidas', 'Flexión de rodillas'],
  },
  'heel-walkout': {
    captions: ['Puente', 'Pasos de talones'],
    note: 'Alejá y acercá los talones con pasos cortos, manteniendo la cadera controlada.',
  },
  'glute-bridge': {
    captions: ['Cadera abajo', 'Extensión de cadera'],
  },
  'dumbbell-bridge': {
    captions: ['Cadera abajo', 'Extensión de cadera'],
  },
  'hip-thrust': {
    captions: ['Cadera abajo', 'Extensión de cadera'],
  },
  'standing-calf': {
    captions: ['Talones apoyados', 'Elevá los talones'],
  },
  'dumbbell-calf': {
    captions: ['Talones apoyados', 'Elevá los talones'],
  },
  'machine-calf': {
    captions: ['Talones apoyados', 'Elevá los talones'],
  },
  'dead-bug': {
    captions: ['Brazos y piernas arriba', 'Extensión contralateral'],
    note: 'Extendé brazo y pierna contrarios; alterná lados sin arquear la espalda.',
  },
  'bird-dog': {
    captions: ['Cuatro apoyos', 'Extensión cruzada'],
    note: 'Extendé brazo y pierna contrarios; mantené pelvis y tronco estables.',
  },
  plank: {
    captions: ['Sostené la postura y respirá'],
    note: 'Isométrico: registrá segundos. El dibujo muestra una postura, no repeticiones.',
  },
  'cable-core': {
    captions: ['Manos al pecho', 'Extendé sin rotar'],
    note: 'Polea a un costado: extendé brazos al frente sin girar el tronco.',
  },
  'dumbbell-curl': {
    captions: ['Brazos abajo', 'Flexión de codos'],
  },
  'hammer-curl': {
    captions: ['Brazos abajo', 'Flexión de codos'],
    note: 'Agarre neutro: pulgares hacia arriba durante el recorrido.',
  },
  'band-curl': {
    captions: ['Brazos abajo', 'Flexión de codos'],
  },
  'cable-curl': {
    captions: ['Brazos abajo', 'Flexión de codos'],
  },
  'cable-triceps': {
    captions: ['Codos flexionados', 'Extendé hacia abajo'],
  },
  'dumbbell-triceps': {
    captions: ['Flexión de codos', 'Extensión de codos'],
  },
  'band-triceps': {
    captions: ['Codo flexionado', 'Extensión hacia abajo'],
    note: 'La mano contraria fija la banda junto al pecho; el codo de trabajo permanece junto al torso.',
  },
  'lateral-raise': {
    captions: ['Brazos abajo', 'Apertura lateral'],
  },
  'band-lateral': {
    captions: ['Brazos abajo', 'Apertura lateral'],
  },
  'cable-lateral': {
    captions: ['Brazo abajo', 'Elevación lateral'],
    note: 'Se mueve un brazo por vez. La polea queda baja, al lado contrario.',
  },
  'reverse-fly': {
    captions: ['Brazos al frente', 'Apertura hacia atrás'],
  },
  'band-pull-apart': {
    captions: ['Banda al frente', 'Separá las manos'],
  },
  'dumbbell-shrug': {
    captions: ['Hombros relajados', 'Elevación'],
    note: 'Elevá y bajá los hombros; no hagas círculos.',
  },
  'band-shrug': {
    captions: ['Hombros relajados', 'Elevación'],
    note: 'Elevá y bajá los hombros; no hagas círculos.',
  },
  'farmer-carry': {
    captions: ['Paso controlado', 'Alterná el paso'],
    note: 'Caminá con pasos cortos, cargas a los costados y tronco estable. Registrá segundos.',
  },
  'wrist-curl': {
    captions: ['Muñeca en posición inicial', 'Flexión de muñeca'],
    note: 'Palma hacia arriba. Antebrazo apoyado: el movimiento ocurre en la muñeca, no en el codo.',
  },
  'reverse-wrist': {
    captions: ['Muñeca en posición inicial', 'Extensión de muñeca'],
    note: 'Palma hacia abajo. Antebrazo apoyado: el movimiento ocurre en la muñeca, no en el codo.',
  },
  'pec-deck': {
    captions: ['Apertura cómoda', 'Acercá los brazos'],
  },
  'leg-extension': {
    captions: ['Rodillas flexionadas', 'Extendé las rodillas'],
  },
  'overhead-cable-triceps': {
    captions: ['Codos flexionados', 'Extensión sobre la cabeza'],
    note: 'De espaldas a la polea baja, brazos elevados y tronco estable.',
  },
  'machine-preacher-curl': {
    captions: ['Brazos en el apoyo', 'Flexión de codos'],
  },
};
