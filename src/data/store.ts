import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Doc, Source } from './source';
import { personIdFrom } from './team';

export interface Office {
  ready: boolean;
  live: boolean;
  agents: Record<string, Doc>;
  approvals: Doc[];
  messages: Doc[];
  signals: Doc[];
  reports: Doc[];
  log: Doc[];
  kpi: Doc | null;
  pending: Doc[];
  source: Source | null;
}

const COLLECTIONS = ['agents', 'approvals', 'messages', 'signals', 'reports', 'log', 'kpi'] as const;
const byAt = (a: Doc, b: Doc) => String(b.at || b.createdAt || '').localeCompare(String(a.at || a.createdAt || ''));

export function useOfficeData(source: Source | null): Office {
  const [data, setData] = useState<Record<string, Doc[]>>({});
  const [live, setLive] = useState(true);
  useEffect(() => {
    if (!source) return;
    const unsubs = COLLECTIONS.map((c) =>
      source.watch(c, (docs) => setData((d) => ({ ...d, [c]: docs })), () => setLive(false)),
    );
    return () => unsubs.forEach((u) => u && u());
  }, [source]);

  return useMemo(() => {
    const approvals: Doc[] = (data.approvals || []).map((a) => ({ ...a, person: personIdFrom(a) || 'szef' }));
    const signals: Doc[] = (data.signals || []).map((s) => ({ ...s, person: personIdFrom(s) }));
    const messages = [...(data.messages || [])].sort(byAt);
    const pending = approvals
      .filter((a) => a.status === 'pending')
      .sort((a, b) => (b.level || 0) - (a.level || 0) || byAt(a, b));
    return {
      ready: COLLECTIONS.every((c) => data[c] !== undefined),
      live,
      agents: Object.fromEntries((data.agents || []).map((a) => [a.id, a])),
      approvals,
      messages,
      signals: signals.sort((a, b) => (b.level || 0) - (a.level || 0) || byAt(a, b)),
      reports: [...(data.reports || [])].sort(byAt),
      log: [...(data.log || [])].sort(byAt),
      kpi: (data.kpi || []).find((k) => k.id === 'current') || null,
      pending,
      source,
    };
  }, [data, live, source]);
}

export const OfficeCtx = createContext<Office | null>(null);
export const useOffice = () => useContext(OfficeCtx)!;

export async function decide(o: Office, a: Doc, verdict: 'yes' | 'no' | 'answered', answer?: string) {
  if (!o.source) return;
  const at = new Date().toISOString();
  await o.source.update('approvals', a.id, verdict === 'answered' ? { status: 'answered', answer, decidedAt: at } : { status: verdict, decidedAt: at });
  const to = a.person || 'szef';
  const text = verdict === 'answered' ? answer! : `${verdict === 'yes' ? 'Akceptuję' : 'Odrzucam'}: ${a.title}`;
  await o.source.add('messages', { from: 'ty', to, at, text });
  await o.source.add('log', { at, who: 'Ty', text: `${verdict === 'answered' ? 'odpowiedź' : verdict === 'yes' ? 'akceptacja' : 'odrzucenie'}: ${a.title}` });
}

export async function sendMessage(o: Office, to: string, text: string) {
  if (!o.source || !text.trim()) return;
  await o.source.add('messages', { from: 'ty', to, at: new Date().toISOString(), text: text.trim() });
}
