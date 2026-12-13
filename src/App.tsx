import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  HandHeart,
  Heart,
  MapPin,
  Palette,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { AdoptTab } from './components/AdoptTab';
import { AppearanceModal } from './components/AppearancePopover';
import { BrandMark } from './components/BrandMark';
import { CommunityTab } from './components/CommunityTab';
import { FundsTab } from './components/FundsTab';
import { NetworkTab } from './components/NetworkTab';
import { ShareCardModal } from './components/ShareCardModal';
import { StudioInfoTab } from './components/StudioInfoTab';
import { UrgencyModal } from './components/UrgencyModal';
import { useToast } from './components/ui/ToastProvider';
import {
  applyAppearanceToDocument,
  loadAppearance,
  resolveEffectiveScheme,
  saveAppearance,
  type AppearanceState,
} from './lib/appearance';
import { sanitizeRefHandle, sanitizeSlug } from './lib/sanitize';
import { buildVoucherPledge, useDemoStore } from './state/demoStore';
import type { AppTab, Pet, VaccineCardEntry } from './types/domain';
import { runViewTransition } from './vendor/devand-ui/js/motion-engine.js';

const NAV_ITEMS: ReadonlyArray<{
  id: AppTab;
  label: string;
  shortLabel: string;
  pageTitle: string;
  icon: typeof Heart;
}> = [
  { id: 'adoptar', label: 'Adoptar', shortLabel: 'Adoptar', pageTitle: 'Adoptar', icon: Heart },
  { id: 'fondos', label: 'Fondos', shortLabel: 'Fondos', pageTitle: 'Fondos y Vales', icon: HandHeart },
  { id: 'red', label: 'Red y Mapa', shortLabel: 'Mapa', pageTitle: 'Red y Mapa', icon: MapPin },
  { id: 'comunidad', label: 'Comunidad', shortLabel: 'Perfil', pageTitle: 'Comunidad', icon: Users },
  { id: 'estudio', label: 'Estudio', shortLabel: 'Estudio', pageTitle: 'Estudio y Dudas', icon: SlidersHorizontal },
];

const VALID_TABS = new Set<AppTab>(NAV_ITEMS.map((item) => item.id));

/**
 * Unión discriminada para modales globales (filosofía Lauren Tan):
 * hace matemáticamente imposible abrir dos modales globales al mismo tiempo.
 */
type GlobalModalState =
  | { kind: 'closed' }
  | { kind: 'urgency' }
  | { kind: 'appearance' }
  | { kind: 'share_pet'; petId: number; previewOverride?: Pet };

function readUrlState(): { tab: AppTab; refHandle?: string; petSlug?: string } {
  if (typeof window === 'undefined') return { tab: 'adoptar' };
  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get('tab') as AppTab | null;
  const tab: AppTab = rawTab && VALID_TABS.has(rawTab) ? rawTab : 'adoptar';
  const refHandle = sanitizeRefHandle(params.get('ref'));
  const petSlug = sanitizeSlug(params.get('pet'));
  return { tab: petSlug ? 'adoptar' : tab, refHandle, petSlug };
}

