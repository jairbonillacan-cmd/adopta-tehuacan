import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Copy,
  FilePlus2,
  HelpCircle,
  Image as ImageIcon,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { OFFICIAL_HIGHLIGHTS } from '../data/seedTehuacan';
import { copyTextSafely } from '../lib/clipboard';
import { buildFacebookGroupCopy, buildInstagramCopy, buildShortReelScript } from '../lib/hashtagsAndCopy';
import { INPUT_LIMITS, sanitizeText, stripExifAndResizeImage } from '../lib/sanitize';
import type { Pet, PetLifeStage, PetSex, PetSpecies, PetStatus } from '../types/domain';
import { ModalDialog } from './ModalDialog';
import { Disclosure } from './ui/Disclosure';
import { PetPhoto } from './ui/PetPhoto';
import { SegmentedTabs } from './ui/SegmentedTabs';
import { useToast } from './ui/ToastProvider';

interface StudioInfoTabProps {
  pets: Pet[];
  onPublishDemoPet: (pet: Omit<Pet, 'id' | 'listedAt'>) => void;
  onUpdatePetStatus: (petId: number, status: PetStatus) => void;
  onSharePet: (pet: Pet) => void;
  onSubmitCitizenPet: (petName: string, zone: string) => void;
  onResetDemo: () => void;
}

const CITIZEN_DRAFT_KEY = 'adopta_th_submit_pet_draft_v1';

