import { useEffect, useState } from 'react';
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
import { buildVoucherPledge, useDemoStore } from './state/demoStore';
import type { AppTab, Pet } from './types/domain';

const NAV_ITEMS: ReadonlyArray<{
  id: AppTab;
  label: string;
  shortLabel: string;
  icon: typeof Heart;
}> = [
  { id: 'adoptar', label: 'Adoptar', shortLabel: 'Adoptar', icon: Heart },
  { id: 'fondos', label: 'Fondos', shortLabel: 'Fondos', icon: HandHeart },
  { id: 'red', label: 'Red y Mapa', shortLabel: 'Mapa', icon: MapPin },
  { id: 'comunidad', label: 'Comunidad', shortLabel: 'Perfil', icon: Users },
  { id: 'estudio', label: 'Estudio', shortLabel: 'Estudio', icon: SlidersHorizontal },
];

/**
 * Unión discriminada para el modal global (filosofía Lauren Tan):
 * hace matemáticamente imposible abrir dos modales globales al mismo tiempo
 * y guarda `petId` para derivar siempre la ficha actualizada desde el store.
 */
type GlobalModalState =
  | { kind: 'closed' }
  | { kind: 'urgency' }
  | { kind: 'share_pet'; petId: number; previewOverride?: Pet };

function readInitialRefHandle(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('ref')?.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 32);
  return raw || undefined;
}

export function App() {
  const { state, dispatch } = useDemoStore();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AppTab>('adoptar');
  const [modal, setModal] = useState<GlobalModalState>({ kind: 'closed' });
  const [activeRefHandle] = useState<string | undefined>(readInitialRefHandle);

  // Registro único de visita por enlace compartido ?ref=<usuario> (ADR-006)
  useEffect(() => {
    if (!activeRefHandle) return;
    const visitKey = `adopta_ref_seen_${activeRefHandle}`;
    if (!sessionStorage.getItem(visitKey)) {
      sessionStorage.setItem(visitKey, '1');
      dispatch({ type: 'record_ref_visit', handle: activeRefHandle });
    }
  }, [activeRefHandle, dispatch]);

  const openShareForPet = (pet: Pet) => {
    const existsInCatalog = state.pets.some((p) => p.id === pet.id);
    setModal({
      kind: 'share_pet',
      petId: pet.id,
      previewOverride: existsInCatalog ? undefined : pet,
    });
  };

  // Estado derivado durante render (cero copias desfasadas)
  const sharePet: Pet | null =
    modal.kind === 'share_pet'
      ? (state.pets.find((p) => p.id === modal.petId) ?? modal.previewOverride ?? null)
      : null;

  return (
    <div className="flex min-h-dvh flex-col bg-paper text-ink">
      {/* Cinta discreta de 1 línea para transparencia del Modo Demo (ADR-008) */}
      {FEATURES.FF_DEMO_BANNER && (
        <div className="border-b border-peach-200/80 bg-peach-100/70 px-3 py-1 text-center text-[11px] leading-tight text-ink-secondary">
          <span className="font-medium text-ink">Demo Fase 0</span> · Propuesta para{' '}
          <span className="font-medium text-brand-ink">@adoptaunamascotita_th</span>
          <span className="hidden sm:inline"> · Casos ilustrativos y directorio público de Tehuacán</span>
        </div>
      )}

      {/* Cabecera compacta mobile-first (52px en móvil, 60px en escritorio) */}
      <header className="safe-top sticky top-0 z-30 border-b border-black/8 bg-paper/95 backdrop-blur-xs">
        <div className="mx-auto flex h-[52px] max-w-6xl items-center justify-between gap-2 px-3.5 sm:h-[60px] sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('adoptar')}
            className="flex min-w-0 items-center gap-2 text-left"
          >
            <BrandMark size={32} />
            <div className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-medium tracking-[-0.01em] text-ink sm:text-[15px]">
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
                  onClick={() => setActiveTab(id)}
                  className={`relative inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium transition-colors duration-150 ${
                    current
                      ? 'bg-peach-100 text-ink'
                      : 'text-ink-secondary hover:bg-peach-50 hover:text-ink'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.5} />
                  <span>{label}</span>
                  {current && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 -bottom-[11px] h-0.5 rounded-full bg-brand-ink"
                    />
                  )}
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
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-700" strokeWidth={1.5} />
            <span>Urgencia</span>
          </button>
        </div>
      </header>

      {/* Contenido principal con respiro compacto arriba en móvil */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 pb-24 pt-3.5 sm:px-6 sm:pt-6 md:pb-14">
        {activeTab === 'adoptar' && (
          <AdoptTab
            pets={state.pets}
            activeRefHandle={activeRefHandle}
            onSharePet={openShareForPet}
            onGoToSleepover={() => setActiveTab('red')}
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
            onGoToFunds={() => setActiveTab('fondos')}
            onGoToAdopt={() => setActiveTab('adoptar')}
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
            onRemoveVaccineEntry={(id) => {
              dispatch({ type: 'remove_vaccine_entry', id });
              showToast('Recordatorio eliminado', 'info');
            }}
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
                onClick={() => setActiveTab(id)}
                className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] font-medium transition-colors duration-150 ${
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
        onNavigateTab={setActiveTab}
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
