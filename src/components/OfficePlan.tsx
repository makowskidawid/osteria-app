import { avatarUri, BY_ID, ROOMS, TEAM, type RoomId } from '../data/team';
import { useOffice } from '../data/store';
import { presenceOf, PRESENCE } from './ui';

/* Top-down floor plan, drawn like an architect's plan: walls, doors, windows,
   one desk per person with a nameplate. Coordinates in a 1000 x 640 box. */
type Box = { x: number; y: number; w: number; h: number };
const R: Record<RoomId, Box> = {
  sala: { x: 16, y: 16, w: 404, h: 318 },
  gabinet: { x: 420, y: 16, w: 160, h: 318 },
  marketing: { x: 580, y: 16, w: 404, h: 318 },
  finanse: { x: 16, y: 378, w: 484, h: 326 },
  zespol: { x: 500, y: 378, w: 484, h: 326 },
};
// desk centres per room, in room-local coordinates, filled in TEAM order
const SLOTS: Record<RoomId, [number, number][]> = {
  sala: [[112, 128], [292, 128], [112, 252], [292, 252]],
  gabinet: [[80, 140]],
  marketing: [[112, 128], [292, 128], [112, 252], [292, 252]],
  finanse: [[90, 130], [242, 130], [394, 130], [166, 254], [318, 254]],
  zespol: [[126, 130], [358, 130], [126, 254], [358, 254]],
};
const WALL = '#D6D3CC';

export function OfficePlan({ onOpen, selected }: { onOpen: (id: string) => void; selected?: string | null }) {
  const o = useOffice();
  const placed = TEAM.map((p) => {
    const idx = TEAM.filter((q) => q.room === p.room).indexOf(p);
    const [lx, ly] = SLOTS[p.room][idx];
    const b = R[p.room];
    return { p, x: b.x + lx, y: b.y + ly };
  });
  return (
    <svg viewBox="0 0 1000 720" className="w-full h-auto block select-none" role="img" aria-label="Plan biura">
      <defs>
        {placed.map(({ p }) => (
          <clipPath id={`c-${p.id}`} key={p.id}><circle r="23" cx="0" cy="0" /></clipPath>
        ))}
        <pattern id="floor" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" stroke="#EFEDE8" strokeWidth="1" />
        </pattern>
      </defs>
      {/* floor + corridor */}
      <rect x="8" y="8" width="984" height="704" rx="6" fill="#FBFBFA" />
      <rect x="16" y="334" width="968" height="44" fill="#F3F2EE" />
      <text x="500" y="360" textAnchor="middle" fontSize="11" fill="#A1A1A8" fontWeight="500">korytarz</text>
      {/* rooms */}
      {ROOMS.map((r) => {
        const b = R[r.id];
        const n = TEAM.filter((p) => p.room === r.id).length;
        return (
          <g key={r.id}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={r.tint} />
            <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="url(#floor)" opacity=".7" />
            <text x={b.x + 16} y={b.y + 26} fontSize="12.5" fontWeight="600" fill="#3A3A40">{r.name}</text>
            <text x={b.x + 16} y={b.y + 42} fontSize="11" fill="#8A8A90">{n} {n === 1 ? 'osoba' : n < 5 ? 'osoby' : 'osób'}</text>
          </g>
        );
      })}
      {/* walls with door gaps toward the corridor */}
      <g stroke={WALL} strokeWidth="5" strokeLinecap="square" fill="none">
        <rect x="10" y="10" width="980" height="700" rx="4" strokeWidth="7" />
        <path d="M420 12V334M580 12V334M500 378V708" />
        <path d="M14 334H180M232 334H450M550 334H770M822 334H986" />
        <path d="M14 378H190M242 378H610M662 378H986" />
      </g>
      {/* windows on the outer wall */}
      <g stroke="#B9CBDB" strokeWidth="4">
        <path d="M70 10H190M250 10H370M640 10H760M820 10H940M70 710H220M300 710H440M560 710H700M780 710H930M10 80V250M990 80V250M10 440V640M990 440V640" />
      </g>
      {/* plants */}
      {[[400, 314], [600, 314], [36, 690], [964, 690], [480, 690]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="11" fill="#9DB48A" /><circle r="6" cx="5" cy="-4" fill="#B5C9A3" />
        </g>
      ))}
      {/* boss's small meeting table */}
      <g transform="translate(500 262)">
        <circle r="22" fill="#fff" stroke="#E2E0DA" />
        {[0, 90, 180, 270].map((a) => (
          <circle key={a} r="6" cx={Math.cos((a * Math.PI) / 180) * 34} cy={Math.sin((a * Math.PI) / 180) * 34} fill="#E9E7E2" />
        ))}
      </g>
      {/* desks and people */}
      {placed.map(({ p, x, y }) => {
        const a = o.agents[p.id];
        const pr = presenceOf(a);
        const pend = o.pending.filter((q) => q.person === p.id).length;
        const sel = selected === p.id;
        const dw = p.id === 'szef' ? 134 : 132;
        return (
          <g
            key={p.id}
            transform={`translate(${x} ${y})`}
            className="cursor-pointer outline-none group"
            role="button"
            tabIndex={0}
            aria-label={`${p.name}, ${p.title}`}
            onClick={() => onOpen(p.id)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(p.id); } }}
          >
            {/* chair */}
            <rect x="-20" y="-58" width="40" height="22" rx="8" fill="#E4E1DA" />
            {/* person */}
            <g transform="translate(0 -40)">
              <circle r="27" fill="#fff" className={sel ? '' : 'group-hover:fill-[#141416]'} />
              {sel && <circle r="27" fill="#141416" />}
              <image href={avatarUri(BY_ID[p.id])} x="-23" y="-23" width="46" height="46" clipPath={`url(#c-${p.id})`} />
              <circle cx="18" cy="18" r="6.5" fill="#fff" />
              <circle cx="18" cy="18" r="4.5" className={PRESENCE[pr].dot.replace('bg-', 'fill-')} />
              {pend > 0 && (
                <g transform="translate(20 -22)">
                  <circle r="10" fill="#C2410C" stroke="#fff" strokeWidth="2" />
                  <text y="4" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">{pend}</text>
                </g>
              )}
            </g>
            {/* desk with nameplate */}
            <rect x={-dw / 2} y="-8" width={dw} height="50" rx="8" fill="#fff" stroke={sel ? '#141416' : '#E2E0DA'} strokeWidth={sel ? 1.5 : 1} className="group-hover:stroke-[#141416] transition-colors" />
            <text y="15" textAnchor="middle" fontSize="13" fontWeight="600" fill="#141416">{p.name}</text>
            <text y="31" textAnchor="middle" fontSize="10.5" fill="#6E6E76">{p.title}</text>
          </g>
        );
      })}
    </svg>
  );
}
