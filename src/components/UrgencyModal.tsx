import { AlertTriangle, Building2, HeartHandshake, ShieldAlert, Stethoscope } from 'lucide-react';
import type { AppTab, Organization } from '../types/domain';
import { ModalDialog } from './ModalDialog';

interface UrgencyModalProps {
  open: boolean;
  onClose: () => void;
  organizations: Organization[];
  onNavigateTab: (tab: AppTab) => void;
}

export function UrgencyModal({ open, onClose, organizations, onNavigateTab }: UrgencyModalProps) {
  const emergencyVets = organizations.filter((o) => o.orgType === 'vet_clinic' && o.emergency24h);
  const publicCenter = organizations.find((o) => o.orgType === 'public_facility');

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="¿Encontraste un animalito herido o en peligro?"
      subtitle="Elige la situación para ver la ruta más rápida en Tehuacán"
      size="wide"
    >
      <div className="space-y-3.5">
        <section className="rounded-xl border border-red-200 bg-red-50/60 p-3.5">
          <div className="flex items-center gap-2 text-red-900">
            <Stethoscope className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <h2 className="text-sm font-medium">1. Herido o atropellado ahora</h2>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary sm:text-sm">
            Acércate despacio de lado, envuélvelo con una cobija o suéter para evitar mordidas por dolor y trasládalo a una clínica con urgencias.
          </p>
          <div className="mt-2.5 space-y-2">
            {emergencyVets.map((vet) => (
              <div
                key={vet.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-black/8 bg-white px-3 py-2 text-xs sm:text-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium text-ink">{vet.name}</p>
                  <p className="text-xs text-ink-muted">
                    {vet.publicZone} · {vet.hours}
                  </p>
                </div>
                <span className="shrink-0 whitespace-nowrap rounded-md bg-red-100 px-2 py-0.5 text-[11px] font-medium text-red-800">
                  Urgencias 24 h
                </span>
              </div>
            ))}
            {publicCenter && (
              <div className="rounded-lg border border-black/8 bg-white px-3 py-2 text-xs sm:text-sm">
                <div className="flex items-center gap-1.5 font-medium text-ink">
                  <Building2 className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                  <span className="min-w-0 break-words">{publicCenter.name}</span>
                </div>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {publicCenter.publicAddress} · {publicCenter.hours}
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
          <div className="flex items-center gap-2 text-amber-950">
            <ShieldAlert className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <h2 className="text-sm font-medium">2. Maltrato, crueldad o abandono activo</h2>
          </div>
          <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-ink-secondary sm:text-sm">
            <li>
              <strong className="font-medium text-ink">Evidencia original:</strong> fotos o video propios (no capturas) con dirección y referencias.
            </li>
            <li>
              <strong className="font-medium text-ink">Vía administrativa:</strong> Bienestar Animal Municipal o{' '}
              <strong className="font-medium text-ink">IBA Puebla</strong> (tus datos quedan reservados).
            </li>
            <li>
              <strong className="font-medium text-ink">Crueldad grave:</strong> denuncia penal ante la{' '}
              <strong className="font-medium text-ink">FGE Puebla</strong> y orientación con{' '}
              <strong className="font-medium text-ink">TAC Una Protección al Entorno, A.C.</strong>
            </li>
          </ol>
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigateTab('red');
            }}
            className="style-6 mt-3"
          >
            Ver directorio en Red Tehuacán
          </button>
        </section>

        <section className="rounded-xl border border-black/8 bg-paper p-3.5">
          <div className="flex items-center gap-2 text-ink">
            <HeartHandshake className="h-4 w-4 shrink-0 text-brand-ink" strokeWidth={1.5} aria-hidden="true" />
            <h2 className="text-sm font-medium">3. Perrito o gatito sano en situación de calle</h2>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary sm:text-sm">
            <span translate="no">@adoptaunamascotita_th</span> no cuenta con refugio físico propio, pero puedes pedir difusión ordenada, revisar refugios con cupo verde o sumar apoyo de alimento.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateTab('estudio');
              }}
              className="style-7 primary-container on-primary-container-text slim rounded-xl"
            >
              Dar en adopción
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateTab('red');
              }}
              className="style-7 surface-container-low slim rounded-xl text-ink"
            >
              Ver refugios y hogares
            </button>
          </div>
        </section>

        <div className="flex items-start gap-2 rounded-lg bg-black/[0.03] px-3 py-2 text-xs text-ink-muted">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>En caso de riesgo inmediato a personas o violencia activa, llama al 911.</span>
        </div>
      </div>
    </ModalDialog>
  );
}
