import { useMemo, useRef, useState, type FormEvent } from 'react';
import { CheckIcon, ChevronDownIcon, MapPinIcon, SearchIcon, ShieldCheckIcon } from 'lucide-react';
import type { EntryProfileVM, ProfilePatch } from '@/contracts/models';
import {
  formatComunaCity,
  parseComunaFromCity,
  searchComunas,
  type ComunaChile,
} from '@/v2/comunas-chile';
import {
  BODY_TYPE_OPTIONS,
  ETHNICITY_OPTIONS,
  GENDER_IDENTITY_OPTIONS,
  HIV_STATUS_OPTIONS,
  MEETING_PLACE_OPTIONS,
  ORIENTATION_EXAMPLES,
  PRACTICE_PREFERENCES,
  PROFILE_TAGS,
  RELATIONSHIP_STATUS_OPTIONS,
  SERVER_PRACTICE_VALUES,
  SEXUAL_ROLES,
  readEntryProfile,
  writeEntryProfile,
  type PracticePreference,
  type ProfileTag,
  type SexualRole,
} from '@/v2/entry-profile';
import { useApp, useMutation } from '@/v2/runtime';
import { cn } from '@/lib/utils';
import { OperationalButton } from './ui/OperationalButton';
import { Checkbox } from './ui/FormControls';
import { FormAlert } from './layout/FormAlert';

