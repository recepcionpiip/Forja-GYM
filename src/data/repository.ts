import { z } from 'zod';
import { EQUIPMENT, GOALS, MUSCLES, type AppData } from '../domain/types';
import { exercises } from '../domain/exercises';
import { focusFamily, lookupFocus } from '../domain/focus';
import { LADDER_EXERCISES } from '../domain/methods';
import { oppositePair } from '../domain/supersets';

const finite = z.number().finite();
const id = z.string().min(1).max(100);
const iso = z.string().datetime({ offset: true });
const level = z.enum(['beginner', 'intermediate', 'advanced']);
const goal = z.enum(GOALS);
const exerciseId = z
  .string()
  .refine(
    (value) => exercises.some((e) => e.id === value),
    'Ejercicio no reconocido en esta versión',
  );
export const profileSchema = z.object({
  id,
  name: z.string().trim().min(1).max(60),
  age: finite.int().min(18).max(110),
  sex: z.string().max(40).optional(),
  height: finite.min(100).max(250),
  initialWeight: finite.min(25).max(400),
  currentWeight: finite.min(25).max(400),
  targetWeight: finite.min(25).max(400).optional(),
  level,
  days: finite.int().min(1).max(7),
  minutes: finite.int().min(15).max(120),
  goal,
  secondaryGoal: goal.optional(),
  equipment: z.array(z.enum(EQUIPMENT)).min(1).max(8),
  limitations: z.array(z.enum(['knee', 'back', 'shoulder', 'wrist', 'hip'])).max(5),
  limitationNotes: z.string().max(1000),
  professionalClearance: z.boolean(),
  priorities: z.array(z.enum(MUSCLES)).max(14),
  preferredSplit: z.enum(['auto', 'full-body', 'upper-lower', 'ppl', 'hybrid', 'body-part']),
  updatedAt: iso,
});
const prescriptionSchema = z
  .object({
    exerciseId,
    sets: finite.int().min(1).max(6),
    repsMin: finite.int().min(1).max(180),
    repsMax: finite.int().min(1).max(180),
    rir: finite.int().min(0).max(10),
    restSeconds: finite.int().min(15).max(600),
    method: z.enum(['standard', 'ladder', 'bilbo', 'tempo', 'superset']).optional(),
    supersetPartnerId: exerciseId.optional(),
    methodVersion: z.literal(1).optional(),
    reduced: z.boolean().optional(),
  })
  .refine((p) => p.repsMax >= p.repsMin);
const planSchema = z.object({
  id,
  createdAt: iso,
  profileSnapshot: profileSchema,
  name: z.string().max(100),
  split: z.string().max(100),
  days: z
    .array(
      z.object({
        id,
        name: z.string().max(100),
        kind: z.enum(['strength', 'recovery']),
        weekday: finite.int().min(0).max(6),
        exercises: z.array(prescriptionSchema).max(20),
        estimatedMinutes: finite.min(0).max(120),
        note: z.string().max(3000),
        walk: z
          .object({
            minutes: finite.int().min(5).max(20),
            intensity: z.literal('easy'),
            note: z.string().max(1000),
          })
          .optional(),
        emphasis: z.enum(['adaptation', 'strong', 'light', 'recovery']).optional(),
        focus: z
          .array(
            z.object({
              name: z.string().min(1).max(100),
              muscles: z.array(z.enum(MUSCLES)).min(1).max(14),
              targetExercises: finite.int().min(1).max(3),
              exerciseIds: z.array(exerciseId).max(3),
              note: z.string().max(1000).optional(),
            }),
          )
          .max(3)
          .optional(),
      }),
    )
    .min(1)
    .max(7),
  warnings: z.array(z.string().max(3000)).max(100),
  rationale: z.array(z.string().max(3000)).max(100),
  reviewAt: iso,
  deload: z.boolean(),
  walkingVersion: z.literal(1).optional(),
});
const setSchema = z
  .object({
    id,
    weight: finite.min(0).max(1000),
    reps: finite.int().min(0).max(999),
    rir: finite.int().min(0).max(10),
    completed: z.boolean(),
    technique: z.boolean(),
    pain: z.boolean(),
  })
  .refine((s) => !s.completed || s.reps > 0, 'Una serie completada necesita repeticiones');
