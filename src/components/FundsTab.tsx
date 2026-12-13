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

  // Derivación pura durante render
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
    <div className="space-y-6 sm:space-y-8">
      {/* Encabezado compacto mobile-first */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-1">
          <p className="text-xs font-medium text-brand-ink">
            Modelo Cero Custodia · $0 en cuentas bancarias personales
          </p>
          <h1 className="text-[22px] font-medium leading-[1.15] tracking-[-0.02em] text-ink sm:text-[28px]">
            Apoya alimento y esterilizaciones con folio directo
          </h1>
          <p className="text-xs leading-relaxed text-ink-secondary sm:text-sm">
            Cada apoyo va directo a una veterinaria aliada, en especie en punto de acopio o a una A.C. formal. Toda meta cerrada publica recibo.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModal({ kind: 'partner', saved: false })}
          className="style-7 primary-container on-primary-container-text rounded-xl slim self-start sm:shrink-0"
        >
          <Building2 className="h-4 w-4" strokeWidth={1.5} />
          <span>Sumar clínica o negocio</span>
        </button>
      </section>

      {/* Cola de confirmación demo (Doble Estado Anti-Fraude) */}
      {pendingDemoPledges.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/75 p-4">
          <h2 className="text-sm font-medium text-amber-950">
            Vales pendientes de confirmación (Doble estado anti-fraude)
          </h2>
          <p className="mt-0.5 text-xs text-amber-900">
            La barra pública solo avanza cuando la veterinaria o administradora confirma el folio.
          </p>
          <div className="mt-3 space-y-2">
            {pendingDemoPledges.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs"
              >
                <div className="tabular-nums">
                  <strong className="font-medium text-ink">{p.folio}</strong> · ${p.amountMxn} MXN · Pendiente
                </div>
                <button
                  type="button"
                  onClick={() => onSimulateVerifyVoucher(p.id)}
                  className="style-7 slim rounded-lg bg-emerald-700 text-white"
                >
                  Simular confirmación
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Causas activas */}
      <section aria-labelledby="active-causes-title" className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="active-causes-title" className="text-base font-medium text-ink sm:text-lg">
            Causas activas en Tehuacán
          </h2>
          <span className="tabular-nums shrink-0 whitespace-nowrap text-xs text-ink-muted">
            {activeCauses.length} metas
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {activeCauses.map((cause) => {
            const pct = Math.min(100, Math.round((cause.coveredAmountMxn / cause.targetAmountMxn) * 100));
            const remaining = Math.max(0, cause.targetAmountMxn - cause.coveredAmountMxn);
            const isInKind = cause.fundingChannel === 'in_kind_store';

            return (
              <article key={cause.id} className="adopta-card flex flex-col p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="rounded-md bg-peach-100 px-2 py-0.5 font-medium text-ink">
                    {cause.causeType === 'community_cer'
                      ? 'Vaquita de Colonia'
                      : isInKind
                        ? 'Entrega en especie'
                        : 'Vale en Veterinaria'}
                  </span>
                  <span className="truncate text-ink-muted">{cause.localityName}</span>
                </div>

                <h3 className="mt-2.5 text-[15px] font-medium leading-snug text-ink">{cause.title}</h3>
                <p className="mt-0.5 text-xs text-ink-muted">Destino: {cause.providerName}</p>

                <div className="mt-3.5 space-y-1.5">
                  <div className="flex items-baseline justify-between text-sm tabular-nums">
                    <span className="font-medium text-ink">
                      ${cause.coveredAmountMxn.toLocaleString('es-MX')} MXN
                    </span>
                    <span className="text-xs text-ink-muted">
                      de ${cause.targetAmountMxn.toLocaleString('es-MX')} ({pct}%)
                    </span>
                  </div>
                  {/* devand-ui linear progress */}
                  <div className="sb-linear-progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                    <div className="sb-linear-progress__bar" style={{ inlineSize: `${pct}%` }} />
                  </div>
                  <p className="tabular-nums text-xs text-ink-muted">
                    {remaining > 0
                      ? `Faltan $${remaining.toLocaleString('es-MX')} MXN · ${cause.verifiedSupportersCount} personas sumadas`
                      : 'Meta cubierta — pendiente de recibo'}
                  </p>
                </div>

                <div className="mt-3.5 space-y-1 rounded-xl bg-paper p-2.5">
                  <p className="text-[11px] font-medium text-ink-muted">Actividad verificada</p>
                  {cause.recentPositiveActivity.slice(0, 2).map((act, i) => (
                    <p key={i} className="text-xs text-ink-secondary">
                      <strong className="font-medium text-ink">{act.displayName}</strong> {act.label}
                      {act.amountMxn ? ` ($${act.amountMxn})` : ''} ·{' '}
                      <span className="text-ink-muted">{act.timeAgo}</span>
                    </p>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => openCauseModal(cause)}
                  className="style-7 primary-container on-primary-container-text slim mt-4 w-full rounded-xl"
                >
                  <HandHeart className="h-4 w-4" strokeWidth={1.5} />
                  <span>{isInKind ? 'Apoyar en especie' : 'Generar folio de vale'}</span>
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Explicación compacta de canales sin saturación contable */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-black/8 bg-white p-3.5 text-xs leading-relaxed text-ink-secondary">
          <strong className="block text-[13px] font-medium text-ink">Aportes desde $30–$100 MXN</strong>
          En especie (1–3 kg de croquetas en punto de acopio local) o mediante <em>Consumo con Causa</em> en negocios amigos.
        </div>
        <div className="rounded-2xl border border-black/8 bg-white p-3.5 text-xs leading-relaxed text-ink-secondary">
          <strong className="block text-[13px] font-medium text-ink">Vales Directos a Veterinaria ($150+ MXN)</strong>
          Montos consolidados por servicio (vacuna, esterilización o Vaquita de Colonia) abonados directo a la clínica con folio.
        </div>
      </div>

      {/* Metas cerradas con recibo transparente */}
      <section aria-labelledby="transparency-title" className="space-y-3">
        <h2 id="transparency-title" className="text-base font-medium text-ink sm:text-lg">
          Metas cumplidas con recibo
        </h2>
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {completedCauses.map((cause) => (
            <article
              key={cause.id}
              className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-white p-4"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <FileCheck2 className="h-4 w-4" strokeWidth={1.5} />
              </div>
              <div className="space-y-1 text-sm">
                <h3 className="font-medium text-ink">{cause.title}</h3>
                <p className="text-xs text-ink-muted">{cause.providerName}</p>
                <p className="flex items-center gap-1.5 pt-0.5 text-xs font-medium text-emerald-800">
                  <Receipt className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                  <span>{cause.transparencyReceiptNote}</span>
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Veterinarias en especie y Negocios Amigos */}
      <section aria-labelledby="sponsors-title" className="space-y-3">
        <div>
          <h2 id="sponsors-title" className="text-base font-medium text-ink sm:text-lg">
            Veterinarias en especie y Negocios Amigos
          </h2>
          <p className="text-xs text-ink-muted sm:text-sm">
            Espacios abiertos para clínicas, comercios locales y empresas de la región (ejemplos en demo)
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {vets.map((vet) => (
            <article key={vet.id} className="adopta-card p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-brand-ink">
                  <Stethoscope className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>
                    {vet.vetSponsorTier === 'tier3_surgery'
                      ? 'Nivel Quirófano Solidario'
                      : 'Nivel Escudo de Salud'}
                  </span>
                </span>
                <span className="rounded-md bg-paper px-2 py-0.5 text-[11px] text-ink-muted ring-1 ring-black/8">
                  Espacio disponible
                </span>
              </div>
              <h3 className="mt-2 text-[15px] font-medium text-ink">{vet.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{vet.description}</p>
            </article>
          ))}

          {sponsors.map((sp) => (
            <article key={sp.id} className="adopta-card p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-ink-secondary">
                  <Store className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>
                    {sp.sponsorTier === 'tier1_corporate'
                      ? 'Empresas ESR / Industria'
                      : sp.sponsorTier === 'tier2_anchor'
                        ? 'Comercio Ancla / Acopio'
                        : 'Plazas, Cafés y Terrazas'}
                  </span>
                </span>
                <span className="rounded-md bg-paper px-2 py-0.5 text-[11px] text-ink-muted ring-1 ring-black/8">
                  Invitación abierta
                </span>
              </div>
              <h3 className="mt-2 text-[15px] font-medium text-ink">{sp.name}</h3>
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

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                        onClick={() => setModal({ ...modal, selectedAmount: Number(amt) })}
                        className={`rounded-xl border p-3 text-left transition-colors duration-150 ${
                          selected
                            ? 'border-ink bg-ink text-white'
                            : 'border-black/10 bg-white text-ink'
                        }`}
                      >
                        <span className="tabular-nums block text-sm font-medium">${amt}</span>
                        <span
                          className={`block text-[11px] ${
                            selected ? 'text-white/80' : 'text-ink-muted'
                          }`}
                        >
                          {desc}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-start gap-2 rounded-xl bg-paper p-3 text-xs text-ink-secondary">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-ink" strokeWidth={1.5} />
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
                  className="style-7 primary-container on-primary-container-text w-full rounded-xl"
                >
                  Generar mi folio (${modal.selectedAmount} MXN)
                </button>
              </>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
                  <p className="text-xs font-medium text-emerald-800">
                    Folio generado (pendiente de confirmación)
                  </p>
                  <p className="tabular-nums mt-1 text-2xl font-semibold tracking-tight text-ink">
                    {modal.createdPledge.folio}
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Presenta o incluye este folio al abonar ${modal.createdPledge.amountMxn} MXN directo en{' '}
                    <strong className="font-medium text-ink">{activeCause.providerName}</strong>.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!modal.createdPledge) return;
                      await navigator.clipboard.writeText(modal.createdPledge.folio);
                      setCopiedFolio(true);
                      showToast('Folio copiado al portapapeles', 'success');
                      setTimeout(() => setCopiedFolio(false), 1800);
                    }}
                    className="style-7 primary-container on-primary-container-text slim flex-1 rounded-xl"
                  >
                    {copiedFolio ? (
                      <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                    ) : (
                      <Copy className="h-4 w-4" strokeWidth={1.5} />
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
                    className="style-7 slim rounded-xl border border-emerald-700 bg-white text-emerald-800"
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
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-700" strokeWidth={1.5} />
            <p className="text-base font-medium text-ink">Registro guardado en modo demo</p>
            <p className="text-sm text-ink-secondary">
              En producción este registro llegará directo a @adoptaunamascotita_th para coordinar la bienvenida y el sello de Negocio Amigo.
            </p>
            <button
              type="button"
              onClick={() => setModal({ kind: 'closed' })}
              className="style-7 primary-container on-primary-container-text slim rounded-xl"
            >
              Entendido
            </button>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!partnerName.trim()) return;
              onRegisterPartner(partnerName.trim(), partnerKind);
              setModal({ kind: 'partner', saved: true });
              setPartnerName('');
            }}
          >
            <div className="space-y-1">
              <label className="sb-field-label" htmlFor="partner-name">
                Nombre de la clínica, comercio o empresa
              </label>
              <input
                id="partner-name"
                type="text"
                required
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
                placeholder="Ej. Veterinaria San Francisco / Café Centro"
                className="style-2"
              />
            </div>
            <div className="space-y-1">
              <label className="sb-field-label" htmlFor="partner-kind">
                ¿Cómo te gustaría sumar?
              </label>
              <select
                id="partner-kind"
                value={partnerKind}
                onChange={(e) => setPartnerKind(e.target.value)}
                className="style-2"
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
            <button
              type="submit"
              className="style-7 primary-container on-primary-container-text w-full rounded-xl"
            >
              Enviar interés de alianza
            </button>
          </form>
        )}
      </ModalDialog>
    </div>
  );
}