const SUBTAB_OPTIONS = [
  { value: 'studio', label: 'Estudio', icon: <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" /> },
  { value: 'info', label: 'Dudas', icon: <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" /> },
  { value: 'dar', label: 'Dar en adopción', icon: <FilePlus2 className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" /> },
] as const;

export function StudioInfoTab({
  pets,
  onPublishDemoPet,
  onUpdatePetStatus,
  onSharePet,
  onSubmitCitizenPet,
  onResetDemo,
}: StudioInfoTabProps) {
  const { showToast } = useToast();
  const [subTab, setSubTab] = useState<'studio' | 'info' | 'dar'>('studio');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const [name, setName] = useState('Bambi');
  const [species, setSpecies] = useState<PetSpecies>('dog');
  const [sex, setSex] = useState<PetSex>('female');
  const [lifeStage, setLifeStage] = useState<PetLifeStage>('adult');
  const [isSterilized, setIsSterilized] = useState(true);
  const [isBondedPair, setIsBondedPair] = useState(false);
  const [publicZone, setPublicZone] = useState('Tehuacán Centro');
  const [story, setStory] = useState(
    'Rescatada en Tehuacán, muy tranquila en casa, convive bien con adultos y niños y ya camina con correa.',
  );
  const [photoPreview, setPhotoPreview] = useState('/pets/canela.jpg');
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [citizenName, setCitizenName] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CITIZEN_DRAFT_KEY) || '{}') as { name?: string };
      return sanitizeText(saved.name, INPUT_LIMITS.name);
    } catch {
      return '';
    }
  });
  const [citizenZone, setCitizenZone] = useState('San Lorenzo Teotipilco');
  const [citizenNotes, setCitizenNotes] = useState('');
  const [citizenSubmitted, setCitizenSubmitted] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CITIZEN_DRAFT_KEY, JSON.stringify({ name: citizenName, zone: citizenZone }));
    } catch {
      // Ignore storage restrictions
    }
  }, [citizenName, citizenZone]);

  const cleanName = sanitizeText(name, INPUT_LIMITS.name) || 'Mascotita';
  const cleanZone = sanitizeText(publicZone, INPUT_LIMITS.zone) || 'Tehuacán';
  const cleanStory = sanitizeText(story, INPUT_LIMITS.story);

  const draftPet: Pet = {
    id: 9999,
    slug: cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mascotita-demo',
    organizationId: null,
    sourceLabel: `Publicado en Estudio · ${cleanZone}`,
    name: cleanName,
    species,
    sex,
    lifeStage,
    ageDisplay: lifeStage === 'senior' ? '7 años aprox.' : lifeStage === 'adult' ? '3 años aprox.' : '5 meses aprox.',
    isBondedPair,
    isSpecialNeeds: false,
    isSterilized,
    isVaccinated: true,
    hasAdultVetBonus: lifeStage !== 'young',
    eligibleForSleepover: species === 'dog' && lifeStage !== 'young',
    status: 'available',
    moderationStatus: 'approved',
    vibeTags: [
      'tranquilo',
      ...(isSterilized ? (['esterilizado'] as const) : []),
      ...(isBondedPair ? (['pareja_junta'] as const) : []),
    ],
    adultSuperpowers:
      lifeStage !== 'young'
        ? ['Personalidad definida y tranquila', isSterilized ? 'Ya esterilizado y sano' : 'Sano y listo para hogar']
        : ['Sociable y cariñoso', 'Compromiso de esterilización'],
    story: cleanStory,
    publicZone: cleanZone,
    photoUrl: photoPreview,
    listedAt: new Date().toISOString(),
  };

  const igCopy = buildInstagramCopy(draftPet);
  const fbCopy = buildFacebookGroupCopy(draftPet);
  const reelScript = buildShortReelScript(draftPet);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    try {
      const cleanedDataUrl = await stripExifAndResizeImage(file);
      setPhotoPreview(cleanedDataUrl);
      showToast('Foto cargada sin metadatos GPS (EXIF eliminado)', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo procesar la foto.';
      setPhotoError(message);
      showToast(message, 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleCopy = async (key: string, text: string, label: string) => {
    const ok = await copyTextSafely(text);
    if (ok) {
      setCopiedKey(key);
      showToast(`${label} copiado`, 'success');
      window.setTimeout(() => setCopiedKey(null), 1800);
    } else {
      showToast('Selecciona y copia el texto manualmente', 'info');
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Cabecera estilo tasks.devand.net */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold leading-[1.15] tracking-[-0.025em] text-ink sm:text-[28px]">
            Estudio y gestión
          </h1>
          <p className="mt-0.5 text-[13px] text-ink-muted sm:text-sm">
            Publicación rápida, guía de requisitos y bandeja ciudadana
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConfirmResetOpen(true)}
          className="devand-btn devand-btn--secondary devand-btn--sm self-start sm:shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
          <span>Reiniciar demo</span>
        </button>
      </div>

      <SegmentedTabs
        ariaLabel="Secciones del estudio y guía"
        options={SUBTAB_OPTIONS}
        value={subTab}
        onChange={(next) => {
          if (next === 'dar') setCitizenSubmitted(false);
          setSubTab(next);
        }}
        className="w-fit max-w-full"
      />

      {/* Subvista 1: Estudio Express (2 paneles paralelos estilo tasks.devand.net) */}
      {subTab === 'studio' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="devand-pane min-w-0 space-y-4 p-5">
              <div>
                <h2 className="text-[17px] font-semibold text-ink">
                  Estudio Express para administradoras
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Una sola carga genera tarjeta PNG sin etiqueta de IA, textos con hashtags correctos y ficha en el catálogo.
                </p>
              </div>

              <div className="devand-subcard p-3.5 text-xs text-ink-secondary">
                <p className="flex items-center gap-1.5 font-medium text-ink">
                  <Camera className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
                  <span>Tips de foto para adultos y pelaje oscuro</span>
                </p>
                <p className="mt-1 leading-relaxed">
                  Luz natural de frente para destacar sus ojos · Video de 10 s a su altura · Toma la foto en casa o patio, nunca tras rejas. Al cargar aquí eliminamos la ubicación GPS (EXIF) automáticamente.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="sb-field-label" htmlFor="st-name">
                    Nombre
                  </label>
                  <input
                    id="st-name"
                    name="studio_pet_name"
                    type="text"
                    maxLength={INPUT_LIMITS.name}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="devand-input"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="sb-field-label" htmlFor="st-zone">
                    Zona en Tehuacán
                  </label>
                  <input
                    id="st-zone"
                    name="studio_pet_zone"
                    type="text"
                    maxLength={INPUT_LIMITS.zone}
                    value={publicZone}
                    onChange={(e) => setPublicZone(e.target.value)}
                    className="devand-input"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="sb-field-label" htmlFor="st-species">
                    Especie (ajusta hashtags)
                  </label>
                  <select
                    id="st-species"
                    name="studio_species"
                    value={species}
                    onChange={(e) => setSpecies(e.target.value as PetSpecies)}
                    className="devand-input"
                  >
                    <option value="dog">Perro</option>
                    <option value="cat">Gato</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="sb-field-label" htmlFor="st-stage">
                    Etapa
                  </label>
                  <select
                    id="st-stage"
                    name="studio_life_stage"
                    value={lifeStage}
                    onChange={(e) => setLifeStage(e.target.value as PetLifeStage)}
                    className="devand-input"
                  >
                    <option value="adult">Adulto</option>
                    <option value="senior">Senior (+7 años)</option>
                    <option value="young">Joven / cachorro</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="sb-field-label" htmlFor="st-sex">
                    Sexo
                  </label>
                  <select
                    id="st-sex"
                    name="studio_sex"
                    value={sex}
                    onChange={(e) => setSex(e.target.value as PetSex)}
                    className="devand-input"
                  >
                    <option value="female">Hembra</option>
                    <option value="male">Macho</option>
                    <option value="pair">Pareja</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="sb-field-label" htmlFor="st-photo">
                    Foto real (JPG/PNG/WebP)
                  </label>
                  <input
                    id="st-photo"
                    name="studio_photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    aria-describedby={photoError ? 'st-photo-err' : undefined}
                    onChange={handlePhotoUpload}
                    className="devand-input text-xs"
                  />
                  {photoError && (
                    <p id="st-photo-err" role="alert" className="text-xs text-status-danger">
                      {photoError}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-ink-secondary">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    name="studio_sterilized"
                    checked={isSterilized}
                    onChange={(e) => setIsSterilized(e.target.checked)}
                    className="h-4 w-4"
                  />
                  <span>Ya esterilizado</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    name="studio_bonded_pair"
                    checked={isBondedPair}
                    onChange={(e) => setIsBondedPair(e.target.checked)}
                    className="h-4 w-4"
                  />
                  <span>Se van juntos (pareja)</span>
                </label>
              </div>

              <div className="space-y-1.5">
                <label className="sb-field-label" htmlFor="st-story">
                  Historia breve y carácter
                </label>
                <textarea
                  id="st-story"
                  name="studio_story"
                  rows={3}
                  maxLength={INPUT_LIMITS.story}
                  value={story}
                  onChange={(e) => setStory(e.target.value)}
                  className="devand-input sb-autogrow"
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => onSharePet(draftPet)}
                  className="devand-btn devand-btn--secondary devand-btn--sm"
                >
                  <ImageIcon className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
                  <span>Tarjeta PNG (9:16 / 1:1)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const { id: _id, listedAt: _listedAt, ...rest } = draftPet;
                    onPublishDemoPet(rest);
                  }}
                  className="devand-btn devand-btn--primary devand-btn--sm"
                >
                  Publicar en catálogo demo
                </button>
              </div>
            </div>

            <div className="devand-pane min-w-0 space-y-4 p-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-ink">Texto Instagram (5 hashtags correctos)</h2>
                  <button
                    type="button"
                    onClick={() => handleCopy('ig', igCopy, 'Texto para Instagram')}
                    className="devand-btn devand-btn--secondary devand-btn--sm min-w-[96px]"
                  >
                    {copiedKey === 'ig' ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-status-success" strokeWidth={1.8} aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                    )}
                    <span>{copiedKey === 'ig' ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
                <pre className="devand-subcard whitespace-pre-wrap break-words p-3.5 font-sans text-xs leading-relaxed text-ink-secondary">
                  {igCopy}
                </pre>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-ink">Texto Grupos de Facebook Tehuacán</h2>
                  <button
                    type="button"
                    onClick={() => handleCopy('fb', fbCopy, 'Texto para Facebook')}
                    className="devand-btn devand-btn--secondary devand-btn--sm min-w-[96px]"
                  >
                    {copiedKey === 'fb' ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-status-success" strokeWidth={1.8} aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                    )}
                    <span>{copiedKey === 'fb' ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
                <pre className="devand-subcard whitespace-pre-wrap break-words p-3.5 font-sans text-xs leading-relaxed text-ink-secondary">
                  {fbCopy}
                </pre>
              </div>

              <div className="devand-subcard space-y-1.5 p-3.5">
                <h2 className="text-xs font-semibold text-ink">Guion sugerido de Reel (10–12 s)</h2>
                {reelScript.map((line) => (
                  <p key={line} className="text-xs leading-relaxed text-ink-secondary">
                    {line}
                  </p>
                ))}
              </div>
            </div>
          </div>

          <section className="devand-pane p-5">
            <h2 className="text-[16px] font-semibold text-ink">
              Cambiar estatus en 1 toque (adiós a “¿sigue disponible?”)
            </h2>
            <div className="mt-3 divide-y divide-line">
              {pets.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2.5 py-3 text-sm">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <PetPhoto
                      src={p.photoUrl}
                      name={p.name}
                      alt={p.name}
                      width={40}
                      height={40}
                      loading="lazy"
                      className="h-10 w-10 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{p.name}</p>
                      <p className="truncate text-xs text-ink-muted">{p.publicZone}</p>
                    </div>
                  </div>
                  <div
                    role="group"
                    aria-label={`Estatus de ${p.name}`}
                    className="inline-flex shrink-0 rounded-full border border-line bg-surface-low p-0.5 text-xs"
                  >
                    {(
                      [
                        ['available', 'Disponible'],
                        ['in_process', 'En proceso'],
                        ['adopted', 'Adoptado'],
                      ] as const
                    ).map(([st, label]) => (
                      <button
                        key={st}
                        type="button"
                        aria-pressed={p.status === st}
                        onClick={() => onUpdatePetStatus(p.id, st)}
                        className={`rounded-full px-3 py-1 font-medium transition-colors duration-150 ${
                          p.status === st ? 'bg-action text-on-action' : 'text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Subvista 2: Destacadas reales + Acordeón devand-ui */}
      {subTab === 'info' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="devand-pane space-y-4 p-5">
            <h2 className="text-[17px] font-semibold text-ink">Requisitos de adopción responsable</h2>
            <ul className="space-y-2.5 text-sm text-ink-secondary">
              {OFFICIAL_HIGHLIGHTS.requisitos.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="border-t border-line pt-4">
              <h3 className="text-base font-semibold text-ink">¿Cómo puedes ayudar hoy?</h3>
              <p className="mt-1 text-xs font-medium text-accent">{OFFICIAL_HIGHLIGHTS.motto}</p>
              <ul className="mt-2.5 space-y-2 text-sm text-ink-secondary">
                {OFFICIAL_HIGHLIGHTS.comoAyudar.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="devand-dot devand-dot--accent mt-2" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="devand-pane space-y-3 p-5">
            <h2 className="text-[17px] font-semibold text-ink">Dudas frecuentes</h2>
            <div className="space-y-2">
              {OFFICIAL_HIGHLIGHTS.dudas.map((faq, idx) => (
                <Disclosure
                  key={faq.q}
                  groupName="dudas-tehuacan"
                  defaultOpen={idx === 0}
                  summary={<span className="text-sm font-medium text-ink">{faq.q}</span>}
                >
                  <p className="text-xs leading-relaxed text-ink-secondary">{faq.a}</p>
                </Disclosure>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Subvista 3: Formulario ciudadano Dar en adopción */}
      {subTab === 'dar' && (
        <div className="devand-pane mx-auto max-w-xl p-5 sm:p-6">
          <h2 className="text-[18px] font-semibold text-ink">Quiero dar una mascota en adopción</h2>
          <p className="mt-1 text-xs text-ink-secondary sm:text-sm">
            Envía los datos completos en una sola vez. Cada caso pasa por validación de{' '}
            <span translate="no">@adoptaunamascotita_th</span> antes de publicarse.
          </p>

          {citizenSubmitted ? (
            <div
              role="status"
              aria-live="polite"
              className="devand-subcard mt-5 space-y-2.5 p-5 text-center"
            >
              <CheckCircle2 className="mx-auto h-8 w-8 text-status-success" strokeWidth={1.6} aria-hidden="true" />
              <p className="text-sm font-medium text-ink">Solicitud enviada a revisión (Demo)</p>
              <p className="text-xs text-ink-secondary">
                Ninguna ficha se publica sin validación previa para garantizar datos reales en Tehuacán.
              </p>
            </div>
          ) : (
            <form
              className="mt-4 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                const safeName = sanitizeText(citizenName, INPUT_LIMITS.name);
                const safeZone = sanitizeText(citizenZone, INPUT_LIMITS.zone) || 'Tehuacán';
                if (!safeName) return;
                onSubmitCitizenPet(safeName, safeZone);
                setCitizenSubmitted(true);
                setCitizenName('');
                setCitizenNotes('');
              }}
            >
              <div className="space-y-1.5">
                <label className="sb-field-label" htmlFor="c-name">
                  Nombre o apodo de la mascota
                </label>
                <input
                  id="c-name"
                  name="citizen_pet_name"
                  type="text"
                  maxLength={INPUT_LIMITS.name}
                  enterKeyHint="next"
                  required
                  value={citizenName}
                  onChange={(e) => setCitizenName(e.target.value)}
                  placeholder="Ej. Pelusa…"
                  className="devand-input"
                />
              </div>
              <div className="space-y-1.5">
                <label className="sb-field-label" htmlFor="c-zone">
                  Colonia o junta auxiliar en Tehuacán
                </label>
                <input
                  id="c-zone"
                  name="citizen_pet_zone"
                  type="text"
                  maxLength={INPUT_LIMITS.zone}
                  enterKeyHint="next"
                  required
                  value={citizenZone}
                  onChange={(e) => setCitizenZone(e.target.value)}
                  className="devand-input"
                />
              </div>
              <div className="space-y-1.5">
                <label className="sb-field-label" htmlFor="c-notes">
                  Salud, esterilización y carácter
                </label>
                <textarea
                  id="c-notes"
                  name="citizen_pet_notes"
                  rows={3}
                  maxLength={INPUT_LIMITS.story}
                  required
                  value={citizenNotes}
                  onChange={(e) => setCitizenNotes(e.target.value)}
                  placeholder="Cuenta si ya está esterilizado/vacunado, cómo convive y tu contacto…"
                  className="devand-input sb-autogrow"
                />
              </div>
              <button type="submit" className="devand-btn devand-btn--primary w-full">
                Enviar a revisión de @adoptaunamascotita_th
              </button>
            </form>
          )}
        </div>
      )}

      {/* Modal de confirmación antes de acción destructiva */}
      <ModalDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="¿Reiniciar los datos de demostración?"
        subtitle="Se restablecerán los vales, estatus, perfil de aliado y recordatorios locales de este dispositivo"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-secondary">
            Volverás al catálogo inicial de Tehuacán para comenzar una nueva demostración desde cero.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="devand-btn devand-btn--secondary devand-btn--sm"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                setConfirmResetOpen(false);
              }}
              className="devand-btn devand-btn--danger-solid devand-btn--sm"
            >
              Sí, reiniciar demo
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