const sessionSchema = z.object({
  id,
  planId: id,
  dayId: id,
  name: z.string().max(100),
  startedAt: iso,
  finishedAt: iso.optional(),
  status: z.enum(['active', 'paused', 'finished']),
  exercises: z
    .array(
      z.object({
        exerciseId,
        exerciseName: z.string().max(150),
        prescription: prescriptionSchema,
        basePrescription: prescriptionSchema.optional(),
        sets: z.array(setSchema).min(1).max(6),
      }),
    )
    .max(20),
  elapsedSeconds: finite.min(0).max(604800),
  runningSince: finite.nonnegative().optional(),
  lastActivityAt: finite.nonnegative().optional(),
  idlePausedAt: finite.nonnegative().optional(),
  restEndsAt: finite.nonnegative().optional(),
  difficulty: finite.int().min(0).max(10),
  discomfort: z.string().max(1000),
  readiness: z.enum(['good', 'tired', 'poor']),
  recoveryOverride: z.boolean().optional(),
  recoveryMode: z.enum(['reduced', 'full']).optional(),
  priorDiscomfortReviewed: z.boolean().optional(),
});
const measure = finite.positive().max(400).optional();
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((s) => !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s);
export const dataSchema = z
  .object({
    schemaVersion: z.literal(1),
    profile: profileSchema.nullable(),
    plans: z.array(planSchema).max(1000),
    activePlanId: id.nullable(),
    nextWorkout: z.object({ planId: id, dayId: id }).optional(),
    sessions: z.array(sessionSchema).max(50000),
    draft: sessionSchema.nullable(),
    measurements: z
      .array(
        z.object({
          id,
          date,
          weight: finite.min(25).max(400).optional(),
          waist: measure,
          chest: measure,
          hips: measure,
          arm: measure,
          thigh: measure,
          photo: z
            .string()
            .max(3_000_000)
            .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/)
            .optional(),
        }),
      )
      .max(10000),
    cardio: z
      .array(
        z.object({
          id,
          date,
          type: z.enum(['walk', 'incline', 'bike', 'elliptical', 'moderate', 'intervals']),
          minutes: finite.int().min(1).max(300),
          intensity: z.enum(['easy', 'moderate', 'hard']),
          planId: id.optional(),
          dayId: id.optional(),
        }),
      )
      .max(50000),
    updatedAt: iso,
  })
  .superRefine((data, ctx) => {
    const add = (message: string) => ctx.addIssue({ code: 'custom', message });
    if (data.activePlanId && !data.plans.some((p) => p.id === data.activePlanId))
      add('El plan activo no existe');
    const choice = data.nextWorkout;
    if (
      choice &&
      (choice.planId !== data.activePlanId ||
        !data.plans
          .find((plan) => plan.id === choice.planId)
          ?.days.some((day) => day.id === choice.dayId && day.kind === 'strength'))
    )
      add('La próxima sesión debe ser un día de fuerza del plan activo');
    for (const list of [data.plans, data.sessions, data.measurements, data.cardio])
      if (new Set(list.map((e) => e.id)).size !== list.length) add('Identificadores duplicados');
    for (const plan of data.plans) {
      if (new Set(plan.days.map((d) => d.id)).size !== plan.days.length)
        add('Días con identificadores duplicados');
      if (
        plan.days.some((d) =>
          d.exercises.some((p) => p.supersetPartnerId || (p.method && p.method !== 'standard')),
        )
      )
        add('Los métodos especiales se eligen en la sesión, no en el programa base');
      for (const day of plan.days) {
        if (day.walk && plan.walkingVersion !== 1)
          add('Una caminata planificada requiere una versión de caminata compatible');
        if (day.walk && day.estimatedMinutes < day.walk.minutes)
          add('El tiempo estimado del día debe incluir su caminata');
        if (plan.walkingVersion === 1 && day.estimatedMinutes > plan.profileSnapshot.minutes)
          add('El tiempo estimado del día supera la disponibilidad del perfil de origen');
        if (new Set(day.exercises.map((p) => p.exerciseId)).size !== day.exercises.length)
          add('Ejercicios duplicados en el día');
        if (day.emphasis && (day.emphasis === 'recovery') !== (day.kind === 'recovery'))
          add('El énfasis del día no coincide con su tipo');
        if (day.focus?.length && (!day.emphasis || day.kind === 'recovery'))
          add('Un foco muscular requiere un día de fuerza identificado');
        for (const focus of day.focus ?? []) {
          const definition = lookupFocus(focus.muscles);
          const families = definition
            ? focus.exerciseIds.map((id) => focusFamily(id, definition.key))
            : [];
          if (
            !definition ||
            focus.name !== definition.name ||
            families.some((family) => family === undefined) ||
            new Set(families).size !== focus.exerciseIds.length
          )
            add('El foco debe identificar un grupo y variantes complementarias reconocidas');
          if (
            new Set(focus.muscles).size !== focus.muscles.length ||
            new Set(focus.exerciseIds).size !== focus.exerciseIds.length ||
            focus.exerciseIds.length > focus.targetExercises
          )
            add('Foco muscular duplicado o con cantidad inconsistente');
          if (
            focus.exerciseIds.some((exerciseId) => {
              const exercise = exercises.find((e) => e.id === exerciseId);
              return (
                !day.exercises.some((p) => p.exerciseId === exerciseId) ||
                !exercise?.primary.some((muscle) => focus.muscles.includes(muscle))
              );
            })
          )
            add('El foco contiene ejercicios ajenos al día o al músculo principal');
        }
      }
    }
    const plansById = new Map(data.plans.map((plan) => [plan.id, plan]));
    const linkedWalks = new Set<string>();
    for (const cardio of data.cardio) {
      const hasPlan = cardio.planId !== undefined;
      const hasDay = cardio.dayId !== undefined;
      if (hasPlan !== hasDay) {
        add('El cardio enlazado requiere plan y día de origen juntos');
        continue;
      }
      if (!hasPlan || !hasDay) continue;
      if (cardio.type !== 'walk') add('Sólo una caminata puede enlazarse a un día del plan');
      const day = plansById.get(cardio.planId!)?.days.find((item) => item.id === cardio.dayId);
      if (!day?.walk) add('Caminata enlazada sin plan o día con caminata de origen');
      const key = JSON.stringify([cardio.planId, cardio.dayId, cardio.date]);
      if (linkedWalks.has(key)) add('Caminata enlazada duplicada para el mismo plan, día y fecha');
      linkedWalks.add(key);
    }
    for (const session of [...data.sessions, ...(data.draft ? [data.draft] : [])]) {
      const plan = data.plans.find((p) => p.id === session.planId);
      if (!plan || !plan.days.some((d) => d.id === session.dayId))
        add('Sesión sin plan o día de origen');
      if (session.exercises.some((e) => e.prescription.exerciseId !== e.exerciseId))
        add('Prescripción de otro ejercicio');
      for (const entry of session.exercises) {
        const p = entry.prescription;
        const method = p.method ?? 'standard';
        const base = entry.basePrescription;
        if (method !== 'superset' && p.supersetPartnerId)
          add('Enlace de pareja fuera de superserie');
        if (base?.supersetPartnerId) add('La base no puede contener una pareja');
        if (method === 'standard') {
          if (base || p.methodVersion) add('Una serie tradicional no requiere metadatos de método');
          continue;
        }
        if (
          !base ||
          base.exerciseId !== entry.exerciseId ||
          (base.method ?? 'standard') !== 'standard' ||
          base.methodVersion ||
          base.reduced ||
          base.rir >= 4 ||
          base.sets < 2
        )
          add('El método requiere una prescripción tradicional de origen válida');
        if (p.methodVersion !== 1 || p.rir !== 3 || p.reduced || entry.sets.length !== p.sets)
          add('Estructura de método o versión inválida');
        if (
          base &&
          (p.repsMin !== base.repsMin ||
            p.repsMax !== base.repsMax ||
            p.restSeconds !== base.restSeconds)
        )
          add('El método debe conservar las metas tradicionales de origen');
        if (method === 'ladder' && (p.sets !== 5 || !LADDER_EXERCISES.includes(entry.exerciseId)))
          add('La escalera necesita cinco tramos en un ejercicio compatible');
        if (method === 'bilbo' && (entry.exerciseId !== 'chest-press' || p.sets !== base?.sets))
          add('Bilbo adaptado conserva las series del press de pecho en máquina');
        if (
          ['tempo', 'superset'].includes(method) &&
          (p.sets !== base?.sets || !LADDER_EXERCISES.includes(entry.exerciseId))
        )
          add('Tempo o superserie incompatible');
        if (method === 'superset') {
          const partner = session.exercises.find((e) => e.exerciseId === p.supersetPartnerId);
          if (
            !partner ||
            partner === entry ||
            partner.prescription.method !== 'superset' ||
            partner.prescription.supersetPartnerId !== entry.exerciseId ||
            partner.sets.length !== entry.sets.length ||
            !oppositePair(entry.exerciseId, partner.exerciseId) ||
            p.restSeconds < 60
          )
            add('Pareja de superserie inválida');
        }
      }
      if (
        session.exercises.filter(
          (e) => e.prescription.method && e.prescription.method !== 'standard',
        ).length >
        (session.exercises.filter((e) => e.prescription.method === 'superset').length === 2 ? 2 : 1)
      )
        add('Sólo se permite un ejercicio con método especial por sesión');
      if (new Set(session.exercises.map((e) => e.exerciseId)).size !== session.exercises.length)
        add('Ejercicios duplicados en sesión');
      const setIds = session.exercises.flatMap((e) => e.sets.map((s) => s.id));
      if (new Set(setIds).size !== setIds.length) add('Series con identificadores duplicados');
      if (session.finishedAt && Date.parse(session.finishedAt) < Date.parse(session.startedAt))
        add('Fechas de sesión inválidas');
    }
    if (data.sessions.some((s) => s.status !== 'finished' || !s.finishedAt))
      add('Historial contiene sesión sin finalizar');
    if (
      data.draft &&
      (data.draft.status === 'finished' ||
        data.draft.finishedAt ||
        data.sessions.some((s) => s.id === data.draft!.id))
    )
      add('Borrador inválido');
  });
