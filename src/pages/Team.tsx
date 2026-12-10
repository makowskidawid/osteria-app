import { useOffice } from '../data/store';
import { ROOMS, TEAM } from '../data/team';
import { ago, glue } from '../format';
import { Avatar, presenceOf, PresencePill } from '../components/ui';

export function TeamPage({ onOpen }: { onOpen: (id: string) => void }) {
  const o = useOffice();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.02em]">Zespół</h1>
        <p className="text-[14px] text-mute mt-1">{TEAM.length} osób w pięciu działach.</p>
      </div>
      {ROOMS.map((r) => (
        <section key={r.id}>
          <h2 className="text-[13px] font-semibold text-mute mb-2.5 flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: r.accent }} />{r.name}</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {TEAM.filter((p) => p.room === r.id).map((p) => {
              const a = o.agents[p.id];
              const pend = o.pending.filter((q) => q.person === p.id).length;
              return (
                <button key={p.id} onClick={() => onOpen(p.id)} className="text-left bg-white border border-line rounded-xl shadow-card p-4 hover:border-[#CFCDC6] transition-colors">
                  <div className="flex items-center gap-3">
                    <Avatar id={p.id} size={48} presence={presenceOf(a)} />
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold">{p.name}</p>
                      <p className="text-[12.5px] text-mute">{p.title}</p>
                    </div>
                    {pend > 0 && <span className="ml-auto h-5 min-w-5 px-1.5 rounded-full bg-hot text-white text-[11px] font-semibold grid place-items-center">{pend}</span>}
                  </div>
                  <p className="text-[13px] text-[#3A3A40] mt-3 line-clamp-2 min-h-[38px]">{glue(a?.last) || '—'}</p>
                  <div className="mt-3 flex items-center justify-between gap-2"><PresencePill p={presenceOf(a)} /><span className="text-[11.5px] text-faint">{a?.lastRun ? ago(a.lastRun) : a?.schedule || ''}</span></div>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
