import { useState } from 'react';
import { useMutation } from '@/v2/runtime';
import { OperationalButton } from './ui/OperationalButton';
import { Modal } from './ui/Modal';
import { Textarea } from './ui/Textarea';
import { FormAlert } from './layout/FormAlert';
import { WithRules } from './views';

type ReportTarget = 'profile' | 'opin' | 'comment' | 'message';

/** The dialog is reusable on its own (message menus open it directly). */
export function ReportDialog({ open, onClose, targetType, targetId }: { open: boolean; onClose: () => void; targetType: ReportTarget; targetId: string }) {
  const [category, setCategory] = useState('');
  const [details, setDetails] = useState('');
  const [receipt, setReceipt] = useState<string | null>(null);
  const report = useMutation('safety.report');
  return <Modal open={open} onClose={onClose} title="Denunciar contenido"><WithRules>{(rules) => <div className="space-y-4">
    {receipt ? <FormAlert tone="success" title={`Denuncia recibida · ${receipt}`} /> : <>
      <label className="block text-sm font-semibold text-fg">Motivo<select aria-label="Motivo" value={category} onChange={(e) => setCategory(e.target.value)} className="mt-2 block h-11 w-full rounded-lg border border-line bg-surface px-3 text-fg"><option value="">Selecciona un motivo</option>{rules.reportCategories.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
      <Textarea label="Detalles" value={details} onChange={(e) => setDetails(e.target.value)} />
      {report.error && <FormAlert tone="error" title={report.error.message} />}
      <OperationalButton operation="safety.report" disabled={!rules.reportCategories.includes(category)} loading={report.pending} onClick={async () => { const r = await report.run({ targetType, targetId, category, details }); if (r.ok) setReceipt(r.data.id); }}>Enviar denuncia</OperationalButton>
    </>}
  </div>}</WithRules></Modal>;
}

export function ReportAction({ targetType, targetId }: { targetType: ReportTarget; targetId: string }) {
  const [open, setOpen] = useState(false);
  return <><OperationalButton operation="safety.report" size="sm" variant="ghost" onClick={() => setOpen(true)}>Denunciar</OperationalButton><ReportDialog open={open} onClose={() => setOpen(false)} targetType={targetType} targetId={targetId} /></>;
}

export function BlockAction({ profileId, unblock = false, refresh }: { profileId: string; unblock?: boolean; refresh: () => void }) {
  const mutation = useMutation(unblock ? 'safety.unblock' : 'safety.block');
  const [open, setOpen] = useState(false);
  return <><OperationalButton operation={unblock ? 'safety.unblock' : 'safety.block'} size="sm" variant="secondary" onClick={() => setOpen(true)}>{unblock ? 'Desbloquear' : 'Bloquear'}</OperationalButton><Modal open={open} onClose={() => setOpen(false)} title={unblock ? 'Desbloquear persona' : 'Bloquear persona'}>
    {mutation.error && <FormAlert tone="error" title={mutation.error.message} />}
    <OperationalButton operation={unblock ? 'safety.unblock' : 'safety.block'} variant={unblock ? 'primary' : 'danger'} loading={mutation.pending} onClick={async () => { const r = await mutation.run({ profileId }); if (r.ok) { setOpen(false); refresh(); } }}>Confirmar</OperationalButton>
  </Modal></>;
}