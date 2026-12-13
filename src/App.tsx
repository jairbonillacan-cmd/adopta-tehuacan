import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  HandHeart,
  Heart,
  MapPin,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { AdoptTab } from './components/AdoptTab';
import { BrandMark } from './components/BrandMark';
import { CommunityTab } from './components/CommunityTab';
import { FundsTab } from './components/FundsTab';
import { NetworkTab } from './components/NetworkTab';
import { ShareCardModal } from './components/ShareCardModal';
import { StudioInfoTab } from './components/StudioInfoTab';
import { UrgencyModal } from './components/UrgencyModal';
import { useToast } from './components/ui/ToastProvider';
import { FEATURES } from './config/features';
import { sanitizeRefHandle, sanitizeSlug } from './lib/sanitize';
import { buildVoucherPledge, useDemoStore } from './state/demoStore';
import type { AppTab, Pet, VaccineCardEntry } from './types/domain';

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
 * Unión discriminada para el modal global (filosofía Lauren Tan):
 * hace matemáticamente imposible abrir dos modales globales al mismo tiempo
 * y guarda `petId` para derivar siempre la ficha actualizada desde el store.
 */
type GlobalModalState =
  | { kind: 'closed' }
  | { kind: 'urgency' }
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

  // Sincronización limpia de pestaña con URL (`?tab=`) y título del documento (WCAG 2.4.2)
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

  // Estado derivado durante render (cero copias desfasadas)
  const sharePet: Pet | null =
    modal.kind === 'share_pet'
      ? (state.pets.find((p) => p.id === modal.petId) ?? modal.previewOverride ?? null)
      : null;

  return (
    <div className="flex min-h-dvh flex-col bg-paper text-ink">
      {/* Enlace accesible para saltar directamente al contenido principal (WCAG 2.4.1) */}
      <a href="#contenido-principal" className="skip-link">
        Saltar al contenido principal
      </a>

      {/* Cinta discreta de 1 línea para transparencia del Modo Demo (ADR-008) */}
      {FEATURES.FF_DEMO_BANNER && (
        <div className="border-b border-peach-200/80 bg-peach-100/70 px-3 py-1 text-center text-[11px] leading-tight text-ink-secondary">
          <span className="font-medium text-ink">Demo Fase 0</span> · Propuesta para{' '}
          <span translate="no" className="font-medium text-brand-ink">
            @adoptaunamascotita_th
          </span>
          <span className="hidden sm:inline"> · Casos ilustrativos y directorio público de Tehuacán</span>
        </div>
      )}

      {/* Cabecera compacta mobile-first (52px en móvil, 60px en escritorio) */}
      <header className="safe-top sticky top-0 z-30 border-b border-black/8 bg-paper/95 backdrop-blur-xs">
        <div className="mx-auto flex h-[52px] max-w-6xl items-center justify-between gap-2 px-3.5 sm:h-[60px] sm:px-6">
          <button
            type="button"
            onClick={() => navigateTab('adoptar')}
            aria-label="Adopta una Mascotita Tehuacán — Ir a inicio"
            className="flex min-w-0 items-center gap-2 rounded-lg text-left"
          >
            <BrandMark size={32} className="shrink-0" />
            <div className="min-w-0 leading-tight">
              <span translate="no" className="block truncate text-sm font-medium tracking-[-0.01em] text-ink sm:text-[15px]">
                Adopta una Mascotita
              </span>
              <span className="hidden text-[11px] text-ink-muted sm:block">
                Tehuacán, Puebla
              </span>
            </div>
          </button>

          {/* Navegación principal escritorio — semántica <nav> con aria-current="page" */}
          <nav aria-label="Navegación principal" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const current = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={current ? 'page' : undefined}
                  onClick={() => navigateTab(id)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium transition-colors duration-150 ${
                    current
                      ? 'bg-peach-100 text-ink ring-1 ring-peach-200/90'
                      : 'text-ink-secondary hover:bg-peach-50 hover:text-ink'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${current ? 'text-brand-ink' : 'text-ink-muted'}`}
                    strokeWidth={current ? 1.85 : 1.5}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Acceso directo de Urgencias en 1 toque (FR-26) */}
          <button
            type="button"
            onClick={() => setModal({ kind: 'urgency' })}
            className="style-6 shrink-0 border-red-200/80 bg-red-50/90 px-3 py-1.5 text-xs font-medium text-red-900"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-700" strokeWidth={1.5} aria-hidden="true" />
            <span>Urgencia</span>
          </button>
        </div>
      </header>

      {/* Contenido principal con respiro compacto arriba en móvil */}
      <main
        id="contenido-principal"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-3.5 pb-24 pt-3.5 outline-none sm:px-6 sm:pt-6 md:pb-14"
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

      {/* Pie sobrio en escritorio */}
      <footer className="hidden border-t border-black/8 bg-white py-5 text-xs text-ink-muted md:block">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6">
          <span>Adopta una Mascotita · Tehuacán — Proyecto ciudadano independiente y apartidista</span>
          <span>Cero custodia en cuenta personal (SAT) · Sin subida de INE (LFPDPPP 2025 / SABG)</span>
        </div>
      </footer>

      {/* Barra inferior móvil con safe-area-inset-bottom */}
      <nav
        aria-label="Navegación móvil"
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-white/95 backdrop-blur-xs md:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map(({ id, shortLabel, icon: Icon }) => {
            const current = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={current ? 'page' : undefined}
                onClick={() => navigateTab(id)}
                className={`mobile-nav-btn relative flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] font-medium transition-colors duration-150 ${
                  current ? 'text-ink' : 'text-ink-muted'
                }`}
              >
                {current && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-brand-ink"
                  />
                )}
                <Icon
                  className={`h-[18px] w-[18px] ${current ? 'text-brand-ink' : 'text-ink-muted'}`}
                  strokeWidth={current ? 1.9 : 1.5}
                  aria-hidden="true"
                />
                <span>{shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modales globales nativos (<dialog> + hoja inferior móvil en devand-ui) */}
      <UrgencyModal
        open={modal.kind === 'urgency'}
        onClose={() => setModal({ kind: 'closed' })}
        organizations={state.organizations}
        onNavigateTab={navigateTab}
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