export function App() {
  const { state, dispatch } = useDemoStore();
  const { showToast } = useToast();

  const initialUrl = readUrlState();
  const [activeTab, setActiveTab] = useState<AppTab>(initialUrl.tab);
  const [modal, setModal] = useState<GlobalModalState>({ kind: 'closed' });
  const [activeRefHandle] = useState<string | undefined>(initialUrl.refHandle);
  const [initialPetSlug, setInitialPetSlug] = useState<string | undefined>(initialUrl.petSlug);

  const [appearance, setAppearance] = useState<AppearanceState>(() => loadAppearance());
  const [resolvedScheme, setResolvedScheme] = useState<'light' | 'dark'>(() =>
    resolveEffectiveScheme(loadAppearance().scheme),
  );

  // Sincronizar esquema, paleta y media query prefers-color-scheme (Modern Web Guidance)
  useEffect(() => {
    setResolvedScheme(applyAppearanceToDocument(appearance));
    saveAppearance(appearance);
  }, [appearance]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      if (appearance.scheme === 'system') {
        setResolvedScheme(applyAppearanceToDocument(appearance));
      }
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [appearance]);

  const updateAppearance = useCallback((patch: Partial<AppearanceState>) => {
    const commit = () => {
      setAppearance((prev) => ({ ...prev, ...patch }));
    };
    runViewTransition(commit);
  }, []);

  // Sincronización limpia de pestaña con URL (`?tab=`) y reinicio de scroll
  const navigateTab = useCallback((nextTab: AppTab) => {
    setActiveTab(nextTab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (nextTab === 'adoptar') {
        url.searchParams.delete('tab');
      } else {
        url.searchParams.set('tab', nextTab);
      }
      if (nextTab !== 'adoptar') {
        url.searchParams.delete('pet');
      }
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, []);

  useEffect(() => {
    const activeMeta = NAV_ITEMS.find((i) => i.id === activeTab);
    document.title = activeMeta
      ? `${activeMeta.pageTitle} · Adopta una Mascotita Tehuacán`
      : 'Adopta una Mascotita · Tehuacán';
  }, [activeTab]);

  useEffect(() => {
    const onPopState = () => {
      const next = readUrlState();
      setActiveTab(next.tab);
      setInitialPetSlug(next.petSlug);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Registro único de visita por enlace compartido ?ref=<usuario> (ADR-006)
  useEffect(() => {
    if (!activeRefHandle) return;
    const visitKey = `adopta_ref_seen_${activeRefHandle}`;
    try {
      if (!sessionStorage.getItem(visitKey)) {
        sessionStorage.setItem(visitKey, '1');
        dispatch({ type: 'record_ref_visit', handle: activeRefHandle });
      }
    } catch {
      dispatch({ type: 'record_ref_visit', handle: activeRefHandle });
    }
  }, [activeRefHandle, dispatch]);

  const openShareForPet = useCallback(
    (pet: Pet) => {
      const existsInCatalog = state.pets.some((p) => p.id === pet.id);
      setModal({
        kind: 'share_pet',
        petId: pet.id,
        previewOverride: existsInCatalog ? undefined : pet,
      });
    },
    [state.pets],
  );

  const handleRemoveVaccineEntry = useCallback(
    (entry: VaccineCardEntry) => {
      dispatch({ type: 'remove_vaccine_entry', id: entry.id });
      showToast(`Recordatorio de ${entry.petName} eliminado`, 'info', {
        action: {
          label: 'Deshacer',
          onClick: () => {
            dispatch({ type: 'add_vaccine_entry', entry });
          },
        },
      });
    },
    [dispatch, showToast],
  );

  const sharePet: Pet | null =
    modal.kind === 'share_pet'
      ? (state.pets.find((p) => p.id === modal.petId) ?? modal.previewOverride ?? null)
      : null;

  const isClassicNav = appearance.navStyle === 'classic';

  return (
    <div className="devand-shell">
      {/* Enlace accesible para saltar directamente al contenido principal (WCAG 2.4.1) */}
      <a href="#contenido-principal" className="skip-link">
        Saltar al contenido principal
      </a>

      {/* Riel de Orbes devand-ui (80px Tasks por defecto o Sidebar clásica de 244px en escritorio) */}
      <aside
        aria-label="Navegación principal"
        className={`devand-rail ${isClassicNav ? 'devand-rail--classic' : ''}`}
      >
        {/* Identidad de marca en mosaico monocromo 52x52 */}
        <div className={isClassicNav ? 'mb-5 flex items-center gap-2.5 px-1' : 'mb-5'}>
          <button
            type="button"
            onClick={() => navigateTab('adoptar')}
            aria-label="Adopta una Mascotita Tehuacán — Ir a inicio"
            className="devand-brand-tile"
          >
            <BrandMark size={30} />
          </button>
          {isClassicNav && (
            <div className="min-w-0 leading-tight">
              <span translate="no" className="block truncate text-[14px] font-semibold tracking-[-0.02em] text-ink">
                Adopta Mascotita
              </span>
              <span className="block text-[11px] text-ink-muted">Tehuacán, Puebla</span>
            </div>
          )}
        </div>

        {/* Enlaces principales */}
        <nav aria-label="Secciones principales" className={isClassicNav ? 'flex flex-col gap-1' : 'flex flex-col items-center gap-2'}>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const current = activeTab === id;
            if (isClassicNav) {
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={current ? 'page' : undefined}
                  onClick={() => navigateTab(id)}
                  className="devand-classic-row"
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={current ? 1.9 : 1.5} aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </button>
              );
            }

            return (
              <button
                key={id}
                type="button"
                aria-label={label}
                aria-current={current ? 'page' : undefined}
                onClick={() => navigateTab(id)}
                className="devand-orb-btn"
              >
                <Icon className="h-[20px] w-[20px] shrink-0" strokeWidth={current ? 1.9 : 1.5} aria-hidden="true" />
                <span className="devand-orb-tooltip" aria-hidden="true">
                  {label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Utilidades inferiores: Urgencia en 1 toque + Apariencia devand-ui */}
        <div
          className={
            isClassicNav
              ? 'mt-auto flex flex-col gap-1 border-t border-line-pane pt-3'
              : 'mt-auto flex flex-col items-center gap-2'
          }
        >
          {isClassicNav ? (
            <>
              <button
                type="button"
                onClick={() => setModal({ kind: 'urgency' })}
                className="devand-classic-row text-status-danger"
              >
                <AlertTriangle className="h-[18px] w-[18px] shrink-0 text-status-danger" strokeWidth={1.6} aria-hidden="true" />
                <span>Urgencia</span>
              </button>
              <button
                type="button"
                aria-expanded={modal.kind === 'appearance'}
                onClick={() => setModal({ kind: 'appearance' })}
                className="devand-classic-row"
              >
                <Palette className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} aria-hidden="true" />
                <span>Apariencia</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                aria-label="Ruta de urgencia animal"
                onClick={() => setModal({ kind: 'urgency' })}
                className="devand-orb-btn devand-orb-btn--sm text-status-danger"
              >
                <AlertTriangle className="h-[18px] w-[18px] shrink-0 text-status-danger" strokeWidth={1.6} aria-hidden="true" />
                <span className="devand-orb-tooltip" aria-hidden="true">
                  Urgencia
                </span>
              </button>
              <button
                type="button"
                aria-label="Apariencia y tema"
                aria-expanded={modal.kind === 'appearance'}
                onClick={() => setModal({ kind: 'appearance' })}
                className="devand-orb-btn devand-orb-btn--sm"
              >
                <Palette className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} aria-hidden="true" />
                <span className="devand-orb-tooltip" aria-hidden="true">
                  Apariencia
                </span>
              </button>
            </>
          )}
        </div>
      </aside>

      {/* Lienzo principal fluido estilo workspace devand-ui */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Cabecera mínima móvil (solo marca discreta en 1 fila limpia, sin chrome pesado) */}
        <header className="safe-top flex items-center justify-between gap-2 px-4 pt-3 pb-1 md:hidden">
          <button
            type="button"
            onClick={() => navigateTab('adoptar')}
            aria-label="Adopta una Mascotita Tehuacán — Ir a inicio"
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-action text-on-action">
              <BrandMark size={20} />
            </span>
            <span translate="no" className="truncate text-[14px] font-semibold tracking-[-0.02em] text-ink">
              Adopta una Mascotita
            </span>
          </button>
          <span className="devand-chip font-mono text-[11px]">
            <span className="devand-dot devand-dot--success" aria-hidden="true" />
            <span>Demo</span>
          </span>
        </header>

        <main
          id="contenido-principal"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1320px] flex-1 px-4 pb-28 pt-2 outline-none sm:px-6 md:px-8 md:pb-16 md:pt-7"
        >
          {activeTab === 'adoptar' && (
            <AdoptTab
              pets={state.pets}
              activeRefHandle={activeRefHandle}
              initialPetSlug={initialPetSlug}
              onInitialPetHandled={() => setInitialPetSlug(undefined)}
              onSharePet={openShareForPet}
              onGoToSleepover={() => navigateTab('red')}
            />
          )}

          {activeTab === 'fondos' && (
            <FundsTab
              causes={state.causes}
              organizations={state.organizations}
              pledges={state.pledges}
              ally={state.ally}
              onDeclareVoucher={(causeId, amountMxn) => {
                const pledge = buildVoucherPledge(state, { causeId, amountMxn });
                dispatch({ type: 'declare_voucher', pledge });
                return pledge;
              }}
              onSimulateVerifyVoucher={(pledgeId) => {
                dispatch({
                  type: 'verify_voucher',
                  pledgeId,
                  nowIso: new Date().toISOString(),
                });
                showToast('Vale confirmado — meta pública y perfil actualizados', 'success');
              }}
              onRegisterPartner={(businessName, kind) => {
                dispatch({
                  type: 'register_partner',
                  id: Date.now(),
                  businessName,
                  kind,
                  createdAt: new Date().toISOString(),
                });
                showToast('Solicitud de alianza guardada en demo', 'success');
              }}
            />
          )}

          {activeTab === 'red' && (
            <NetworkTab
              organizations={state.organizations}
              campaigns={state.campaigns}
              resolvedScheme={resolvedScheme}
              onUpdateShelterCapacity={(orgId, capacityStatus) => {
                dispatch({ type: 'update_shelter_capacity', orgId, capacityStatus });
                showToast('Semáforo de cupo actualizado', 'info');
              }}
              onSubmitFoster={(name, mode, zone) => {
                dispatch({
                  type: 'submit_foster',
                  id: Date.now(),
                  name,
                  mode,
                  zone,
                  createdAt: new Date().toISOString(),
                });
                showToast('Registro de acogida guardado en demo', 'success');
              }}
              onGoToFunds={() => navigateTab('fondos')}
              onGoToAdopt={() => navigateTab('adoptar')}
            />
          )}

          {activeTab === 'comunidad' && (
            <CommunityTab
              ally={state.ally}
              pets={state.pets}
              adoptedStories={state.adoptedStories}
              refVisits={state.refVisits}
              vaccineCard={state.vaccineCard}
              onUpdateAlly={(patch) => dispatch({ type: 'update_ally', patch })}
              onSharePet={openShareForPet}
              onAddVaccineEntry={(entry) => {
                dispatch({
                  type: 'add_vaccine_entry',
                  entry: { ...entry, id: `vac-${Date.now()}` },
                });
                showToast('Recordatorio agregado a tu cartilla local', 'success');
              }}
              onRemoveVaccineEntry={handleRemoveVaccineEntry}
            />
          )}

          {activeTab === 'estudio' && (
            <StudioInfoTab
              pets={state.pets}
              onPublishDemoPet={(pet) => {
                dispatch({
                  type: 'publish_demo_pet',
                  pet,
                  id: Date.now(),
                  listedAt: new Date().toISOString(),
                });
                showToast(`${pet.name} se publicó en el catálogo demo`, 'success');
              }}
              onUpdatePetStatus={(petId, status) => {
                dispatch({
                  type: 'update_pet_status',
                  petId,
                  status,
                  nowIso: new Date().toISOString(),
                });
                showToast('Estatus actualizado al instante', 'info');
              }}
              onSharePet={openShareForPet}
              onSubmitCitizenPet={(petName, zone) => {
                dispatch({
                  type: 'submit_citizen_pet',
                  id: Date.now(),
                  petName,
                  zone,
                  createdAt: new Date().toISOString(),
                });
                showToast('Caso enviado a bandeja de revisión demo', 'success');
              }}
              onResetDemo={() => {
                dispatch({ type: 'reset_demo' });
                showToast('Datos de demostración restablecidos', 'info');
              }}
            />
          )}
        </main>

        {/* Pie silencioso en escritorio con indicador discreto de estado Demo Fase 0 (sin tapar contenido) */}
        <footer className="hidden border-t border-line-pane px-8 py-4 text-xs text-ink-muted md:block">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="devand-chip font-mono text-[11px]">
                <span className="devand-dot devand-dot--success" aria-hidden="true" />
                <span>Demo Fase 0 · </span>
                <span translate="no" className="text-ink">
                  @adoptaunamascotita_th
                </span>
              </span>
              <span>Proyecto ciudadano independiente y apartidista</span>
            </div>
            <span>Cero custodia en cuenta personal (SAT) · Sin subida de INE (LFPDPPP 2025 / SABG)</span>
          </div>
        </footer>
      </div>

      {/* Dock Píldora Flotante Móvil + Orbes de Acción (1:1 tasks.devand.net) */}
      <div className="devand-mobile-dock-bar">
        <nav aria-label="Navegación móvil" className="devand-mobile-dock">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const current = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-label={label}
                aria-current={current ? 'page' : undefined}
                onClick={() => navigateTab(id)}
                className="devand-dock-item"
              >
                <Icon className="h-[19px] w-[19px] shrink-0" strokeWidth={current ? 2 : 1.6} aria-hidden="true" />
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          aria-label="Ruta de urgencia animal"
          onClick={() => setModal({ kind: 'urgency' })}
          className="devand-dock-fab devand-dock-fab--glass"
        >
          <AlertTriangle className="h-[18px] w-[18px]" strokeWidth={1.7} aria-hidden="true" />
        </button>

        <button
          type="button"
          aria-label="Apariencia y tema"
          aria-expanded={modal.kind === 'appearance'}
          onClick={() => setModal({ kind: 'appearance' })}
          className="devand-dock-fab devand-dock-fab--primary"
        >
          <Palette className="h-[19px] w-[19px]" strokeWidth={1.7} aria-hidden="true" />
        </button>
      </div>

      {/* Modales globales nativos (<dialog> + hoja inferior móvil devand-ui) */}
      <UrgencyModal
        open={modal.kind === 'urgency'}
        onClose={() => setModal({ kind: 'closed' })}
        organizations={state.organizations}
        onNavigateTab={navigateTab}
      />

      <AppearanceModal
        open={modal.kind === 'appearance'}
        onClose={() => setModal({ kind: 'closed' })}
        appearance={appearance}
        resolvedScheme={resolvedScheme}
        onChangeAppearance={updateAppearance}
      />

      <ShareCardModal
        pet={sharePet}
        ally={state.ally}
        onClose={() => setModal({ kind: 'closed' })}
        onCardShared={(pet) => {
          dispatch({ type: 'record_card_shared', petId: pet.id });
        }}
      />
    </div>
  );
}

export default App;
