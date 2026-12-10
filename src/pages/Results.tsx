import { useState } from 'react';
import { useOffice } from '../data/store';
import { BY_ID } from '../data/team';
import { glue, when, zl } from '../format';
import { Kpis } from './Office';
import { Avatar, Btn, Card, CardHead, Empty } from '../components/ui';

function DailyChart() {
  const o = useOffice();
  const days: any[] = Array.isArray(o.kpi?.daily) ? o.kpi!.daily : [];
  const [hover, setHover] = useState<number | null>(null);
  if (!days.length) return <Empty>Brak danych dziennych.</Empty>;
  const max = Math.max(1, ...days.map((d) => Math.max(d.g || 0, d.ly || 0, d.f || 0)));
  const h = hover != null ? days[hover] : null;
  return (
    <div>
      <div className="h-6 text-[12.5px] text-mute mb-2">
        {h ? <span><b className="text-ink">{new Date(h.d).toLocaleDateString('pl-PL', { weekday: 'short', day: 'numeric', month: 'short' })}</b> · {h.g != null ? `utarg ${zl(h.g)}` : `prognoza ${zl(h.f)}`}{h.ly ? ` · rok temu ${zl(h.ly)}` : ''}</span> : 'Najedź na dzień, żeby zobaczyć szczegóły.'}
      </div>
      <div className="flex items-end gap-[3px] h-[180px] border-b border-line" onMouseLeave={() => setHover(null)}>
        {days.map((d, i) => {
          const fut = d.g == null;
          const v = fut ? d.f || 0 : d.g;
          return (
            <div key={d.d} className="flex-1 h-full flex items-end relative cursor-default" onMouseEnter={() => setHover(i)}>
              {d.ly ? <div className="absolute bottom-0 left-0 right-0 border border-dashed border-faint border-b-0 rounded-t-sm" style={{ height: `${(d.ly / max) * 100}%` }} /> : null}
              <div className={`w-full rounded-t-[3px] relative ${fut ? 'bg-[#E3E1DB]' : 'bg-ink'} ${hover === i ? 'opacity-80' : ''}`} style={{ height: `${(v / max) * 100}%` }} />
            </div>
          );
        })}
      </div>
      <div className="flex gap-[3px] text-[10.5px] text-faint mt-1">{days.map((d, i) => <div key={d.d} className="flex-1 text-center">{i % 3 === 0 ? String(d.d).slice(-2) : ''}</div>)}</div>
      <div className="flex gap-4 flex-wrap text-[12px] text-mute mt-3">
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-3 rounded-sm bg-ink" />utarg brutto</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-3 rounded-sm bg-[#E3E1DB]" />prognoza</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-3 rounded-sm border border-dashed border-faint" />ten sam dzień rok temu</span>
      </div>
    </div>
  );
}

function Target() {
  const o = useOffice();
  const [v, setV] = useState('');
  const [msg, setMsg] = useState('');
  const save = async () => {
    const n = Math.round(Number(v.replace(/[^\d]/g, '')));
    if (!n || !o.source) { setMsg('Podaj kwotę.'); return; }
    try {
      await o.source.update('kpi', 'current', { target: n });
      await o.source.add('log', { at: new Date().toISOString(), who: 'Ty', text: `cel miesiąca: ${zl(n)}` });
      setMsg('Zapisano.'); setV('');
    } catch { setMsg('Nie udało się zapisać.'); }
  };
  return (
    <form className="flex items-center gap-2 flex-wrap" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <input value={v} onChange={(e) => setV(e.target.value)} inputMode="numeric" placeholder={o.kpi?.target ? String(o.kpi.target) : 'np. 155000'} aria-label="Cel miesiąca w zł" className="h-9 w-36 rounded-lg border border-line bg-white px-3 text-[16px] sm:text-[14px] outline-none focus:border-ink" />
      <Btn type="submit">Zmień cel</Btn>
      {msg && <span className="text-[12.5px] text-mute">{msg}</span>}
    </form>
  );
}

export function ResultsPage({ onOpen }: { onOpen: (id: string) => void }) {
  const o = useOffice();
  const c = o.kpi?.costs;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.02em]">Wyniki</h1>
        <p className="text-[14px] text-mute mt-1">{glue(o.kpi?.subline) || 'Sprzedaż, prognoza i to, co zauważył zespół.'}</p>
      </div>
      <Kpis />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card>
          <CardHead title="Utarg dzień po dniu" sub={o.kpi?.month ? `Miesiąc ${o.kpi.month}` : undefined} right={<Target />} />
          <div className="px-5 pb-5"><DailyChart /><p className="text-[12px] text-mute mt-4 leading-relaxed">{o.kpi?.method}</p></div>
        </Card>
        <Card>
          <CardHead title="Koszty w miesiącu" sub={c?.asOf ? `stan na ${when(c.asOf)}` : 'z faktur w Saldeo'} />
          <div className="px-5 pb-5">
            {c ? (
              <dl className="divide-y divide-line text-[14px]">
                {[['Kuchnia', c.kuchnia], ['Bar', c.bar], ['Chemia', c.chemia], ['Inne', c.inne]].map(([l, v]) => (
                  <div key={l as string} className="flex justify-between py-2.5"><dt className="text-mute">{l}</dt><dd className="font-medium">{zl(v)}</dd></div>
                ))}
                <div className="flex justify-between py-2.5"><dt className="font-semibold">Razem</dt><dd className="font-semibold">{zl(c.suma)}</dd></div>
              </dl>
            ) : <Empty>Paolo uzupełni koszty po pierwszym przeglądzie faktur w Saldeo.</Empty>}
          </div>
        </Card>
      </div>
      <Card>
        <CardHead title="Co zauważył zespół" />
        <ul className="px-5 pb-3 divide-y divide-line">
          {o.signals.map((s) => (
            <li key={s.id} className="py-3.5 flex gap-3.5">
              <span className={`mt-1 h-2.5 w-2.5 rounded-full shrink-0 ${s.level >= 3 ? 'bg-hot' : s.level === 2 ? 'bg-warn' : 'bg-faint'}`} />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold">{glue(s.title)}</p>
                <p className="text-[13.5px] text-[#3A3A40] mt-0.5 leading-relaxed">{glue(s.body)}</p>
                {s.person && (
                  <button onClick={() => onOpen(s.person)} className="mt-2 inline-flex items-center gap-2 text-[12px] text-mute hover:text-ink">
                    <Avatar id={s.person} size={20} />{BY_ID[s.person]?.name} · {s.source} · {when(s.createdAt)}
                  </button>
                )}
              </div>
            </li>
          ))}
          {!o.signals.length && <Empty>Na razie nic.</Empty>}
        </ul>
      </Card>
    </div>
  );
}
