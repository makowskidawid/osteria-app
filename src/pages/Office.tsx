import { useOffice } from '../data/store';
import { ROOMS, TEAM } from '../data/team';
import { glue, zl } from '../format';
import { Decision, MessageRow } from '../components/bits';
import { OfficePlan } from '../components/OfficePlan';
import { Avatar, Card, CardHead, Empty, presenceOf, PRESENCE } from '../components/ui';

export function Kpis() {
  const o = useOffice();
  const k = o.kpi;
  const working = TEAM.filter((p) => ['busy', 'on'].includes(presenceOf(o.agents[p.id]))).length;
  const t = k?.target || 0;
  const pct = t ? (k!.gross / t) * 100 : 0;
  const pace = t && k?.daysInMonth ? (k.dayOfMonth / k.daysInMonth) * 100 : 0;
  const fpct = t ? (k!.forecast / t) * 100 : 0;
  const items = [
    { l: 'Sprzedaż w miesiącu', v: zl(k?.gross), d: `${pct.toFixed(0)}% celu ${zl(t)}`, bar: pct, mark: pace },
    { l: 'Prognoza na koniec', v: zl(k?.forecast), d: `${fpct.toFixed(0)}% celu`, bar: fpct },
    { l: 'Rachunki · średnio', v: `${k?.orders ?? '—'} · ${zl(k?.avg)}`, d: k?.ordersNote || '' },
    { l: 'Zespół', v: `${working} z ${TEAM.length} w pracy`, d: o.pending.length ? `${o.pending.length} ${o.pending.length === 1 ? 'sprawa czeka' : 'spraw czeka'} na Ciebie` : 'nic nie czeka na Ciebie' },
  ];
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
      {items.map((x) => (
        <Card key={x.l} className="px-4 py-3.5">
          <p className="text-[12.5px] text-mute">{x.l}</p>
          <p className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] mt-0.5 whitespace-nowrap">{x.v}</p>
          {x.bar !== undefined && (
            <div className="relative h-1.5 rounded-full bg-[#EFEEEA] mt-2.5">
              <div className="absolute inset-y-0 left-0 rounded-full bg-ink" style={{ width: `${Math.min(100, x.bar)}%` }} />
              {x.mark !== undefined && <div className="absolute -top-1 h-3.5 w-0.5 rounded bg-hot" style={{ left: `${Math.min(100, x.mark)}%` }} title="tempo" />}
            </div>
          )}
          <p className="text-[12px] text-mute mt-2">{x.d}</p>
        </Card>
      ))}
    </div>
  );
}

function RoomsList({ onOpen }: { onOpen: (id: string) => void }) {
  const o = useOffice();
  return (
    <div className="divide-y divide-line">
      {ROOMS.map((r) => (
        <div key={r.id} className="px-4 py-3">
          <p className="text-[12px] font-semibold text-mute mb-2 flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: r.accent }} />{r.name}</p>
          <div className="space-y-1">
            {TEAM.filter((p) => p.room === r.id).map((p) => {
              const a = o.agents[p.id];
              const pr = presenceOf(a);
              const pend = o.pending.filter((q) => q.person === p.id).length;
              return (
                <button key={p.id} onClick={() => onOpen(p.id)} className="w-full flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-canvas text-left">
                  <Avatar id={p.id} size={40} presence={pr} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold">{p.name} <span className="font-normal text-mute text-[12.5px]">· {p.title}</span></span>
                    <span className="block text-[12.5px] text-mute truncate">{glue(a?.last) || PRESENCE[pr].label}</span>
                  </span>
                  {pend > 0 && <span className="h-5 min-w-5 px-1.5 rounded-full bg-hot text-white text-[11px] font-semibold grid place-items-center">{pend}</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export function OfficePage({ onOpen, selected, go }: { onOpen: (id: string) => void; selected: string | null; go: (v: string) => void }) {
  const o = useOffice();
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Dzień dobry' : hour < 18 ? 'Cześć' : 'Dobry wieczór';
  const today = new Date().toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <div className="space-y-5">
      <div>
        <p className="text-[13px] text-mute first-letter:uppercase">{today}</p>
        <h1 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.02em] mt-0.5">{hello}, Dawid</h1>
        {o.kpi?.headline && <p className="text-[14px] text-[#3A3A40] mt-1 max-w-[80ch]">{glue(o.kpi.headline)}</p>}
      </div>
      <Kpis />
      <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_400px]">
        <Card className="overflow-hidden">
          <CardHead title="Biuro" sub="Kliknij osobę, żeby zobaczyć, nad czym pracuje, i z nią porozmawiać." right={
            <div className="hidden sm:flex items-center gap-3 text-[12px] text-mute">
              {(['busy', 'wait', 'soon'] as const).map((k) => <span key={k} className="flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${PRESENCE[k].dot}`} />{PRESENCE[k].label}</span>)}
            </div>
          } />
          <div className="hidden md:block px-4 pb-4 max-w-[1080px]"><OfficePlan onOpen={onOpen} selected={selected} /></div>
          <div className="md:hidden border-t border-line"><RoomsList onOpen={onOpen} /></div>
        </Card>
        <div className="grid gap-5 content-start lg:grid-cols-2 2xl:grid-cols-1">
          <Card>
            <CardHead title="Czeka na Ciebie" right={o.pending.length > 3 ? <button onClick={() => go('skrzynka')} className="text-[12.5px] text-mute hover:text-ink">Wszystkie ({o.pending.length})</button> : undefined} />
            <div className="px-4 pb-4 space-y-3">
              {o.pending.length ? o.pending.slice(0, 3).map((a) => <Decision key={a.id} a={a} compact onOpenPerson={onOpen} />) : <Empty>Wszystko załatwione.</Empty>}
            </div>
          </Card>
          <Card>
            <CardHead title="Teraz w biurze" right={<button onClick={() => go('rozmowy')} className="text-[12.5px] text-mute hover:text-ink">Wszystkie rozmowy</button>} />
            <div className="px-5 pb-3 divide-y divide-line">
              {o.messages.slice(0, 7).map((m) => <MessageRow key={m.id} m={m} onOpenPerson={onOpen} dense />)}
              {!o.messages.length && <Empty>Cisza w biurze.</Empty>}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