export function EntryProfileForm({
  profileId,
  initialCity,
  displayName,
  serverValues,
  onSaved,
  submitLabel = 'Guardar y entrar a Principal',
  compact = false,
}: {
  profileId: string;
  initialCity: string | null;
  displayName?: string;
  serverValues?: EntryProfileVM | null;
  onSaved: () => void;
  submitLabel?: string;
  compact?: boolean;
}) {
  const existing = useMemo(() => readEntryProfile(profileId), [profileId]);
  const initialComuna = useMemo(
    () => (existing ? parseComunaFromCity(existing.comunaCut) : parseComunaFromCity(initialCity)),
    [existing, initialCity],
  );

  const [query, setQuery] = useState(initialComuna ? `${initialComuna.nombre} · ${initialComuna.region}` : '');
  const [selectedComuna, setSelectedComuna] = useState<ComunaChile | null>(initialComuna);
  const [showList, setShowList] = useState(false);
  const [role, setRole] = useState<SexualRole | ''>((existing?.role ?? serverValues?.role ?? '') as SexualRole | '');
  const [practices, setPractices] = useState<PracticePreference[]>(existing ? [...existing.practices] : ((serverValues?.practices ?? []) as PracticePreference[]));
  const [tags, setTags] = useState<ProfileTag[]>(existing?.tags ? [...existing.tags] : []);
  const [orientation, setOrientation] = useState(existing?.orientation ?? serverValues?.orientation ?? '');
  const [genderIdentity, setGenderIdentity] = useState(existing?.genderIdentity ?? serverValues?.genderIdentity ?? '');
  const [age, setAge] = useState(existing?.age ? String(existing.age) : '');
  const [heightCm, setHeightCm] = useState(existing?.heightCm ? String(existing.heightCm) : '');
  const [weightKg, setWeightKg] = useState(existing?.weightKg ? String(existing.weightKg) : '');
  const [ethnicity, setEthnicity] = useState(existing?.ethnicity ?? '');
  const [bodyType, setBodyType] = useState(existing?.bodyType ?? '');
  const [relationshipStatus, setRelationshipStatus] = useState(existing?.relationshipStatus ?? '');
  const [meetingPlace, setMeetingPlace] = useState(existing?.meetingPlace ?? '');
  const [hivStatus, setHivStatus] = useState(existing?.hivStatus ?? '');
  const [lastHivTestDate, setLastHivTestDate] = useState(existing?.lastHivTestDate ?? '');
  const [practicesOpen, setPracticesOpen] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [healthOpen, setHealthOpen] = useState(false);
  const [shareRoleBadge, setShareRoleBadge] = useState(existing?.shareRoleBadge ?? serverValues?.shareRoleBadge ?? false);
  const [touched, setTouched] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const comunaInputRef = useRef<HTMLInputElement>(null);

  const { bumpScope } = useApp();
  const updateProfile = useMutation('profile.updateOwn');
  const matches = useMemo(() => searchComunas(query, 10), [query]);

  const togglePractice = (pref: PracticePreference) => {
    setPractices((prev) => (prev.includes(pref) ? prev.filter((item) => item !== pref) : [...prev, pref]));
  };

  const toggleTag = (tag: ProfileTag) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setSaveError(null);
    if (!selectedComuna) {
      comunaInputRef.current?.focus();
      return;
    }
    const cityValue = formatComunaCity(selectedComuna);
    // El endpoint /api/profile/update actualmente acepta las 5 prácticas base.
    // Filtramos el payload de red para no romper el guardado mientras se autoriza
    // la migración SQL de prácticas ampliadas y etiquetas.
    const serverPractices = practices.filter((item) => SERVER_PRACTICE_VALUES.has(item));
    const patch: ProfilePatch = {
      city: cityValue,
      practices: serverPractices,
      orientation: orientation.trim() || null,
      genderIdentity: genderIdentity.trim() || null,
      shareRoleBadge,
    };
    if (role) patch.role = role;
    if (displayName?.trim()) patch.displayName = displayName.trim();

    const r = await updateProfile.run({ patch });
    if (!r.ok) {
      setSaveError(r.message || 'No pudimos guardar tu comuna en el perfil.');
      return;
    }

    const parseIntRange = (raw: string, min: number, max: number) => {
      const n = Number.parseInt(raw.trim(), 10);
      return Number.isFinite(n) && n >= min && n <= max ? n : null;
    };

    writeEntryProfile(profileId, {
      comunaCut: selectedComuna.cut,
      comunaNombre: selectedComuna.nombre,
      role: role || null,
      practices,
      tags,
      orientation: orientation.trim() || null,
      genderIdentity: genderIdentity.trim() || null,
      age: parseIntRange(age, 18, 99),
      heightCm: parseIntRange(heightCm, 120, 230),
      weightKg: parseIntRange(weightKg, 35, 250),
      ethnicity: ethnicity.trim() || null,
      bodyType: bodyType.trim() || null,
      relationshipStatus: relationshipStatus.trim() || null,
      meetingPlace: meetingPlace.trim() || null,
      hivStatus: hivStatus.trim() || null,
      lastHivTestDate: /^\d{4}-\d{2}-\d{2}$/.test(lastHivTestDate) ? lastHivTestDate : null,
      shareRoleBadge,
    });
    // Profile cards, navbar, chat authors and Personas share the scoped
    // runtime cache. Invalidate it once after the server confirms the update
    // so every surface reads the same public projection without a reload.
    bumpScope();
    onSaved();
  };

  return (
    <form onSubmit={handleSubmit} noValidate className={cn('space-y-5', compact && 'space-y-4')}>
      {/* 1. Comuna de Chile obligatoria; el código CUT se conserva sólo internamente. */}
      <div className="space-y-1.5">
        <label htmlFor="entry-comuna-search" className="block text-sm font-semibold text-fg">
          Comuna de Chile <span className="text-danger">*</span>
        </label>
        <p className="text-[12.5px] text-fg-muted">
          Sin GPS ni dirección exacta. Guardamos la comuna y su código interno; por ahora todos entran a Principal.
        </p>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" aria-hidden />
          <input
            id="entry-comuna-search"
            ref={comunaInputRef}
            type="text"
            autoComplete="off"
            aria-invalid={touched && !selectedComuna}
            aria-describedby={touched && !selectedComuna ? 'entry-comuna-error' : undefined}
            value={query}
            onFocus={() => setShowList(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedComuna(null);
              setShowList(true);
            }}
            placeholder="Busca por comuna o región (ej. Providencia)"
            className={cn(
              'h-11 w-full rounded-xl border bg-surface pl-9 pr-3 text-sm text-fg placeholder:text-fg-subtle focus:outline-none focus:ring-2 focus:ring-brand',
              touched && !selectedComuna ? 'border-danger' : 'border-line',
            )}
          />
          {showList && matches.length > 0 && (
            <ul
              role="listbox"
              aria-label="Comunas de Chile"
              className="mt-1 max-h-52 overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-e2"
            >
              {matches.map((comuna) => {
                const isSelected = selectedComuna?.cut === comuna.cut;
                return (
                  <li key={comuna.cut}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        setSelectedComuna(comuna);
                        setQuery(`${comuna.nombre} · ${comuna.region}`);
                        setShowList(false);
                      }}
                      className={cn(
                        'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors',
                        isSelected ? 'bg-brand-soft font-semibold text-fg' : 'text-fg hover:bg-surface-muted',
                      )}
                    >
                      <span className="inline-flex items-center gap-2">
                        <MapPinIcon className="h-3.5 w-3.5 text-brand" aria-hidden />
                        <span>{comuna.nombre}</span>
                        <span className="text-xs text-fg-muted">· {comuna.region}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {selectedComuna && (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
            <CheckIcon className="h-3.5 w-3.5" aria-hidden />
            Seleccionada: {selectedComuna.nombre}, {selectedComuna.region}
          </p>
        )}
        {touched && !selectedComuna && (
          <p id="entry-comuna-error" className="text-xs font-medium text-danger">Elige una comuna de la lista para continuar.</p>
        )}
      </div>

      {/* 2. Rol opcional: no se exige información íntima para entrar. */}
      <fieldset className="space-y-2 focus:outline-none">
        <legend className="text-[15px] font-extrabold text-fg">
          Selecciona tu rol <span className="text-xs font-medium text-fg-muted">(opcional)</span>
        </legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {SEXUAL_ROLES.map((item) => {
            const active = role === item.value;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                onClick={() => setRole(item.value)}
                className={cn(
                  'rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                  active ? 'border-brand bg-brand-soft text-fg' : 'border-line bg-surface text-fg-muted hover:bg-surface-muted hover:text-fg',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <p className="text-[12.5px] text-fg-muted">Puedes dejarlo sin indicar y editarlo después desde tu perfil.</p>
      </fieldset>

      {/* 3. Prácticas / preferencias editables: solo 3 visibles + desplegable */}
      <fieldset className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <legend className="text-sm font-semibold text-fg">Prácticas y preferencias (opcional)</legend>
          {practices.length > 0 && (
            <span className="text-xs font-medium text-brand">{practices.length} seleccionadas</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {(practicesOpen ? PRACTICE_PREFERENCES : PRACTICE_PREFERENCES.slice(0, 3)).map((item) => {
            const active = practices.includes(item.value);
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                onClick={() => togglePractice(item.value)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                  active ? 'border-brand bg-brand-soft text-fg' : 'border-line bg-surface text-fg-muted hover:bg-surface-muted',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-expanded={practicesOpen}
          onClick={() => setPracticesOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <ChevronDownIcon className={cn('h-4 w-4 transition-transform duration-150', practicesOpen && 'rotate-180')} aria-hidden />
          {practicesOpen ? 'Mostrar menos opciones' : `Ver más opciones (${PRACTICE_PREFERENCES.length - 3})`}
        </button>
      </fieldset>

      {/* 3b. Etiquetas del perfil: solo 3 visibles + desplegable */}
      <fieldset className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <legend className="text-sm font-semibold text-fg">Etiquetas (opcional)</legend>
          {tags.length > 0 && (
            <span className="text-xs font-medium text-brand">{tags.length} seleccionadas</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {(tagsOpen ? PROFILE_TAGS : PROFILE_TAGS.slice(0, 3)).map((item) => {
            const active = tags.includes(item.value);
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                onClick={() => toggleTag(item.value)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                  active ? 'border-brand bg-brand-soft text-fg' : 'border-line bg-surface text-fg-muted hover:bg-surface-muted',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-expanded={tagsOpen}
          onClick={() => setTagsOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <ChevronDownIcon className={cn('h-4 w-4 transition-transform duration-150', tagsOpen && 'rotate-180')} aria-hidden />
          {tagsOpen ? 'Mostrar menos etiquetas' : `Ver más etiquetas (${PROFILE_TAGS.length - 3})`}
        </button>
      </fieldset>

      {/* 4. Detalles físicos, relación y encuentro (plegable para mantener el modal corto) */}
      <div className="overflow-hidden rounded-xl border border-line bg-surface-muted/30">
        <button
          type="button"
          aria-expanded={detailsOpen}
          onClick={() => setDetailsOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm font-semibold text-fg transition-colors hover:bg-surface-muted/60"
        >
          <span>Detalles físicos, relación y encuentro (opcional)</span>
          <ChevronDownIcon className={cn('h-4 w-4 shrink-0 text-fg-muted transition-transform duration-150', detailsOpen && 'rotate-180')} aria-hidden />
        </button>
        {detailsOpen && (
          <div className="space-y-3 border-t border-line p-3.5">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <label htmlFor="entry-age" className="block text-xs font-semibold text-fg">Edad</label>
                <input
                  id="entry-age"
                  type="number"
                  min={18}
                  max={99}
                  inputMode="numeric"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="Ej. 28"
                  className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm text-fg placeholder:text-fg-subtle focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="entry-height" className="block text-xs font-semibold text-fg">Altura (cm)</label>
                <input
                  id="entry-height"
                  type="number"
                  min={120}
                  max={230}
                  inputMode="numeric"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="Ej. 176"
                  className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm text-fg placeholder:text-fg-subtle focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="entry-weight" className="block text-xs font-semibold text-fg">Peso (kg)</label>
                <input
                  id="entry-weight"
                  type="number"
                  min={35}
                  max={250}
                  inputMode="numeric"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder="Ej. 74"
                  className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm text-fg placeholder:text-fg-subtle focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="entry-ethnicity" className="block text-xs font-semibold text-fg">Etnia</label>
                <select
                  id="entry-ethnicity"
                  value={ethnicity}
                  onChange={(e) => setEthnicity(e.target.value)}
                  className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand"
                >
                  <option value="">Sin indicar</option>
                  {ETHNICITY_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="entry-body-type" className="block text-xs font-semibold text-fg">Tipo de cuerpo</label>
                <select
                  id="entry-body-type"
                  value={bodyType}
                  onChange={(e) => setBodyType(e.target.value)}
                  className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand"
                >
                  <option value="">Sin indicar</option>
                  {BODY_TYPE_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="entry-relationship" className="block text-xs font-semibold text-fg">Estado de relación</label>
                <select
                  id="entry-relationship"
                  value={relationshipStatus}
                  onChange={(e) => setRelationshipStatus(e.target.value)}
                  className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand"
                >
                  <option value="">Sin indicar</option>
                  {RELATIONSHIP_STATUS_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="entry-meeting-place" className="block text-xs font-semibold text-fg">Sitio de encuentro</label>
                <select
                  id="entry-meeting-place"
                  value={meetingPlace}
                  onChange={(e) => setMeetingPlace(e.target.value)}
                  className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand"
                >
                  <option value="">Sin indicar</option>
                  {MEETING_PLACE_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="entry-orientation" className="block text-xs font-semibold text-fg">Orientación sexual</label>
                <select
                  id="entry-orientation"
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value)}
                  className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand"
                >
                  <option value="">Sin indicar</option>
                  {ORIENTATION_EXAMPLES.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="entry-gender-identity" className="block text-xs font-semibold text-fg">Identidad de género</label>
                <select
                  id="entry-gender-identity"
                  value={genderIdentity}
                  onChange={(e) => setGenderIdentity(e.target.value)}
                  className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand"
                >
                  <option value="">Sin indicar</option>
                  {GENDER_IDENTITY_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 5. Salud sexual (opcional y plegable) */}
      <div className="overflow-hidden rounded-xl border border-line bg-surface-muted/30">
        <button
          type="button"
          aria-expanded={healthOpen}
          onClick={() => setHealthOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm font-semibold text-fg transition-colors hover:bg-surface-muted/60"
        >
          <span>Estado de VIH y última prueba (opcional)</span>
          <ChevronDownIcon className={cn('h-4 w-4 shrink-0 text-fg-muted transition-transform duration-150', healthOpen && 'rotate-180')} aria-hidden />
        </button>
        {healthOpen && (
          <div className="grid grid-cols-1 gap-2.5 border-t border-line p-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="entry-hiv-status" className="block text-xs font-semibold text-fg">Estado de VIH</label>
              <select
                id="entry-hiv-status"
                value={hivStatus}
                onChange={(e) => setHivStatus(e.target.value)}
                className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand"
              >
                <option value="">Sin indicar</option>
                {HIV_STATUS_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="entry-hiv-date" className="block text-xs font-semibold text-fg">Fecha de última prueba</label>
              <input
                id="entry-hiv-date"
                type="date"
                value={lastHivTestDate}
                onChange={(e) => setLastHivTestDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand"
              />
            </div>
          </div>
        )}
      </div>

      {/* 6. Consentimiento explícito para mostrar badges íntimos */}
      <div className="rounded-xl border border-line bg-surface-muted/50 p-3.5">
        <Checkbox checked={shareRoleBadge} onChange={setShareRoleBadge}>
          <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
            <ShieldCheckIcon className="h-4 w-4 text-brand" aria-hidden />
            Autorizo mostrar mi rol junto a mi nombre en mensajes y en la lista de personas.
          </span>
        </Checkbox>
        <p className="mt-1 pl-6 text-[12px] text-fg-muted">
          Opcional. Si no marcas esta casilla, tu rol y preferencias íntimas no se mostrarán como badge en la sala.
        </p>
      </div>

      {(saveError || updateProfile.error) && (
        <FormAlert tone="error" title={saveError ?? updateProfile.error?.message ?? 'No se pudo guardar'} />
      )}

      <OperationalButton
        operation="profile.updateOwn"
        type="submit"
        fullWidth
        size="lg"
        loading={updateProfile.pending}
        disabled={!selectedComuna}
      >
        {submitLabel}
      </OperationalButton>
      {!selectedComuna && (
        <p role="status" className="text-xs font-medium text-fg-muted">
          Para habilitar «{submitLabel}», elige una comuna de la lista.
        </p>
      )}
    </form>
  );
}
