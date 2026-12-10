import { useState } from 'react';
import { useOffice } from '../data/store';
import { Decision } from '../components/bits';
import { Empty } from '../components/ui';

const TABS = [
  ['todo', 'Do decyzji'],
  ['q', 'Pytania'],
  ['done', 'Załatwione'],
  ['no', 'Odrzucone'],
] as const;

export function InboxPage({ onOpen }: { onOpen: (id: string) => void }) {
  const o = useOffice();
  const [t, setT] = useState<(typeof TABS)[number][0]>('todo');
  const list =
    t === 'todo' ? o.pending
      : t === 'q' ? o.pending.filter((a) => a.kind === 'question')
        : o.approvals.filter((a) => (t === 'no' ? a.status === 'no' : ['yes', 'answered'].includes(a.status))).sort((a, b) => String(b.decidedAt).localeCompare(String(a.decidedAt)));
  return (
    <div className="max-w-[860px] space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.02em]">Skrzynka</h1>
        <p className="text-[14px] text-mute mt-1">Propozycje i pytania od zespołu. Nic nie wychodzi z biura bez Twojej zgody.</p>
      </div>
      <div className="flex gap-1.5 flex-wrap">
        {TABS.map(([k, l]) => {
          const n = k === 'todo' ? o.pending.length : k === 'q' ? o.pending.filter((a) => a.kind === 'question').length : 0;
          return (
            <button key={k} onClick={() => setT(k)} className={`h-8 px-3 rounded-full text-[13px] font-medium border ${t === k ? 'bg-ink text-white border-ink' : 'bg-white border-line text-mute hover:text-ink'}`}>
              {l}{n ? ` · ${n}` : ''}
            </button>
          );
        })}
      </div>
      <div className="space-y-3">
        {list.length ? list.map((a) => <Decision key={a.id} a={a} onOpenPerson={onOpen} />) : <Empty>Nic tutaj.</Empty>}
      </div>
    </div>
  );
}
