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
        <section className="devand-card space-y-2.5 p-4">
          <div className="flex items-center gap-2">
            <span className="devand-dot devand-dot--danger" aria-hidden="true" />
            <Stethoscope className="h-4 w-4 shrink-0 text-status-danger" strokeWidth={1.6} aria-hidden="true" />
            <h3 className="text-sm font-semibold text-ink">1. Herido o atropellado ahora</h3>
          </div>
          <p className="text-xs leading-relaxed text-ink-secondary sm:text-sm">
            Acércate despacio de lado, envuélvelo con una cobija o suéter para evitar mordidas por dolor y trasládalo a una clínica con urgencias.
          </p>
          <div className="space-y-2 pt-0.5">
            {emergencyVets.map((vet) => (
              <div
                key={vet.id}
                className="devand-subcard flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs sm:text-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium text-ink">{vet.name}</p>
                  <p className="text-xs text-ink-muted">
                    {vet.publicZone} · {vet.hours}
                  </p>
                </div>
                <span className="devand-chip shrink-0 text-[11px]">
                  <span className="devand-dot devand-dot--danger" aria-hidden="true" />
                  <span>Urgencias 24 h</span>
                </span>
              </div>
            ))}
            {publicCenter && (
              <div className="devand-subcard px-3.5 py-2.5 text-xs sm:text-sm">
                <div className="flex items-center gap-1.5 font-medium text-ink">
                  <Building2 className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
                  <span className="min-w-0 break-words">{publicCenter.name}</span>
                </div>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {publicCenter.publicAddress} · {publicCenter.hours}
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="devand-card space-y-2.5 p-4">
          <div className="flex items-center gap-2">
            <span className="devand-dot devand-dot--warning" aria-hidden="true" />
            <ShieldAlert className="h-4 w-4 shrink-0 text-status-warning" strokeWidth={1.6} aria-hidden="true" />
            <h3 className="text-sm font-semibold text-ink">2. Maltrato, crueldad o abandono activo</h3>
          </div>
          <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-ink-secondary sm:text-sm">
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
            className="devand-btn devand-btn--secondary devand-btn--sm"
          >
            Ver directorio en Red Tehuacán
          </button>
        </section>

        <section className="devand-card space-y-2.5 p-4">
          <div className="flex items-center gap-2">
            <span className="devand-dot devand-dot--accent" aria-hidden="true" />
            <HeartHandshake className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
            <h3 className="text-sm font-semibold text-ink">3. Perrito o gatito sano en situación de calle</h3>
          </div>
          <p className="text-xs leading-relaxed text-ink-secondary sm:text-sm">
            <span translate="no">@adoptaunamascotita_th</span> no cuenta con refugio físico propio, pero puedes pedir difusión ordenada, revisar refugios con cupo verde o sumar apoyo de alimento.
          </p>
          <div className="flex flex-wrap gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateTab('estudio');
              }}
              className="devand-btn devand-btn--primary devand-btn--sm"
            >
              Dar en adopción
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateTab('red');
              }}
              className="devand-btn devand-btn--secondary devand-btn--sm"
            >
              Ver refugios y hogares
            </button>
          </div>
        </section>

        <div className="devand-subcard flex items-start gap-2 px-3.5 py-2.5 text-xs text-ink-muted">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-danger" strokeWidth={1.6} aria-hidden="true" />
          <span>En caso de riesgo inmediato a personas o violencia activa, llama al 911.</span>
        </div>
      </div>
    </ModalDialog>
  );
}
