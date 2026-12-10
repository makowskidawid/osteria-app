import type { ReactNode } from 'react';
import { avatarUri, BY_ID } from '../data/team';
import type { Doc } from '../data/source';

const P: Record<string, ReactNode> = {
  office: <><path d="M3 21h18" /><path d="M5 21V7l7-4 7 4v14" /><path d="M9 21v-5h6v5" /><path d="M9 10h.01M15 10h.01" /></>,
  inbox: <><path d="M22 12h-6l-2 3h-4l-2-3H2" /><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></>,
  chat: <><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z" /></>,
  chart: <><path d="M3 3v18h18" /><path d="M7 16v-5M12 16V8M17 16v-8" /></>,
  doc: <><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z" /><path d="M14 2v5h5M8 13h8M8 17h5" /></>,
  team: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  x: <><path d="M18 6 6 18M6 6l12 12" /></>,
  send: <><path d="m22 2-7 20-4-9-9-4z" /><path d="M22 2 11 13" /></>,
  check: <><path d="M20 6 9 17l-5-5" /></>,
  arrow: <><path d="M5 12h14M12 5l7 7-7 7" /></>,
  bell: <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>,
  copy: <><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>,
  spark: <><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8" /></>,
};
export function Icon({ name, className = 'w-[18px] h-[18px]' }: { name: keyof typeof P | string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name]}
    </svg>
  );
}

export type Presence = 'busy' | 'on' | 'wait' | 'soon';
export function presenceOf(agent?: Doc): Presence {
  if (!agent) return 'soon';
  if (agent.status === 'czeka') return 'wait';
  if (agent.status !== 'dziala') return 'soon';
  const t = agent.lastRun ? +new Date(agent.lastRun) : 0;
  return Date.now() - t < 2 * 3600e3 ? 'busy' : 'on';
}
export const PRESENCE: Record<Presence, { label: string; dot: string; text: string; bg: string }> = {
  busy: { label: 'Pracuje', dot: 'bg-ok', text: 'text-ok', bg: 'bg-[#E9F3EC]' },
  on: { label: 'Na zmianie', dot: 'bg-ok', text: 'text-ok', bg: 'bg-[#E9F3EC]' },
  wait: { label: 'Czeka na dostęp', dot: 'bg-warn', text: 'text-warn', bg: 'bg-[#FBF1E2]' },
  soon: { label: 'Wkrótce', dot: 'bg-faint', text: 'text-mute', bg: 'bg-[#F1F1EF]' },
};

export function Avatar({ id, size = 36, presence, ring = true }: { id: string; size?: number; presence?: Presence; ring?: boolean }) {
  const p = BY_ID[id];
  if (!p) {
    return (
      <span className="inline-grid place-items-center rounded-full bg-ink text-white font-semibold shrink-0" style={{ width: size, height: size, fontSize: size * 0.38 }}>
        {id === 'ty' ? 'D' : '?'}
      </span>
    );
  }
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      <img src={avatarUri(p)} alt="" width={size} height={size} className={`rounded-full ${ring ? 'ring-1 ring-black/5' : ''}`} />
      {presence && (
        <span className={`absolute right-0 bottom-0 rounded-full border-2 border-white ${PRESENCE[presence].dot}`} style={{ width: Math.max(9, size * 0.26), height: Math.max(9, size * 0.26) }} />
      )}
    </span>
  );
}

export function PresencePill({ p }: { p: Presence }) {
  const s = PRESENCE[p];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[12px] font-medium ${s.bg} ${s.text} whitespace-nowrap`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot} ${p === 'busy' ? 'animate-pulse' : ''}`} />
      {s.label}
    </span>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`bg-white border border-line rounded-xl shadow-card ${className}`}>{children}</section>;
}
export function CardHead({ title, right, sub }: { title: string; right?: ReactNode; sub?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
      <div>
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>
        {sub && <p className="text-[12.5px] text-mute mt-0.5">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Btn({ children, onClick, kind = 'ghost', disabled, className = '', type = 'button' }: { children: ReactNode; onClick?: () => void; kind?: 'primary' | 'ghost' | 'soft'; disabled?: boolean; className?: string; type?: 'button' | 'submit' }) {
  const k = kind === 'primary' ? 'bg-ink text-white hover:bg-black' : kind === 'soft' ? 'bg-[#F1F1EF] hover:bg-[#E9E9E6] text-ink' : 'bg-white border border-line hover:bg-[#F7F7F5] text-ink';
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`inline-flex items-center justify-center gap-2 h-9 px-3.5 rounded-lg text-[13.5px] font-medium transition-colors disabled:opacity-50 ${k} ${className}`}>
      {children}
    </button>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-[13px] text-mute py-6 text-center">{children}</p>;
}