export function emptyData(): AppData {
  return {
    schemaVersion: 1,
    profile: null,
    plans: [],
    activePlanId: null,
    sessions: [],
    draft: null,
    measurements: [],
    cardio: [],
    updatedAt: new Date().toISOString(),
  };
}
export function validateData(value: unknown): AppData {
  const result = dataSchema.safeParse(value);
  if (!result.success)
    throw new Error(
      `Datos no válidos: ${result.error.issues
        .slice(0, 3)
        .map((i) => `${i.path.join('.')}: ${i.message}`)
        .join('; ')}`,
    );
  return result.data as AppData;
}
export function parseBackup(json: string): AppData {
  if (json.length > 50_000_000) throw new Error('El respaldo supera el límite de 50 MB.');
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
  return validateData(parsed);
}
export function serializeBackup(data: AppData): string {
  return JSON.stringify(validateData(data), null, 2);
}
const DB = 'forja-gym';
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('state');
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () =>
      reject(new Error('Cerrá las otras pestañas de FORJA e intentá nuevamente.'));
  });
}
export async function loadData(): Promise<AppData> {
  const db = await openDatabase();
  try {
    return await new Promise<AppData>((resolve, reject) => {
      const tx = db.transaction('state', 'readonly');
      const req = tx.objectStore('state').get('app');
      req.onsuccess = () => {
        try {
          resolve(req.result ? validateData(req.result) : emptyData());
        } catch (error) {
          reject(error);
        }
      };
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}
export async function saveData(data: AppData): Promise<void> {
  const valid = validateData(data);
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('state', 'readwrite');
      tx.objectStore('state').put(valid, 'app');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('No se guardaron los datos.'));
    });
  } finally {
    db.close();
  }
}
export async function deleteData(): Promise<void> {
  await saveData(emptyData());
}
