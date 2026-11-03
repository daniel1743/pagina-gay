import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeftIcon, FlagIcon, XIcon } from 'lucide-react';
import type {
  SupportCategory,
  SupportPorts,
  SupportReceipt,
  SupportRelation,
  SupportRules,
  SupportTopic,
  SupportUrgency,
} from '@/proposals/support';
import {
  SUPPORT_CATEGORY_LABEL,
  SUPPORT_CREATE_BLOCKED_COPY,
  SUPPORT_SAFETY_COPY,
  SUPPORT_TOPIC_LABEL,
  SUPPORT_TRIAGE,
  SUPPORT_URGENCY_COPY,
  SUPPORT_URGENCY_LABEL,
  supportDraftErrors,
  supportPorts,
} from '@/proposals/support';
import { useProposalMutation, useProposalResource } from '@/v2/proposal';
import { ResourceView } from './ResourceView';
import { PageContainer, PageTitle } from './views';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { StatePanel } from './ui/StatePanel';
import { Textarea } from './ui/Textarea';
import { FormAlert } from './layout/FormAlert';
import { PRIMARY_LINK, SECONDARY_LINK } from './support-styles';

/**
 * Nueva solicitud: triage de cuatro puertas + formulario.
 *
 * La puerta A **no** crea ticket: explica cómo denunciar desde la persona, el
 * mensaje, la OPIN o la Esencia. Las categorías y longitudes vienen de
 * `support.getRules`; sin reglas no hay formulario.
 */

export function SupportNew({ adapter = supportPorts, relation = null }: { adapter?: SupportPorts; relation?: SupportRelation | null }) {
  const rules = useProposalResource(() => adapter.getRules(), []);
  const [door, setDoor] = useState<SupportCategory | null>(relation ? 'otro' : null);
  const [report, setReport] = useState(false);
  const [receipt, setReceipt] = useState<SupportReceipt | null>(null);

  return (
    <PageContainer className="max-w-3xl space-y-6">
      <PageTitle
        title="Nueva solicitud"
        description={door ? 'Cuéntanos qué pasa. Tu solicitud es privada.' : 'Primero elige qué necesitas; cada caso va por su propio canal.'}
      />

      {receipt ? (
        <SupportReceiptPanel receipt={receipt} />
      ) : (
        <ResourceView resource={rules} empty={{ title: 'El servicio de soporte no está disponible' }}>
          {(r) =>
          door === null ? (
            <div className="space-y-4">
              {report && <ReportPanel onClose={() => setReport(false)} />}
              <div className="grid gap-3 sm:grid-cols-2">
                {SUPPORT_TRIAGE.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => (item.category ? setDoor(item.category) : setReport(true))}
                    className="flex min-h-[64px] w-full items-start gap-3 rounded-2xl border border-line bg-surface p-4 text-left shadow-e1 transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand" aria-hidden>
                      {item.category ? <span className="text-sm font-bold">{item.id}</span> : <FlagIcon className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-fg">{item.title}</span>
                      <span className="mt-1 block text-[13px] leading-relaxed text-fg-muted">{item.description}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <SupportTicketForm
              rules={r}
              adapter={adapter}
              category={door}
              initialTopic={relation?.topic ?? null}
              initialReference={relation?.relatedReportRef ?? null}
              onBack={() => setDoor(null)}
              onReceipt={setReceipt}
            />
          )
          }
        </ResourceView>
      )}
    </PageContainer>
  );
}

/**
 * Puerta A. Denunciar no es escribir a soporte y abrir un ticket aquí no inicia
 * una denuncia: sólo se explica dónde se denuncia de verdad.
 */
function ReportPanel({ onClose }: { onClose: () => void }) {
  return (
    <div className="rounded-2xl border border-line bg-surface shadow-e1">
      <StatePanel
        kind="moderated"
        title="Esto se denuncia, no se abre una solicitud"
        description="El acoso, las amenazas y el contenido que debe revisarse se denuncian desde la persona, el mensaje, la OPIN o la Esencia. Abrir una solicitud aquí no inicia una denuncia."
        compact
      />
      <div className="space-y-2 border-t border-line px-4 py-3 text-[13px] text-fg-muted">
        <p>
          Denuncia desde <Link to="/personas" className="font-semibold text-brand hover:underline">Personas</Link>,{' '}
          <Link to="/chat/salas" className="font-semibold text-brand hover:underline">una conversación</Link>,{' '}
          <Link to="/opin" className="font-semibold text-brand hover:underline">una OPIN</Link> o{' '}
          <Link to="/esencias" className="font-semibold text-brand hover:underline">una Esencia</Link>.
        </p>
        <button type="button" onClick={onClose} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg text-sm font-semibold text-fg hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          <XIcon className="h-4 w-4" aria-hidden /> Volver a las opciones
        </button>
      </div>
    </div>
  );
}

function SupportReceiptPanel({ receipt }: { receipt: SupportReceipt }) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-surface shadow-e1">
        <StatePanel
          kind="success"
          headingLevel="h2"
          title="Solicitud recibida"
          description={`#${receipt.reference} · Ya está en la lista del equipo. Puedes seguirla en Mis solicitudes.`}
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Link to="/soporte/$ticketId" params={{ ticketId: receipt.id }} className={PRIMARY_LINK}>Ver mi solicitud</Link>
        <Link to="/soporte" className={SECONDARY_LINK}>Volver a Ayuda</Link>
      </div>
    </div>
  );
}

