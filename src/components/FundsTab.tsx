import { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Copy,
  FileCheck2,
  HandHeart,
  Receipt,
  ShieldCheck,
  Stethoscope,
  Store,
} from 'lucide-react';
import { copyTextSafely } from '../lib/clipboard';
import { formatCountLabel, formatMxn, INPUT_LIMITS, sanitizeText } from '../lib/sanitize';
import { selectPendingPledges } from '../state/demoStore';
import type { AllyProfile, FundingCause, Organization, VoucherPledge } from '../types/domain';
import { ModalDialog } from './ModalDialog';
import { useToast } from './ui/ToastProvider';

interface FundsTabProps {
  causes: FundingCause[];
  organizations: Organization[];
  pledges: VoucherPledge[];
  ally: AllyProfile;
  onDeclareVoucher: (causeId: number, amountMxn: number) => VoucherPledge;
  onSimulateVerifyVoucher: (pledgeId: number) => void;
  onRegisterPartner: (businessName: string, kind: string) => void;
}

type FundsModalState =
  | { kind: 'closed' }
  | { kind: 'cause'; causeId: number; selectedAmount: number; createdPledge: VoucherPledge | null }
  | { kind: 'partner'; saved: boolean };

export function FundsTab({
  causes,
  organizations,
  pledges,
  ally,
  onDeclareVoucher,
  onSimulateVerifyVoucher,
  onRegisterPartner,
}: FundsTabProps) {
  const { showToast } = useToast();
  const [modal, setModal] = useState<FundsModalState>({ kind: 'closed' });
  const [copiedFolio, setCopiedFolio] = useState(false);
  const [partnerName, setPartnerName] = useState('');
  const [partnerKind, setPartnerKind] = useState('Veterinaria patrocinadora en especie');

  const activeCauses = causes.filter((c) => c.status === 'active');
  const completedCauses = causes.filter((c) => c.status === 'completed');
  const vets = organizations.filter((o) => o.orgType === 'vet_clinic');
  const sponsors = organizations.filter((o) => o.orgType === 'sponsor');
  const pendingDemoPledges = selectPendingPledges(pledges);

  const activeCause =
    modal.kind === 'cause' ? (causes.find((c) => c.id === modal.causeId) ?? null) : null;

  const openCauseModal = (cause: FundingCause) => {
    setCopiedFolio(false);
    setModal({
      kind: 'cause',
      causeId: cause.id,
      selectedAmount: cause.fundingChannel === 'in_kind_store' ? 70 : 150,
      createdPledge: null,
    });
  };

  const handleConfirmPledge = () => {
    if (modal.kind !== 'cause') return;
    const pledge = onDeclareVoucher(modal.causeId, modal.selectedAmount);
    setModal({ ...modal, createdPledge: pledge });
    showToast(`Folio ${pledge.folio} generado (pendiente de clínica)`, 'info');
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Cabecera directa de vista */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[24px] font-semibold leading-[1.15] tracking-[-0.025em] text-ink sm:text-[28px]">
            Fondos y vales directos
          </h1>
          <p className="mt-0.5 text-[13px] text-ink-muted sm:text-sm">
            Modelo cero custodia ($0 en cuentas personales) · Pago directo en clínica, en especie o A.C. formal
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModal({ kind: 'partner', saved: false })}
          className="devand-btn devand-btn--primary devand-btn--sm self-start sm:shrink-0"
        >
          <Building2 className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
          <span>Sumar clínica o negocio</span>
        </button>
      </section>

      {/* Cola de confirmación demo (Doble Estado Anti-Fraude) */}
      {pendingDemoPledges.length > 0 && (
        <section className="devand-pane space-y-3 p-4 sm:p-5" aria-live="polite">
          <div className="flex items-center gap-2">
            <span className="devand-dot devand-dot--warning" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-ink">
              Vales pendientes de confirmación (Doble estado anti-fraude)
            </h2>
          </div>
          <p className="text-xs text-ink-secondary">
            La barra pública solo avanza cuando la veterinaria o administradora confirma el folio.
          </p>
          <div className="space-y-2">
            {pendingDemoPledges.map((p) => (
              <div
                key={p.id}
                className="devand-subcard flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 text-xs"
              >
                <div className="font-mono tabular-nums min-w-0 break-words text-ink-secondary">
                  <strong className="font-semibold text-ink" translate="no">
                    {p.folio}
                  </strong>{' '}
                  · {formatMxn(p.amountMxn)} MXN · Pendiente
                </div>
                <button
                  type="button"
                  onClick={() => onSimulateVerifyVoucher(p.id)}
                  className="devand-btn devand-btn--primary devand-btn--sm shrink-0"
                >
                  Simular confirmación
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Panel 1: Causas activas */}
      <section aria-labelledby="active-causes-title" className="devand-pane space-y-4 p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="active-causes-title" className="text-[16px] font-semibold tracking-[-0.015em] text-ink sm:text-[18px]">
            Causas activas en Tehuacán
          </h2>
          <span className="devand-chip font-mono tabular-nums shrink-0 text-[11.5px]">
            {formatCountLabel(activeCauses.length, 'meta', 'metas')}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
          {activeCauses.map((cause) => {
            const pct = Math.min(100, Math.round((cause.coveredAmountMxn / Math.max(1, cause.targetAmountMxn)) * 100));
            const remaining = Math.max(0, cause.targetAmountMxn - cause.coveredAmountMxn);
            const isInKind = cause.fundingChannel === 'in_kind_store';

            return (
              <article key={cause.id} className="devand-card flex min-w-0 flex-col p-4">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="devand-chip text-[11px]">
                    <span className="devand-dot devand-dot--accent" aria-hidden="true" />
                    <span>
                      {cause.causeType === 'community_cer'
                        ? 'Vaquita de colonia'
                        : isInKind
                          ? 'Entrega en especie'
                          : 'Vale en veterinaria'}
                    </span>
                  </span>
                  <span className="min-w-0 truncate text-ink-muted">{cause.localityName}</span>
                </div>

                <h3 className="mt-3 break-words text-[15px] font-semibold leading-snug text-ink">
                  {cause.title}
                </h3>
                <p className="mt-0.5 truncate text-xs text-ink-muted" title={cause.providerName}>
                  Destino: {cause.providerName}
                </p>

                <div className="mt-4 space-y-2">
                  <div className="flex items-baseline justify-between gap-2 font-mono tabular-nums">
                    <span className="text-[15px] font-medium text-ink">{formatMxn(cause.coveredAmountMxn)} MXN</span>
                    <span className="shrink-0 whitespace-nowrap text-xs text-ink-muted">
                      de {formatMxn(cause.targetAmountMxn)} ({pct}%)
                    </span>
                  </div>
                  <div
                    className="devand-progress"
                    role="progressbar"
                    aria-label={`Avance de ${cause.title}: ${pct}%`}
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div className="devand-progress__bar" style={{ inlineSize: `${pct}%` }} />
                  </div>
                  <p className="font-mono tabular-nums text-[11.5px] text-ink-muted">
                    {remaining > 0
                      ? `Faltan ${formatMxn(remaining)} MXN · ${formatCountLabel(cause.verifiedSupportersCount, 'persona sumada', 'personas sumadas')}`
                      : 'Meta cubierta — pendiente de recibo'}
                  </p>
                </div>

                <div className="devand-subcard mt-3.5 space-y-1 p-3">
                  <p className="text-[11px] font-medium text-ink-muted">Actividad verificada</p>
                  {cause.recentPositiveActivity.slice(0, 2).map((act, i) => (
                    <p key={i} className="break-words text-xs text-ink-secondary">
                      <strong className="font-medium text-ink">{act.displayName}</strong> {act.label}
                      {act.amountMxn ? ` (${formatMxn(act.amountMxn)})` : ''} ·{' '}
                      <span className="text-ink-muted">{act.timeAgo}</span>
                    </p>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => openCauseModal(cause)}
                  className="devand-btn devand-btn--primary devand-btn--sm mt-auto w-full mt-4"
                >
                  <HandHeart className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                  <span>{isInKind ? 'Apoyar en especie' : 'Generar folio de vale'}</span>
                </button>
              </article>
            );
          })}
        </div>

        {/* Canales explicados sin ruido */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="devand-subcard p-3.5 text-xs leading-relaxed text-ink-secondary">
            <strong className="block text-[13px] font-medium text-ink">Aportes desde $30–$100 MXN</strong>
            En especie (1–3 kg de croquetas en punto de acopio local) o mediante “Consumo con Causa” en negocios amigos.
          </div>
          <div className="devand-subcard p-3.5 text-xs leading-relaxed text-ink-secondary">
            <strong className="block text-[13px] font-medium text-ink">Vales directos a veterinaria ($150+ MXN)</strong>
            Montos consolidados por servicio (vacuna, esterilización o Vaquita de Colonia) abonados directo a la clínica con folio.
          </div>
        </div>
      </section>

      {/* Panel 2: Metas cerradas con recibo */}
      <section aria-labelledby="transparency-title" className="devand-pane space-y-3.5 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="transparency-title" className="text-[16px] font-semibold tracking-[-0.015em] text-ink sm:text-[18px]">
            Metas cumplidas con recibo
          </h2>
          <span className="devand-chip text-[11px]">
            <span className="devand-dot devand-dot--success" aria-hidden="true" />
            <span>Verificadas</span>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {completedCauses.map((cause) => (
            <article key={cause.id} className="devand-card flex items-start gap-3 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-subtle text-status-success">
                <FileCheck2 className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1 space-y-1 text-sm">
                <h3 className="break-words font-semibold text-ink">{cause.title}</h3>
                <p className="text-xs text-ink-muted">{cause.providerName}</p>
                <p className="flex items-start gap-1.5 pt-0.5 text-xs font-medium text-status-success">
                  <Receipt className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                  <span className="min-w-0 break-words">{cause.transparencyReceiptNote}</span>
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Panel 3: Veterinarias en especie y Negocios Amigos */}
      <section aria-labelledby="sponsors-title" className="devand-pane space-y-4 p-4 sm:p-5">
        <div>
          <h2 id="sponsors-title" className="text-[16px] font-semibold tracking-[-0.015em] text-ink sm:text-[18px]">
            Veterinarias en especie y Negocios Amigos
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted sm:text-[13px]">
            Espacios abiertos para clínicas, comercios locales y empresas de la región (ejemplos en demo)
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {vets.map((vet) => (
            <article key={vet.id} className="devand-card min-w-0 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-accent">
                  <Stethoscope className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                  <span className="truncate">
                    {vet.vetSponsorTier === 'tier3_surgery'
                      ? 'Nivel Quirófano Solidario'
                      : 'Nivel Escudo de Salud'}
                  </span>
                </span>
                <span className="devand-chip text-[11px]">Espacio disponible</span>
              </div>
              <h3 className="mt-2.5 break-words text-[15px] font-semibold text-ink">{vet.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{vet.description}</p>
            </article>
          ))}

          {sponsors.map((sp) => (
            <article key={sp.id} className="devand-card min-w-0 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink-secondary">
                  <Store className="h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
                  <span className="truncate">
                    {sp.sponsorTier === 'tier1_corporate'
                      ? 'Empresas ESR / Industria'
                      : sp.sponsorTier === 'tier2_anchor'
                        ? 'Comercio Ancla / Acopio'
                        : 'Plazas, Cafés y Terrazas'}
                  </span>
                </span>
                <span className="devand-chip text-[11px]">Invitación abierta</span>
              </div>
              <h3 className="mt-2.5 break-words text-[15px] font-semibold text-ink">{sp.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{sp.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Modal: Generar Vale Directo / Apoyo en Especie */}
      <ModalDialog
        open={Boolean(activeCause)}
        onClose={() => setModal({ kind: 'closed' })}
        title={activeCause?.title ?? 'Apoyar causa'}
        subtitle={activeCause ? `Destino directo: ${activeCause.providerName}` : undefined}
      >
        {activeCause && modal.kind === 'cause' && (
          <div className="space-y-4">
            {!modal.createdPledge ? (
              <>
                <p className="text-sm text-ink-secondary">
                  {activeCause.fundingChannel === 'in_kind_store'
                    ? 'Elige el equivalente en croquetas que entregarás directo en el punto de acopio:'
                    : 'Elige el servicio consolidado para generar tu folio directo en la clínica veterinaria:'}
                </p>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Monto del apoyo">
                  {(activeCause.fundingChannel === 'in_kind_store'
                    ? [
                        [35, '1 kg croquetas'],
                        [70, '2 kg croquetas'],
                        [105, '3 kg croquetas'],
                        [210, '6 kg croquetas'],
                      ]
                    : [
                        [150, '1 vacuna'],
                        [200, 'Abono cirugía'],
                        [350, 'Cirugía gato'],
                        [500, 'Vale completo'],
                      ]
                  ).map(([amt, desc]) => {
                    const selected = modal.selectedAmount === amt;
                    return (
                      <button
                        key={amt}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        data-selected={selected}
                        onClick={() => setModal({ ...modal, selectedAmount: Number(amt) })}
                        className={`press-card rounded-2xl border p-3 text-left ${
                          selected
                            ? 'border-transparent bg-action text-on-action'
                            : 'border-line bg-surface-low text-ink'
                        }`}
                      >
                        <span className="font-mono tabular-nums block text-sm font-semibold">
                          {formatMxn(Number(amt))}
                        </span>
                        <span className={`block text-[11px] ${selected ? 'opacity-75' : 'text-ink-muted'}`}>
                          {desc}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="devand-subcard flex items-start gap-2.5 p-3 text-xs text-ink-secondary">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
                  <span>
                    Tu perfil está en modo{' '}
                    <strong className="font-medium text-ink">
                      {ally.visibilityMode === 'impact_and_amount'
                        ? 'Mostrar impacto y monto'
                        : ally.visibilityMode === 'impact_only'
                          ? 'Mostrar solo impacto (sin pesos)'
                          : 'Discreto / anónimo'}
                    </strong>
                    . Puedes cambiarlo en Comunidad.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleConfirmPledge}
                  className="devand-btn devand-btn--primary w-full"
                >
                  Generar mi folio ({formatMxn(modal.selectedAmount)} MXN)
                </button>
              </>
            ) : (
              <div className="space-y-4">
                <div className="devand-subcard p-5 text-center">
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-status-success">
                    <span className="devand-dot devand-dot--success" aria-hidden="true" />
                    <span>Folio generado (pendiente de confirmación)</span>
                  </p>
                  <p
                    translate="no"
                    className="font-mono tabular-nums mt-2 text-2xl font-semibold tracking-tight text-ink"
                  >
                    {modal.createdPledge.folio}
                  </p>
                  <p className="mt-1.5 text-xs text-ink-secondary">
                    Presenta o incluye este folio al abonar {formatMxn(modal.createdPledge.amountMxn)} MXN directo en{' '}
                    <strong className="font-medium text-ink">{activeCause.providerName}</strong>.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!modal.createdPledge) return;
                      const ok = await copyTextSafely(modal.createdPledge.folio);
                      if (ok) {
                        setCopiedFolio(true);
                        showToast('Folio copiado al portapapeles', 'success');
                        window.setTimeout(() => setCopiedFolio(false), 1800);
                      } else {
                        showToast('Copia el folio manualmente', 'info');
                      }
                    }}
                    className="devand-btn devand-btn--primary devand-btn--sm min-w-[140px] flex-1"
                  >
                    {copiedFolio ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                    ) : (
                      <Copy className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                    )}
                    <span>{copiedFolio ? 'Copiado' : 'Copiar folio'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!modal.createdPledge) return;
                      onSimulateVerifyVoucher(modal.createdPledge.id);
                      setModal({ kind: 'closed' });
                    }}
                    className="devand-btn devand-btn--secondary devand-btn--sm"
                  >
                    Simular confirmación (Demo)
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </ModalDialog>

      {/* Modal: Registrar Clínica o Negocio */}
      <ModalDialog
        open={modal.kind === 'partner'}
        onClose={() => setModal({ kind: 'closed' })}
        title="Sumar mi clínica o negocio en Tehuacán"
        subtitle="Sin cuotas ocultas — apoyo en especie, vales directos o evento con causa"
      >
        {modal.kind === 'partner' && modal.saved ? (
          <div className="space-y-3 py-2 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-status-success" strokeWidth={1.6} aria-hidden="true" />
            <p className="text-base font-medium text-ink">Registro guardado en modo demo</p>
            <p className="text-sm text-ink-secondary">
              En producción este registro llegará directo a <span translate="no">@adoptaunamascotita_th</span> para coordinar la bienvenida y el sello de Negocio Amigo.
            </p>
            <button
              type="button"
              onClick={() => setModal({ kind: 'closed' })}
              className="devand-btn devand-btn--primary devand-btn--sm"
            >
              Entendido
            </button>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const cleanName = sanitizeText(partnerName, INPUT_LIMITS.businessName);
              if (!cleanName) return;
              onRegisterPartner(cleanName, partnerKind);
              setModal({ kind: 'partner', saved: true });
              setPartnerName('');
            }}
          >
            <div className="space-y-1.5">
              <label className="sb-field-label" htmlFor="partner-name">
                Nombre de la clínica, comercio o empresa
              </label>
              <input
                id="partner-name"
                name="partner_name"
                type="text"
                autoComplete="organization"
                enterKeyHint="next"
                maxLength={INPUT_LIMITS.businessName}
                required
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
                placeholder="Ej. Veterinaria San Francisco / Café Centro…"
                className="devand-input"
              />
            </div>
            <div className="space-y-1.5">
              <label className="sb-field-label" htmlFor="partner-kind">
                ¿Cómo te gustaría sumar?
              </label>
              <select
                id="partner-kind"
                name="partner_kind"
                value={partnerKind}
                onChange={(e) => setPartnerKind(e.target.value)}
                className="devand-input"
              >
                <option value="Veterinaria patrocinadora en especie">
                  Veterinaria: vacunas, curaciones o 1ª revisión a adultos
                </option>
                <option value="Punto de acopio de croquetas">
                  Autoservicio / Tienda: punto de acopio “Dona 1 kg al pagar”
                </option>
                <option value="Consumo con Causa / Sede de Domingo de Adultos">
                  Restaurante / Café / Plaza: Consumo con Causa o sede pet-friendly
                </option>
                <option value="Empresa ESR — Voluntariado o Lote de Esterilizaciones">
                  Empresa / Industria: Croquetón interno, especie o lote de vales
                </option>
              </select>
            </div>
            <button type="submit" className="devand-btn devand-btn--primary w-full">
              Enviar interés de alianza
            </button>
          </form>
        )}
      </ModalDialog>
    </div>
  );
}
