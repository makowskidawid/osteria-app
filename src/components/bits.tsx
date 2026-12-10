import { useState } from 'react';
import type { Doc } from '../data/source';
import { decide, useOffice } from '../data/store';
import { BY_ID, nameOf } from '../data/team';
import { ago, glue, when } from '../format';
import { Avatar, Btn, Icon, presenceOf } from './ui';

export function Decision({ a, compact = false, showWho = true, onOpenPerson }: { a: Doc; compact?: boolean; showWho?: boolean; onOpenPerson?: (id: string) => void }) {
  const o = useOffice();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [answer, setAnswer] = useState('');
  const [copied, setCopied] = useState(false);
  const isQ = a.kind === 'question';
  const p = BY_ID[a.person];
  const go = async (v: 'yes' | 'no' | 'answered') => {
    if (v === 'answered' && !answer.trim()) { setErr('Wpisz odpowiedź.'); return; }
    setBusy(true); setErr('');
    try { await decide(o, a, v, answer.trim()); } catch { setErr('Nie udało się zapisać. Spróbuj jeszcze raz.'); setBusy(false); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(a.result || ''); setCopied(true); } catch { /* ignore */ } };
  return (
    <article className="rounded-xl border border-line bg-white p-4">
      {showWho && p && (
        <div className="flex items-center gap-2.5 mb-2.5">
          <button onClick={() => onOpenPerson?.(p.id)} className="flex items-center gap-2.5 text-left">
            <Avatar id={p.id} size={28} presence={presenceOf(o.agents[p.id])} />
            <span className="text-[13px]"><span className="font-semibold">{p.name}</span> <span className="text-mute">· {p.title}</span></span>
          </button>
          <span className="ml-auto flex items-center gap-2">
            <span className={`text-[11.5px] font-medium rounded-full px-2 py-0.5 ${a.level >= 3 ? 'bg-[#FCEBE3] text-hot' : isQ ? 'bg-[#EEF0F7] text-[#4A5F9E]' : 'bg-[#F1F1EF] text-mute'}`}>
              {a.level >= 3 ? 'Pilne' : isQ ? 'Pytanie' : 'Propozycja'}
            </span>
            <span className="text-[12px] text-faint whitespace-nowrap">{ago(a.createdAt)}</span>
          </span>
        </div>
      )}
      <h3 className="text-[14.5px] font-semibold leading-snug">{glue(a.title)}</h3>
      {!compact && <p className="text-[13.5px] text-[#3A3A40] mt-1.5 leading-relaxed">{glue(a.body)}</p>}
      {compact && <p className="text-[13px] text-mute mt-1 line-clamp-2">{glue(a.body)}</p>}
      {a.status === 'pending' && a.effect && !compact && (
        <p className="mt-2.5 text-[12.5px] text-mute flex gap-2"><Icon name="arrow" className="w-3.5 h-3.5 mt-0.5 shrink-0" />Po akceptacji: {glue(a.effect)}</p>
      )}
      {a.status === 'pending' ? (
        isQ ? (
          <div className="mt-3 space-y-2">
            <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={2} placeholder="Twoja odpowiedź…" className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[16px] sm:text-[14px] outline-none focus:border-ink resize-y" />
            <div className="flex justify-end"><Btn kind="primary" disabled={busy} onClick={() => go('answered')}><Icon name="send" className="w-4 h-4" />Odpowiedz</Btn></div>
          </div>
        ) : (
          <div className="mt-3 flex justify-end gap-2">
            <Btn disabled={busy} onClick={() => go('no')}>Odrzuć</Btn>
            <Btn kind="primary" disabled={busy} onClick={() => go('yes')}><Icon name="check" className="w-4 h-4" />Akceptuj</Btn>
          </div>
        )
      ) : (
        <div className="mt-3 space-y-2">
          {a.answer && <p className="text-[13px]"><span className="text-mute">Twoja odpowiedź:</span> {a.answer}</p>}
          {a.result ? (
            <div className="rounded-lg bg-canvas border border-line p-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[12px] font-medium text-mute">Przygotowane przez {p?.name || 'zespół'}</span>
                <button onClick={copy} className="text-[12px] text-mute hover:text-ink inline-flex items-center gap-1"><Icon name="copy" className="w-3.5 h-3.5" />{copied ? 'Skopiowano' : 'Kopiuj'}</button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed">{a.result}</pre>
            </div>
          ) : (
            <p className="text-[12.5px] text-mute">
              {a.status === 'no' ? 'Odrzucone' : a.done ? 'Załatwione' : 'W kolejce na najbliższy dyżur'} · {when(a.decidedAt)}
            </p>
          )}
        </div>
      )}
      {err && <p className="text-[12.5px] text-hot mt-2">{err}</p>}
    </article>
  );
}

export function MessageRow({ m, onOpenPerson, dense = false }: { m: Doc; onOpenPerson?: (id: string) => void; dense?: boolean }) {
  const mine = m.from === 'ty';
  const toYou = m.to === 'ty';
  return (
    <div className={`flex gap-3 ${dense ? 'py-2.5' : 'py-3'}`}>
      <button onClick={() => !mine && onOpenPerson?.(m.from)} className="shrink-0"><Avatar id={m.from} size={dense ? 30 : 34} /></button>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] leading-tight flex items-baseline gap-1.5 flex-wrap">
          <span className="font-semibold">{nameOf(m.from)}</span>
          {BY_ID[m.from] && <span className="text-faint text-[12px]">{BY_ID[m.from].title}</span>}
          <span className="text-faint">→</span>
          <span className={toYou ? 'font-semibold text-hot' : 'text-mute'}>{nameOf(m.to)}</span>
          <span className="text-faint text-[12px] ml-auto whitespace-nowrap">{when(m.at)}</span>
        </div>
        <p className={`text-[13.5px] mt-1 leading-relaxed ${toYou ? 'text-ink' : 'text-[#3A3A40]'}`}>{glue(m.text)}</p>
      </div>
    </div>
  );
}