type Touched = Partial<Record<'subject' | 'description' | 'topic', boolean>>;

function SupportTicketForm({
  rules,
  adapter,
  category,
  initialTopic,
  initialReference,
  onBack,
  onReceipt,
}: {
  rules: SupportRules;
  adapter: SupportPorts;
  category: SupportCategory;
  initialTopic: SupportTopic | null;
  initialReference: string | null;
  onBack: () => void;
  onReceipt: (receipt: SupportReceipt) => void;
}) {
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [urgency, setUrgency] = useState<SupportUrgency>('normal');
  const [topic, setTopic] = useState<SupportTopic | null>(initialTopic);
  const [reference, setReference] = useState<string | null>(initialReference);
  const [touched, setTouched] = useState<Touched>({});
  const create = useProposalMutation(adapter.createTicket);
  // El alta la habilita el servidor. Si no está habilitada no hay envío posible:
  // el botón nace deshabilitado y la pantalla explica por qué.
  const canCreate = rules.canCreate;

  const errors = supportDraftErrors(rules, { subject, description, category, topic, urgency });
  const valid = Object.keys(errors).length === 0;

  const submit = async () => {
    if (!valid || !canCreate || create.pending) return;
    const r = await create.run({
      subject: subject.trim(),
      description: description.trim(),
      category,
      topic: category === 'otro' ? topic : null,
      urgency,
      relatedReportRef: reference,
    });
    if (r.ok) onReceipt(r.data);
  };

  const touch = (field: keyof Touched) => () => setTouched((t) => ({ ...t, [field]: true }));

  return (
    <form
      noValidate
      onSubmit={(e) => { e.preventDefault(); void submit(); }}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="brand">{SUPPORT_CATEGORY_LABEL[category]}</Badge>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-1 text-sm font-semibold text-fg-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden /> Cambiar
        </button>
      </div>

      <Input
        label="Asunto"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        onBlur={touch('subject')}
        maxLength={rules.subjectMax}
        autoComplete="off"
        hint={`Hasta ${rules.subjectMax} caracteres.`}
        error={touched.subject ? errors.subject : undefined}
      />

      <Textarea
        label="Cuéntanos qué pasa"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        onBlur={touch('description')}
        maxLength={rules.bodyMax}
        showCount
        hint={`Al menos ${rules.bodyMin} caracteres.`}
        error={touched.description ? errors.description : undefined}
      />

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-fg">¿Cómo de urgente es?</legend>
        <div className="space-y-1">
          {rules.urgencies.map((value) => (
            <label
              key={value}
              className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-2 text-[15px] text-fg has-[:checked]:border-brand has-[:checked]:bg-brand-soft"
            >
              <input
                type="radio"
                name="support-urgency"
                value={value}
                checked={urgency === value}
                onChange={() => setUrgency(value)}
                className="h-4 w-4 accent-brand"
              />
              {SUPPORT_URGENCY_LABEL[value]}
            </label>
          ))}
        </div>
        <p className="text-[13px] leading-relaxed text-fg-muted">{SUPPORT_URGENCY_COPY}</p>
      </fieldset>

      {category === 'otro' && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="support-topic" className="text-sm font-medium text-fg">Tema</label>
          <select
            id="support-topic"
            value={topic ?? ''}
            onChange={(e) => setTopic((e.target.value || null) as SupportTopic | null)}
            onBlur={touch('topic')}
            aria-invalid={touched.topic && errors.topic ? true : undefined}
            aria-describedby="support-topic-hint"
            className="h-12 w-full rounded-xl border border-line bg-surface px-3.5 text-[15px] text-fg focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
          >
            <option value="" disabled>Elige un tema</option>
            {rules.topics.map((value) => <option key={value} value={value}>{SUPPORT_TOPIC_LABEL[value]}</option>)}
          </select>
          {touched.topic && errors.topic
            ? <p id="support-topic-hint" role="alert" className="text-[13px] text-danger">{errors.topic}</p>
            : <p id="support-topic-hint" className="text-[13px] text-fg-muted">Necesario para «Otra consulta».</p>}
        </div>
      )}

      {reference && (
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">Denuncia: #{reference}</Badge>
          <button
            type="button"
            onClick={() => setReference(null)}
            className="inline-flex min-h-[44px] items-center rounded-lg px-1 text-sm font-semibold text-fg-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Quitar
          </button>
        </div>
      )}

      <FormAlert tone="info" title="No compartas datos de acceso">{SUPPORT_SAFETY_COPY}</FormAlert>

      {create.error && (
        <FormAlert tone="error" title="No se pudo enviar">
          {create.error.message} Tu texto se conserva.
        </FormAlert>
      )}

      {!canCreate && (
        <FormAlert tone="info" title="El envío todavía no está disponible">
          <span id="support-create-blocked">{SUPPORT_CREATE_BLOCKED_COPY}</span>
        </FormAlert>
      )}

      <div className="space-y-1.5">
        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={create.pending}
          disabled={!valid || !canCreate}
          aria-describedby={canCreate ? 'support-submit-hint' : 'support-create-blocked'}
        >
          Enviar
        </Button>
        <p id="support-submit-hint" className="text-center text-[13px] text-fg-muted">
          {!canCreate
            ? 'El envío está deshabilitado.'
            : valid ? 'Sólo tú y el equipo de soporte podrán ver esta solicitud.' : 'Termina los campos para poder enviar.'}
        </p>
      </div>
    </form>
  );
}
