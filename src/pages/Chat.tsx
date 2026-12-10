import { useEffect, useMemo, useRef, useState } from 'react';
import { sendMessage, useOffice } from '../data/store';
import { BY_ID, TEAM } from '../data/team';
import { glue, when } from '../format';
import { Avatar, Btn, Empty, Icon, presenceOf } from '../components/ui';

export function ChatPage({ onOpen }: { onOpen: (id: string) => void }) {
  const o = useOffice();
  const [ch, setCh] = useState<string>('biuro');
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const lastBy = useMemo(() => {
    const m: Record<string, any> = {};
    o.messages.forEach((x) => { [x.from, x.to].forEach((k) => { if (BY_ID[k] && !m[k]) m[k] = x; }); });
    return m;
  }, [o.messages]);
  const people = [...TEAM].sort((a, b) => String(lastBy[b.id]?.at || '').localeCompare(String(lastBy[a.id]?.at || '')));
  const thread = (ch === 'biuro' ? o.messages : o.messages.filter((m) => m.from === ch || m.to === ch)).slice(0, 120).reverse();
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [ch, thread.length]);
  const to = ch === 'biuro' ? 'szef' : ch;
  const send = async () => { await sendMessage(o, to, text); setText(''); };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.02em]">Rozmowy</h1>
        <p className="text-[14px] text-mute mt-1">Jak zespół przekazuje sobie sprawy. Możesz napisać do każdego.</p>
      </div>
      <div className="bg-white border border-line rounded-xl shadow-card grid md:grid-cols-[260px_minmax(0,1fr)] overflow-hidden h-[calc(100vh-210px)] min-h-[520px]">
        <aside className="border-r border-line overflow-y-auto hidden md:block">
          <button onClick={() => setCh('biuro')} className={`w-full flex items-center gap-3 px-4 py-3 text-left border-b border-line ${ch === 'biuro' ? 'bg-canvas' : 'hover:bg-canvas'}`}>
            <span className="h-9 w-9 rounded-lg bg-ink text-white grid place-items-center text-[15px] font-semibold">#</span>
            <span><span className="block text-[14px] font-semibold">biuro</span><span className="block text-[12px] text-mute">wszystkie rozmowy</span></span>
          </button>
          {people.map((p) => (
            <button key={p.id} onClick={() => setCh(p.id)} className={`w-full flex items-center gap-3 px-4 py-2.5 text-left ${ch === p.id ? 'bg-canvas' : 'hover:bg-canvas'}`}>
              <Avatar id={p.id} size={34} presence={presenceOf(o.agents[p.id])} />
              <span className="min-w-0">
                <span className="block text-[13.5px] font-semibold">{p.name} <span className="font-normal text-mute text-[12px]">{p.title}</span></span>
                <span className="block text-[12px] text-mute truncate">{lastBy[p.id] ? glue(lastBy[p.id].text) : 'brak rozmów'}</span>
              </span>
            </button>
          ))}
        </aside>
        <section className="flex flex-col min-h-0">
          <header className="flex items-center gap-3 px-5 py-3 border-b border-line">
            <select value={ch} onChange={(e) => setCh(e.target.value)} className="md:hidden h-9 rounded-lg border border-line bg-white px-2 text-[16px]" aria-label="Rozmowa">
              <option value="biuro"># biuro</option>
              {TEAM.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.title}</option>)}
            </select>
            {ch === 'biuro' ? (
              <p className="hidden md:block text-[14px] font-semibold"># biuro <span className="font-normal text-mute text-[12.5px]">· cały zespół</span></p>
            ) : (
              <button onClick={() => onOpen(ch)} className="hidden md:flex items-center gap-2.5">
                <Avatar id={ch} size={28} presence={presenceOf(o.agents[ch])} />
                <span className="text-[14px] font-semibold">{BY_ID[ch].name}</span><span className="text-[12.5px] text-mute">{BY_ID[ch].title}</span>
              </button>
            )}
          </header>
          <div className="flex-1 overflow-y-auto px-5 py-3">
            {thread.length ? thread.map((m, i) => {
              const prev = thread[i - 1];
              const day = new Date(m.at).toDateString();
              const newDay = !prev || new Date(prev.at).toDateString() !== day;
              const grouped = prev && !newDay && prev.from === m.from && +new Date(m.at) - +new Date(prev.at) < 10 * 60e3;
              return (
                <div key={m.id}>
                  {newDay && <div className="flex items-center gap-3 my-3 text-[11.5px] text-faint"><span className="h-px flex-1 bg-line" />{new Date(m.at).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })}<span className="h-px flex-1 bg-line" /></div>}
                  <div className={`flex gap-3 ${grouped ? 'pt-0.5' : 'pt-3'} group`}>
                    <div className="w-9 shrink-0">{!grouped && <button onClick={() => BY_ID[m.from] && onOpen(m.from)}><Avatar id={m.from} size={36} /></button>}</div>
                    <div className="min-w-0">
                      {!grouped && (
                        <p className="text-[13px] leading-tight">
                          <span className="font-semibold">{m.from === 'ty' ? 'Ty' : BY_ID[m.from]?.name}</span>
                          <span className="text-faint"> → {m.to === 'ty' ? 'Ty' : BY_ID[m.to]?.name || m.to}</span>
                          <span className="text-faint text-[11.5px] ml-2">{when(m.at)}</span>
                        </p>
                      )}
                      <p className={`text-[14px] leading-relaxed ${m.to === 'ty' ? 'text-ink' : 'text-[#33333A]'}`}>{glue(m.text)}</p>
                    </div>
                  </div>
                </div>
              );
            }) : <Empty>Brak wiadomości.</Empty>}
            <div ref={end} />
          </div>
          <form className="border-t border-line p-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Napisz do ${BY_ID[to].name}${ch === 'biuro' ? ' (szef zespołu)' : ''}…`} className="flex-1 h-10 rounded-lg border border-line bg-canvas px-3 text-[16px] sm:text-[14px] outline-none focus:border-ink" />
            <Btn kind="primary" type="submit" disabled={!text.trim()} className="h-10"><Icon name="send" className="w-4 h-4" />Wyślij</Btn>
          </form>
        </section>
      </div>
    </div>
  );
}
