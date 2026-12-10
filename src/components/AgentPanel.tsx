import { useEffect, useRef, useState } from 'react';
import { sendMessage, useOffice } from '../data/store';
import { BY_ID, roomOf } from '../data/team';
import { ago, glue, when } from '../format';
import { Decision } from './bits';
import { Avatar, Btn, Empty, Icon, presenceOf, PresencePill } from './ui';

type Tab = 'praca' | 'rozmowa' | 'zakres';

export function AgentPanel({ id, onClose, onOpen }: { id: string; onClose: () => void; onOpen: (id: string) => void }) {
  const o = useOffice();
  const p = BY_ID[id];
  const a = o.agents[id] || {};
  const [tab, setTab] = useState<Tab>('praca');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { setTab('praca'); closeRef.current?.focus(); }, [id]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [onClose]);
  if (!p) return null;
  const pr = presenceOf(a);
  const pending = o.pending.filter((x) => x.person === id);
  const done = o.approvals.filter((x) => x.person === id && x.status !== 'pending').sort((x, y) => String(y.decidedAt).localeCompare(String(x.decidedAt))).slice(0, 6);
  const sigs = o.signals.filter((s) => s.person === id);
  const thread = o.messages.filter((m) => m.from === id || m.to === id).slice(0, 40).reverse();
  const send = async () => { setSending(true); try { await sendMessage(o, id, text); setText(''); } finally { setSending(false); } };
  const room = roomOf(p.room);

  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-labelledby="ap-name">
      <div className="absolute inset-0 bg-black/25 backdrop-blur-[1px]" onClick={onClose} />
      <aside className="absolute right-0 top-0 bottom-0 w-full sm:w-[480px] bg-white shadow-pop flex flex-col animate-[slide_.18s_ease-out]">
        <header className="px-6 pt-6 pb-4 border-b border-line">
          <div className="flex items-start gap-4">
            <Avatar id={id} size={64} presence={pr} />
            <div className="min-w-0 flex-1">
              <h2 id="ap-name" className="text-[19px] font-semibold tracking-[-0.01em]">{p.name}</h2>
              <p className="text-[13px] text-mute">{p.title} · {room.name}</p>
              <div className="mt-2 flex items-center gap-2 flex-wrap"><PresencePill p={pr} />{a.lastRun && <span className="text-[12px] text-faint">ostatnio {ago(a.lastRun)}</span>}</div>
            </div>
            <button ref={closeRef} onClick={onClose} className="h-9 w-9 grid place-items-center rounded-lg hover:bg-canvas text-mute" aria-label="Zamknij"><Icon name="x" /></button>
          </div>
          <div className="mt-4 rounded-lg bg-canvas px-3.5 py-3">
            <p className="text-[11.5px] font-medium text-mute mb-0.5">Teraz</p>
            <p className="text-[13.5px] leading-relaxed">{glue(a.last) || '—'}</p>
          </div>
          <nav className="mt-4 flex gap-1 text-[13px]" role="tablist">
            {([['praca', `Praca${pending.length ? ` · ${pending.length}` : ''}`], ['rozmowa', 'Rozmowa'], ['zakres', 'Zakres obowiązków']] as [Tab, string][]).map(([t, l]) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`h-8 px-3 rounded-md font-medium ${tab === t ? 'bg-ink text-white' : 'text-mute hover:bg-canvas'}`}>{l}</button>
            ))}
          </nav>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'praca' && (
            <div className="space-y-6">
              <section>
                <h3 className="text-[12px] font-semibold text-mute mb-2">Czeka na Ciebie</h3>
                {pending.length ? <div className="space-y-3">{pending.map((x) => <Decision key={x.id} a={x} showWho={false} />)}</div> : <p className="text-[13px] text-mute">Nic nie czeka.</p>}
              </section>
              {sigs.length > 0 && (
                <section>
                  <h3 className="text-[12px] font-semibold text-mute mb-2">Zauważył(a)</h3>
                  <ul className="space-y-2.5">
                    {sigs.map((s) => (
                      <li key={s.id} className="flex gap-3">
                        <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${s.level >= 3 ? 'bg-hot' : s.level === 2 ? 'bg-warn' : 'bg-faint'}`} />
                        <div><p className="text-[13.5px] font-medium">{glue(s.title)}</p><p className="text-[13px] text-mute leading-relaxed">{glue(s.body)}</p></div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {done.length > 0 && (
                <section>
                  <h3 className="text-[12px] font-semibold text-mute mb-2">Ostatnio załatwione</h3>
                  <div className="space-y-3">{done.map((x) => <Decision key={x.id} a={x} showWho={false} />)}</div>
                </section>
              )}
            </div>
          )}
          {tab === 'rozmowa' && (
            <div>
              {thread.length ? (
                <ul className="space-y-3">
                  {thread.map((m) => {
                    const mine = m.from === 'ty';
                    const other = m.from === id ? m.to : m.from;
                    return (
                      <li key={m.id} className={`flex gap-2.5 ${mine ? 'flex-row-reverse' : ''}`}>
                        <button onClick={() => BY_ID[m.from] && m.from !== id && onOpen(m.from)}><Avatar id={m.from} size={28} /></button>
                        <div className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 ${mine ? 'bg-ink text-white rounded-tr-md' : 'bg-canvas rounded-tl-md'}`}>
                          {!mine && other !== 'ty' && (
                            <p className="text-[11.5px] text-mute mb-0.5">{m.from === id ? `do ${BY_ID[m.to]?.name || m.to}` : `od ${BY_ID[m.from]?.name || m.from}`}</p>
                          )}
                          <p className="text-[13.5px] leading-relaxed">{glue(m.text)}</p>
                          <p className={`text-[11px] mt-1 ${mine ? 'text-white/60' : 'text-faint'}`}>{when(m.at)}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : <Empty>Jeszcze nie rozmawialiście.</Empty>}
            </div>
          )}
          {tab === 'zakres' && (
            <div className="space-y-5 text-[13.5px]">
              <section><h3 className="text-[12px] font-semibold text-mute mb-1.5">Rola</h3><p>{a.role || p.title}</p></section>
              <section><h3 className="text-[12px] font-semibold text-mute mb-1.5">Obowiązki</h3><ul className="space-y-1.5">{(a.duties || []).map((d: string, i: number) => <li key={i} className="flex gap-2"><Icon name="check" className="w-4 h-4 mt-0.5 text-ok shrink-0" />{d}</li>)}</ul></section>
              <section><h3 className="text-[12px] font-semibold text-mute mb-1.5">Skąd bierze dane</h3><p>{(a.sources || []).join(', ') || '—'}</p></section>
              <section><h3 className="text-[12px] font-semibold text-mute mb-1.5">Kiedy pracuje</h3><p>{a.schedule || '—'}</p></section>
            </div>
          )}
        </div>

        <footer className="border-t border-line p-4">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Napisz do ${p.name}…`} className="flex-1 h-10 rounded-lg border border-line bg-canvas px-3 text-[16px] sm:text-[14px] outline-none focus:border-ink" />
            <Btn kind="primary" type="submit" disabled={sending || !text.trim()} className="h-10"><Icon name="send" className="w-4 h-4" /></Btn>
          </form>
          <p className="text-[11.5px] text-faint mt-1.5">{p.name} odpowie przy najbliższym dyżurze (co godzinę).</p>
        </footer>
      </aside>
    </div>
  );
}
