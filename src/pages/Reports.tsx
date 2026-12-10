import { useOffice } from '../data/store';
import { personIdFrom } from '../data/team';
import { glue, when } from '../format';
import { Avatar, Card, CardHead, Empty } from '../components/ui';

export function ReportsPage() {
  const o = useOffice();
  const last = (k: string) => o.reports.find((r) => r.kind === k);
  const plan = last('plan');
  const rap = last('raport');
  const lines = (r: any) => (Array.isArray(r.lines) ? r.lines : String(r.body || '').split('\n'));
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.02em]">Raporty</h1>
        <p className="text-[14px] text-mute mt-1">Plan dnia o 8:10, raport o 23:40. Vittorio składa je z wyników całego zespołu.</p>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {[['Plan dnia', plan], ['Raport wieczorny', rap]].map(([t, r]: any) => (
          <Card key={t}>
            <CardHead title={t} sub={r ? when(r.at) : undefined} right={<Avatar id="szef" size={28} />} />
            <div className="px-5 pb-5 text-[14px] leading-relaxed space-y-1">
              {r ? lines(r).map((l: string, i: number) => (l ? <p key={i}>{glue(l)}</p> : <div key={i} className="h-2" />)) : <Empty>Jeszcze nie ma.</Empty>}
            </div>
          </Card>
        ))}
      </div>
      <Card>
        <CardHead title="Dziennik pracy" sub="Kto co zrobił i kiedy" />
        <ul className="px-5 pb-3 divide-y divide-line">
          {o.log.slice(0, 80).map((l) => {
            const pid = personIdFrom({ who: l.who }) || (String(l.who).toLowerCase() === 'szef' ? 'szef' : undefined);
            return (
              <li key={l.id} className="py-2.5 grid grid-cols-[92px_28px_minmax(0,1fr)] gap-3 items-start text-[13.5px]">
                <time className="text-mute text-[12.5px] pt-0.5 whitespace-nowrap">{when(l.at)}</time>
                {pid ? <Avatar id={pid} size={24} /> : <Avatar id="ty" size={24} />}
                <p><span className="font-semibold">{l.who === 'szef' ? 'Vittorio' : l.who}</span> <span className="text-[#3A3A40]">{glue(String(l.text).replace(/^Vittorio: /, ''))}</span></p>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
