import { useEffect, useRef, useState } from 'react';
import brandUrl from './assets/brand.svg?no-inline';
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Check,
  Download,
  Dumbbell,
  Flame,
  Home as HomeIcon,
  ListChecks,
  LoaderCircle,
  Menu,
  ShieldCheck,
  Trash2,
  Upload,
  UserRound,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import useAppData from './data/useAppData';
import { emptyData, parseBackup, serializeBackup } from './data/repository';
import { generatePlan } from './domain/engine';
import { prepareSession } from './domain/session';
import { upsertDayWalk, removeDayWalk } from './domain/day-walk';
import { localDate } from './domain/metrics';
import { correctSessionTiming, finishSession, type SessionTiming } from './domain/session-timing';
import {
  GOAL_LABELS,
  EQUIPMENT_LABELS,
  type Plan,
  type PlanDay,
  type Profile,
  type Session,
  type CardioLog,
} from './domain/types';
import ProfileForm from './components/ProfileForm';
import Workout from './components/Workout';
import Home from './components/Home';
import Routines from './components/Routines';
import Library from './components/Library';
import Progress from './components/Progress';
import AppUpdate from './components/AppUpdate';
import IdleSessionNotice from './components/IdleSessionNotice';
import PushSettings, { PushSyncNotice } from './components/PushSettings';
import { disablePush } from './notifications/client';
import { recordSessionActivity, resumeSession } from './domain/inactivity';
type Tab = 'home' | 'routines' | 'exercises' | 'progress' | 'profile';
const nav = [
  { id: 'home', label: 'Inicio', icon: HomeIcon },
  { id: 'routines', label: 'Rutinas', icon: ListChecks },
  { id: 'exercises', label: 'Ejercicios', icon: Dumbbell },
  { id: 'progress', label: 'Progreso', icon: Activity },
  { id: 'profile', label: 'Perfil', icon: UserRound },
] as const;
export default function App() {
  const { data, error, saving, locked, update, retry } = useAppData();
  const [tab, setTab] = useState<Tab>(() => {
      try {
        const target = sessionStorage.getItem('forja-update-return');
        sessionStorage.removeItem('forja-update-return');
        return target === 'profile' ? 'profile' : 'home';
      } catch {
        return 'home';
      }
    }),
    [editing, setEditing] = useState(false),
    [workout, setWorkout] = useState(false),
    [online, setOnline] = useState(navigator.onLine),
    [offlineReady, setOfflineReady] = useState(false),
    [message, setMessage] = useState(''),
    [actionError, setActionError] = useState('');
  const [selectedDay, setSelectedDay] = useState<PlanDay | null>(null),
    [readiness, setReadiness] = useState<Session['readiness'] | 'symptoms'>('good'),
    [installOpen, setInstallOpen] = useState(false);
  const [reviewIdle, setReviewIdle] = useState(false);
  const [priorDiscomfortReviewed, setPriorDiscomfortReviewed] = useState(false);
  useEffect(() => {
    const openNotification = () => {
      if (location.hash !== '#entrenamiento') return;
      setTab('home');
      setWorkout(true);
      setEditing(false);
      history.replaceState(null, '', location.pathname + location.search);
    };
    const message = (event: MessageEvent) => {
      if (event.data?.type === 'FORJA_OPEN_WORKOUT') {
        setTab('home');
        setWorkout(true);
        setEditing(false);
      }
    };
    openNotification();
    window.addEventListener('hashchange', openNotification);
    navigator.serviceWorker?.addEventListener('message', message);
    return () => {
      window.removeEventListener('hashchange', openNotification);
      navigator.serviceWorker?.removeEventListener('message', message);
    };
  }, []);
  const importRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = () => setOnline(navigator.onLine);
    const fail = () =>
      setActionError('No se pudo preparar el acceso sin conexión. Volvé a cargar con Internet.');
    window.addEventListener('online', on);
    window.addEventListener('offline', on);
    window.addEventListener('forja-offline-error', fail);
    if ('serviceWorker' in navigator && import.meta.env.PROD)
      void navigator.serviceWorker.ready.then(() => setOfflineReady(true));
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', on);
      window.removeEventListener('forja-offline-error', fail);
    };
  }, []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 6000);
    return () => clearTimeout(timer);
  }, [message]);
  useEffect(() => {
    if (!selectedDay && !installOpen) return;
    const previous = document.activeElement as HTMLElement;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedDay(null);
        setInstallOpen(false);
      }
      if (e.key === 'Tab') {
        const buttons = modalRef.current?.querySelectorAll<HTMLElement>(
          'button,input,select,[tabindex="0"]',
        );
        if (!buttons?.length) return;
        const first = buttons[0],
          last = buttons[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', handler);
    modalRef.current?.querySelector<HTMLElement>('button')?.focus();
    return () => {
      document.removeEventListener('keydown', handler);
      previous?.focus();
    };
  }, [selectedDay, installOpen]);
  const go = (next: Tab) => {
    setTab(next);
    setEditing(false);
    setWorkout(false);
    setActionError('');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  function notifyError(e: unknown) {
    setActionError(e instanceof Error ? e.message : 'No se pudo completar la acción.');
  }
  function editProfile() {
    if (data?.draft) {
      setActionError(
        'Finalizá o descartá el entrenamiento en curso antes de cambiar el perfil. Así conservamos las condiciones con las que preparaste esa sesión.',
      );
      return;
    }
    setEditing(true);
  }
  async function saveProfile(profile: Profile) {
    if (!data) return;
    if (data.draft) {
      setActionError('Finalizá o descartá el entrenamiento en curso antes de editar tu perfil.');
      return;
    }
    setActionError('');
    let plan: Plan | undefined;
    let warning = '';
    if (!data.activePlanId) {
      try {
        plan = generatePlan(profile, data.sessions);
      } catch (e) {
        warning = e instanceof Error ? e.message : 'Revisá tu perfil para generar una rutina.';
      }
    }
    const saved = await update((d) => ({
      ...d,
      profile,
      plans: plan ? [...d.plans, plan] : d.plans,
      activePlanId: plan?.id ?? d.activePlanId,
      measurements: d.profile
        ? d.measurements
        : [
            ...d.measurements,
            { id: crypto.randomUUID(), date: localDate(), weight: profile.currentWeight },
          ],
    }));
    if (saved) {
      setEditing(false);
      setTab('home');
      setMessage('Perfil guardado en este dispositivo.');
      setActionError(
        warning ||
          (data.activePlanId
            ? 'Tu perfil cambió. Revisá tu rutina para generar una nueva versión antes de entrenar.'
            : ''),
      );
      void navigator.storage?.persist?.();
    }
  }
  async function generate(deload: boolean) {
    if (!data?.profile) return;
    setActionError('');
    if (data.draft) {
      setActionError('Finalizá o descartá el entrenamiento en curso antes de cambiar de plan.');
      return;
    }
    try {
      const plan = generatePlan(data.profile, data.sessions, deload ? 'tired' : 'good');
      if (
        data.plans.length &&
        !confirm(
          `${deload ? 'Crear una semana de descarga' : 'Crear una nueva versión del plan'}: ${plan.split}, ${plan.days.filter((d) => d.kind === 'strength').length} sesiones de fuerza y ${plan.days.filter((d) => d.walk).length} bloques de caminata. Se conservará el historial. ¿Continuar?`,
        )
      )
        return;
      if (
        await update((d) => ({
          ...d,
          plans: [...d.plans, plan],
          activePlanId: plan.id,
          nextWorkout: undefined,
        }))
      )
        setMessage('Nueva versión del plan guardada.');
    } catch (e) {
      notifyError(e);
    }
  }
  const activePlan = data?.plans.find((p) => p.id === data.activePlanId);
  function askStart(day: PlanDay) {
    if (data?.draft) {
      setWorkout(true);
      return;
    }
    if (
      data?.profile &&
      activePlan &&
      data.profile.updatedAt !== activePlan.profileSnapshot.updatedAt
    ) {
      setActionError(
        'Tu perfil fue actualizado. En Rutinas, generá una nueva versión para aplicar tu equipo, objetivos y limitaciones actuales.',
      );
      setTab('routines');
      return;
    }
    setReadiness('good');
    setPriorDiscomfortReviewed(false);
    setSelectedDay(day);
    setActionError('');
  }
  const prepared =
    selectedDay && activePlan && data
      ? prepareSession(activePlan, selectedDay, data.sessions, readiness)
      : null;
  async function begin(recoveryMode?: 'reduced' | 'full') {
    if (saving) return;
    const proposal =
      selectedDay && activePlan && data
        ? prepareSession(activePlan, selectedDay, data.sessions, readiness, Date.now(), {
            allowRecoveryOverride: !!recoveryMode && prepared?.canOverrideRecovery === true,
            recoveryMode,
            priorDiscomfortReviewed,
          })
        : null;
    if (!proposal?.session) {
      setActionError(proposal?.warnings.join(' ') || 'Hoy priorizá la recuperación.');
      setSelectedDay(null);
      return;
    }
    if (await update((d) => ({ ...d, draft: proposal.session }))) {
      setSelectedDay(null);
      setWorkout(true);
      window.scrollTo(0, 0);
    }
  }
  async function finish(timing?: SessionTiming): Promise<boolean> {
    if (!data?.draft || saving) return false;
    const id = data.draft.id;
    let saved = false;
    try {
      saved = await update((d) => {
        if (!d.draft || d.draft.id !== id || d.sessions.some((s) => s.id === id))
          throw new Error('La sesión ya cambió. Revisá el historial antes de intentar nuevamente.');
        return {
          ...d,
          sessions: [...d.sessions, finishSession(d.draft, timing)],
          draft: null,
          nextWorkout: undefined,
        };
      });
    } catch (cause) {
      notifyError(cause);
    }
    if (saved) {
      setWorkout(false);
      setTab('progress');
      setMessage('Entrenamiento guardado. Una sesión más para tu historia.');
      window.scrollTo(0, 0);
    }
    return saved;
  }
  async function correctTiming(id: string, timing: SessionTiming): Promise<boolean> {
    try {
      const saved = await update((d) => {
        const session = d.sessions.find((s) => s.id === id);
        if (!session) throw new Error('No encontramos la sesión que querés corregir.');
        const corrected = correctSessionTiming(session, timing);
        return { ...d, sessions: d.sessions.map((s) => (s.id === id ? corrected : s)) };
      });
      if (saved) setMessage('Tiempo corregido. Tus series y cargas se conservaron.');
      return saved;
    } catch (cause) {
      notifyError(cause);
      return false;
    }
  }
  async function recordWalk(log: CardioLog): Promise<boolean> {
    return update((d) => {
      const changed = upsertDayWalk(d, log);
      if (d.draft && d.draft.planId === log.planId && d.draft.dayId === log.dayId)
        changed.draft = recordSessionActivity(d.draft, d.draft);
      return changed;
    });
  }
  async function continueIdle() {
    if (await update((d) => ({ ...d, draft: d.draft ? resumeSession(d.draft) : null }))) {
      setReviewIdle(false);
      setWorkout(true);
    }
  }
  async function clearWalk(id: string): Promise<boolean> {
    return update((d) => {
      const log = d.cardio.find((c) => c.id === id);
      const changed = removeDayWalk(d, id);
      if (d.draft && log?.planId === d.draft.planId && log?.dayId === d.draft.dayId)
        changed.draft = recordSessionActivity(d.draft, d.draft);
      return changed;
    });
  }
  function exportData() {
    if (!data) return;
    try {
      const blob = new Blob([serializeBackup(data)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `forja-gym-${localDate()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setMessage('Respaldo generado. Conservá el archivo en un lugar privado.');
    } catch (e) {
      notifyError(e);
    }
  }
  async function importData(file?: File) {
    if (!file) return;
    try {
      if (file.size > 50_000_000) throw new Error('El respaldo supera los 50 MB.');
      const imported = parseBackup(await file.text());
      if (
        !confirm(
          `Se reemplazarán los datos locales por el respaldo de ${imported.profile?.name ?? 'perfil vacío'}: ${imported.sessions.length} sesiones y ${imported.plans.length} planes. ¿Continuar?`,
        )
      )
        return;
      if (await update(() => imported)) {
        setMessage('Respaldo importado correctamente.');
        setWorkout(false);
        setEditing(false);
      }
    } catch (e) {
      notifyError(e);
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  }
  async function erase() {
    if (
      !confirm(
        '¿Eliminar TODOS tus datos de FORJA en este dispositivo, incluidas fotografías e historial? Esta acción no se puede deshacer. Exportá un respaldo antes.',
      )
    )
      return;
    try {
      await disablePush();
    } catch (e) {
      notifyError(e);
      return;
    }
    if (await update(() => emptyData())) {
      go('home');
      setMessage('Tus datos personales fueron eliminados.');
    }
  }
  if (locked)
    return (
      <main className="fatal">
        <Flame size={40} />
        <h1>FORJA ya está abierta.</h1>
        <p>Cerrá la otra pestaña para evitar que dos sesiones sobrescriban tus datos.</p>
        <button className="button" onClick={() => location.reload()}>
          Volver a intentar
        </button>
      </main>
    );
  if (!data)
    return (
      <main className="fatal">
        <img src={brandUrl} width="65" alt="FORJA" />
        <h1>{error ? 'No pudimos abrir tus datos.' : 'Preparando tu espacio.'}</h1>
        {error ? (
          <>
            <p role="alert">{error}</p>
            <p>
              No borres el almacenamiento del navegador. Intentá recargar o comprobá que IndexedDB
              esté permitido.
            </p>
            <button className="button" onClick={() => location.reload()}>
              Reintentar
            </button>
          </>
        ) : (
          <LoaderCircle className="spin" />
        )}
      </main>
    );
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Saltar al contenido
      </a>
      <header className="topbar">
        <button className="brand" onClick={() => go('home')} aria-label="FORJA GYM Inicio">
          <img src={brandUrl} alt="" />
          <span>
            FORJA<small>GYM</small>
          </span>
        </button>
        <div className="header-motto">EL TRABAJO ES TUYO. EL CAMINO, JUNTOS.</div>
        <div className="header-actions">
          <span className={`connection ${online ? '' : 'offline'}`}>
            {online ? <Wifi size={14} /> : <WifiOff size={14} />}
            <span>
              {!online ? 'Sin conexión' : offlineReady ? 'Lista para offline' : 'Datos locales'}
            </span>
          </span>
          <button className="avatar" onClick={() => go('profile')} aria-label="Abrir perfil">
            {data.profile ? data.profile.name.charAt(0).toUpperCase() : <UserRound size={20} />}
          </button>
        </div>
      </header>
      <nav className="main-nav" aria-label="Navegación principal">
        {nav.map((n) => (
          <button
            key={n.id}
            className={tab === n.id && !workout ? 'active' : ''}
            aria-current={tab === n.id && !workout ? 'page' : undefined}
            onClick={() => go(n.id)}
          >
            <n.icon size={21} strokeWidth={tab === n.id ? 2.2 : 1.7} />
            <span>{n.label}</span>
          </button>
        ))}
      </nav>
      <main id="main" className="main-content">
        {workout && <PushSyncNotice />}
        {!workout && data.draft?.idlePausedAt !== undefined && (
          <IdleSessionNotice
            disabled={saving}
            onContinue={() => void continueIdle()}
            onFinish={() => {
              setReviewIdle(true);
              setWorkout(true);
            }}
          />
        )}
        {(error || actionError) && (
          <div className="error-banner" role="alert">
            <p>{error || actionError}</p>
            {error ? (
              <button className="button secondary" onClick={() => void retry()}>
                Reintentar guardado
              </button>
            ) : (
              <button
                className="icon-button"
                aria-label="Cerrar aviso"
                onClick={() => setActionError('')}
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}
        {workout && data.draft && data.profile ? (
          <Workout
            reviewOnOpen={reviewIdle && data.draft.idlePausedAt !== undefined}
            onResume={() => void continueIdle()}
            session={data.draft}
            profile={data.profile}
            history={data.sessions}
            plannedDay={data.plans
              .find((p) => p.id === data.draft!.planId)
              ?.days.find((d) => d.id === data.draft!.dayId)}
            walk={
              data.plans
                .find((p) => p.id === data.draft!.planId)
                ?.days.find((d) => d.id === data.draft!.dayId)?.walk
            }
            cardio={data.cardio}
            onWalk={recordWalk}
            onRemoveWalk={clearWalk}
            walkSaving={saving}
            walkSaveError={error}
            onRetryWalkSave={retry}
            onChange={(session) => {
              void update((d) => ({
                ...d,
                draft:
                  d.draft?.id === session.id ? recordSessionActivity(d.draft, session) : d.draft,
              }));
            }}
            onFinish={finish}
            onClose={() => setWorkout(false)}
          />
        ) : editing ? (
          <ProfileForm
            key={data.profile?.id ?? 'new'}
            initial={data.profile}
            onSave={(p) => void saveProfile(p)}
            onCancel={() => setEditing(false)}
          />
        ) : tab === 'home' ? (
          <Home
            data={data}
            onChooseDay={async (day) => {
              if (!activePlan || data.draft) return false;
              return update((d) =>
                d.draft || d.activePlanId !== activePlan.id
                  ? d
                  : {
                      ...d,
                      nextWorkout: day ? { planId: activePlan.id, dayId: day.id } : undefined,
                    },
              );
            }}
            onProfile={editProfile}
            onRoutines={() => go('routines')}
            onStart={askStart}
            onResume={() => setWorkout(true)}
            onProgress={() => go('progress')}
          />
        ) : tab === 'routines' ? (
          <Routines
            data={data}
            onStart={askStart}
            onGenerate={(d) => void generate(d)}
            onWalk={recordWalk}
            onRemoveWalk={clearWalk}
            walkSaving={saving}
            walkSaveError={error}
            onRetryWalkSave={retry}
          />
        ) : tab === 'exercises' ? (
          <Library />
        ) : tab === 'progress' ? (
          <Progress
            data={data}
            onCorrectTiming={correctTiming}
            onMeasurement={(m) =>
              void update((d) => ({
                ...d,
                measurements: [...d.measurements, m],
                profile:
                  d.profile && m.weight && m.date === localDate()
                    ? { ...d.profile, currentWeight: m.weight }
                    : d.profile,
              }))
            }
            onCardio={(c) => void update((d) => ({ ...d, cardio: [...d.cardio, c] }))}
            onDeleteMeasurement={(id) =>
              void update((d) => ({
                ...d,
                measurements: d.measurements.filter((m) => m.id !== id),
              }))
            }
          />
        ) : (
          <div className="stack">
            <div className="page-title">
              <div>
                <p className="eyebrow">HECHO A TU MEDIDA</p>
                <h1>
                  Tu espacio<span>.</span>
                </h1>
              </div>
              <UserRound className="title-icon" />
            </div>
            {data.profile ? (
              <section className="card profile-summary">
                <div className="large-avatar">{data.profile.name.charAt(0).toUpperCase()}</div>
                <div>
                  <h2>{data.profile.name}</h2>
                  <p className="muted">{GOAL_LABELS[data.profile.goal]}</p>
                  <p className="muted">
                    {data.profile.days} días disponibles · {data.profile.minutes} min por sesión
                  </p>
                  <div className="chip-group">
                    {data.profile.equipment.map((e) => (
                      <span className="tag" key={e}>
                        {EQUIPMENT_LABELS[e]}
                      </span>
                    ))}
                  </div>
                </div>
                <button className="button secondary" onClick={editProfile}>
                  Editar perfil
                </button>
              </section>
            ) : (
              <section className="card stack">
                <h2>Primero, conocerte.</h2>
                <p className="muted">Completá tu perfil para crear una rutina personal.</p>
                <button className="button" onClick={editProfile}>
                  Crear mi perfil
                </button>
              </section>
            )}
            {data.draft && (
              <section className="card stack">
                <h2>Entrenamiento en curso</h2>
                <p>{data.draft.name}</p>
                <div className="actions">
                  <button className="button" onClick={() => setWorkout(true)}>
                    Continuar entrenamiento
                  </button>
                  <button
                    className="button ghost danger"
                    onClick={() => {
                      if (confirm('¿Descartar el entrenamiento sin guardar?'))
                        void update((d) => ({ ...d, draft: null }));
                    }}
                  >
                    Descartar borrador
                  </button>
                </div>
              </section>
            )}
            <div className="two-columns">
              <section className="card stack">
                <div className="section-heading">
                  <h2>Tus datos, bajo tu control</h2>
                  <ShieldCheck size={23} />
                </div>
                <p className="muted">
                  Tu información se guarda en este navegador. Sin cuenta ni telemetría. Si activás
                  avisos, sólo se envían la suscripción y sus horarios al servidor. Exportá
                  respaldos: el navegador puede borrar el almacenamiento.
                </p>
                <button className="button secondary" onClick={exportData}>
                  <Download size={18} /> Exportar respaldo
                </button>
                <label className="button secondary import-label">
                  <Upload size={18} /> Importar respaldo
                  <input
                    ref={importRef}
                    type="file"
                    accept="application/json,.json"
                    aria-label="Importar respaldo"
                    onChange={(e) => void importData(e.target.files?.[0])}
                  />
                </label>
                <p className="fine-print">
                  El JSON incluye fotos y datos personales sin cifrar. Una importación reemplaza los
                  datos actuales después de confirmarla.
                </p>
                <button className="text-button danger" onClick={() => void erase()}>
                  <Trash2 size={16} /> Eliminar todos mis datos
                </button>
              </section>
              <section className="card stack">
                <div className="section-heading">
                  <h2>FORJA, siempre a mano</h2>
                  <Download size={22} />
                </div>
                <p className="muted">
                  Instalá la app en tu pantalla de inicio para entrenar sin conexión después de la
                  primera carga completa.
                </p>
                <button className="button secondary" onClick={() => setInstallOpen(true)}>
                  Cómo instalar la app <ArrowUpRight size={18} />
                </button>
                <p className="fine-print">
                  {offlineReady
                    ? 'Recursos offline instalados en este navegador.'
                    : import.meta.env.DEV
                      ? 'Modo desarrollo: offline se verifica en la compilación de producción.'
                      : 'Preparando recursos offline: mantené la conexión hasta completar la primera carga.'}
                </p>
                <p className="fine-print">Biblioteca original · Sin APIs pagas</p>
              </section>
            </div>
            <PushSettings />
            <AppUpdate
              blocked={
                saving
                  ? 'Esperá a que termine de guardarse la información.'
                  : error
                    ? 'Resolvé el error de guardado antes de instalar una actualización.'
                    : data.draft?.status === 'active'
                      ? 'Pausá o finalizá el entrenamiento antes de instalar la actualización.'
                      : ''
              }
            />
            <section className="card stack">
              <h2>Entrenar también es escuchar al cuerpo.</h2>
              <p className="muted">
                Ante dolor, mareos, dolor de pecho o falta de aire inusual, detené la actividad y
                buscá atención profesional según la urgencia. FORJA no diagnostica ni reemplaza a
                profesionales de salud o entrenamiento. Si hay lesiones o contraindicaciones,
                necesitás orientación individual antes de empezar.
              </p>
              <p className="fine-print">
                Rutinas automatizadas sólo para adultos. RIR: repeticiones que podrías realizar
                antes del fallo. RPE: esfuerzo percibido, de 1 a 10; no son medidas exactas. El
                catálogo aún no tiene revisión profesional independiente y no incluye videos ni
                análisis de técnica.
              </p>
            </section>
          </div>
        )}
      </main>
      <div className="save-state" aria-live="polite">
        {saving ? (
          <>
            <LoaderCircle size={12} className="spin" /> Guardando…
          </>
        ) : error ? (
          <span className="danger">Cambios sin guardar</span>
        ) : (
          <>
            <Check size={12} /> Guardado en este dispositivo
          </>
        )}
      </div>
      {message && (
        <div className="toast" role="status">
          <Check size={18} />
          {message}
        </div>
      )}
      {(selectedDay || installOpen) && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setSelectedDay(null);
            setInstallOpen(false);
          }}
        >
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-label={installOpen ? 'Instalar FORJA GYM' : 'Preparar entrenamiento'}
            className="modal card stack"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="icon-button modal-close"
              aria-label="Cerrar"
              onClick={() => {
                setSelectedDay(null);
                setInstallOpen(false);
              }}
            >
              <X />
            </button>
            {installOpen ? (
              <>
                <p className="eyebrow">LLEVÁ TU ENTRENAMIENTO CON VOS</p>
                <h2>Instalá FORJA GYM</h2>
                <h3>iPhone · Safari</h3>
                <ol className="instruction-list">
                  <li>Abrí la dirección HTTPS de FORJA en Safari.</li>
                  <li>Tocá Compartir y «Agregar a pantalla de inicio».</li>
                  <li>Confirmá «Agregar», abrí la app y esperá la primera carga con Internet.</li>
                </ol>
                <h3>Android · Chrome</h3>
                <p className="muted">
                  Abrí el menú ⋮ y elegí «Instalar aplicación» o «Agregar a pantalla principal».
                </p>
                <div className="notice">
                  Si cambiás de navegador o de origen, los datos no se transfieren automáticamente.
                  Exportá e importá tu respaldo.
                </div>
                <p className="fine-print">
                  El cronómetro conserva su hora de fin en segundo plano. Podés activar los avisos
                  de descanso en Perfil; requieren Internet y permiso de notificaciones.
                </p>
              </>
            ) : (
              <>
                <p className="eyebrow">ANTES DE EMPEZAR</p>
                <h2>¿Cómo llegás hoy?</h2>
                <p className="muted">
                  {selectedDay?.name}. La recuperación también forma parte del plan.
                </p>
                <div className="readiness-options">
                  {(
                    [
                      {
                        id: 'good',
                        label: 'Con energía',
                        desc: 'Me siento recuperado y sin molestias.',
                      },
                      {
                        id: 'tired',
                        label: 'Algo cansado',
                        desc: 'Reducir series y dejar más repeticiones en reserva.',
                      },
                      {
                        id: 'poor',
                        label: 'Muy cansado',
                        desc: 'Fatiga importante, sin dolor ni malestar. Se recomienda descansar.',
                      },
                      {
                        id: 'symptoms',
                        label: 'Tengo dolor o malestar',
                        desc: 'Dolor, mareo u otros síntomas: hoy no inicies fuerza.',
                      },
                    ] as const
                  ).map((r) => (
                    <button
                      key={r.id}
                      className={`readiness-option ${readiness === r.id ? 'active' : ''}`}
                      aria-pressed={readiness === r.id}
                      onClick={() => {
                        setReadiness(r.id);
                        setPriorDiscomfortReviewed(false);
                      }}
                    >
                      <b>{r.label}</b>
                      <span>{r.desc}</span>
                    </button>
                  ))}
                </div>
                {prepared?.warnings.map((w, i) => (
                  <p className="notice" key={i}>
                    {w}
                  </p>
                ))}
                {prepared?.session && (
                  <p className="muted">
                    {prepared.session.exercises.length} ejercicios ·{' '}
                    {prepared.session.exercises.reduce((n, e) => n + e.sets.length, 0)} series.
                    Calentá de forma gradual antes de las series de trabajo.
                  </p>
                )}
                <button className="button" disabled={saving} onClick={() => void begin()}>
                  {prepared?.session ? 'Comenzar entrenamiento' : 'Volver y recuperar'}
                </button>
                {prepared?.canOverrideRecovery && (
                  <div className="stack">
                    <p className="muted">
                      Te recomendamos descansar o reducir el trabajo. Si te sentís en condiciones,
                      podés elegir una serie por ejercicio con RIR mínimo 4, o todas las series del
                      plan. Continuar puede superar el presupuesto semanal orientativo; no se
                      aumentan los pesos automáticamente.
                    </p>
                    {prepared.needsDiscomfortReview && (
                      <label className="notice">
                        <input
                          type="checkbox"
                          checked={priorDiscomfortReviewed}
                          onChange={(event) => setPriorDiscomfortReviewed(event.target.checked)}
                        />{' '}
                        Revisé las molestias anteriores y ahora no tengo dolor ni malestar
                      </label>
                    )}
                    <button
                      className="button secondary"
                      disabled={
                        saving || (prepared.needsDiscomfortReview && !priorDiscomfortReviewed)
                      }
                      onClick={() => void begin('reduced')}
                    >
                      Entrenar igual, con menos series
                    </button>
                    <button
                      className="button"
                      disabled={
                        saving || (prepared.needsDiscomfortReview && !priorDiscomfortReviewed)
                      }
                      onClick={() => void begin('full')}
                    >
                      Entrenar con todas las series del plan
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
