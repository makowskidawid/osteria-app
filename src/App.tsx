import { useCallback, useEffect, useState } from 'react';
import { connect, supabase, type Source } from './data/source';
import { OfficeCtx, useOfficeData } from './data/store';
import { AgentPanel } from './components/AgentPanel';
import { Avatar, Icon } from './components/ui';
import { OfficePage } from './pages/Office';
import { InboxPage } from './pages/Inbox';
import { ChatPage } from './pages/Chat';
import { ResultsPage } from './pages/Results';
import { ReportsPage } from './pages/Reports';
import { TeamPage } from './pages/Team';

const NAV = [
  ['biuro', 'Biuro', 'office'],
  ['skrzynka', 'Skrzynka', 'inbox'],
  ['rozmowy', 'Rozmowy', 'chat'],
  ['wyniki', 'Wyniki', 'chart'],
  ['raporty', 'Raporty', 'doc'],
  ['zespol', 'Zespół', 'team'],
] as const;
type View = (typeof NAV)[number][0];
const SOURCES: [string, string][] = [['POSbistro', 'sprzedaz'], ['Saldeo', 'zakupy'], ['MójStolik', 'rezerwacje'], ['Google Ads', 'ads'], ['Instagram i Facebook', 'social'], ['Poczta', 'poczta']];

const readView = (): View => {
  const h = location.hash.slice(1);
  return (NAV.find((n) => n[0] === h)?.[0] || 'biuro') as View;
};

function Login() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  return (
    <div className="min-h-screen grid place-items-center px-4">
      <form className="w-full max-w-sm bg-white border border-line rounded-2xl shadow-card p-7" onSubmit={async (e) => {
        e.preventDefault(); setErr('');
        const { error } = await supabase!.auth.signInWithOtp({ email, options: { emailRedirectTo: location.href.split('#')[0] } });
        if (error) setErr('Nie udało się wysłać linku.'); else setSent(true);
      }}>
        <div className="h-10 w-10 rounded-xl bg-ink text-white grid place-items-center font-semibold text-[13px] mb-5">OA</div>
        <h1 className="text-[20px] font-semibold">Biuro Osterii</h1>
        <p className="text-[13.5px] text-mute mt-1 mb-5">{sent ? 'Sprawdź skrzynkę — wysłaliśmy link do logowania.' : 'Zaloguj się linkiem wysłanym na e-mail.'}</p>
        {!sent && <>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e-mail" className="w-full h-10 rounded-lg border border-line px-3 text-[16px] outline-none focus:border-ink" />
          <button className="mt-3 w-full h-10 rounded-lg bg-ink text-white text-[14px] font-medium">Wyślij link</button>
          {err && <p className="text-[12.5px] text-hot mt-2">{err}</p>}
        </>}
      </form>
    </div>
  );
}

export default function App() {
  const [source, setSource] = useState<Source | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'login' | 'none'>('loading');
  const [view, setView] = useState<View>(readView());
  const [sel, setSel] = useState<string | null>(null);
  const office = useOfficeData(source);

  useEffect(() => {
    connect().then((s) => {
      if (s === 'login') setState('login');
      else if (!s) setState('none');
      else { setSource(s); setState('ok'); }
    });
    const h = () => setView(readView());
    addEventListener('hashchange', h);
    return () => removeEventListener('hashchange', h);
  }, []);
  const go = useCallback((v: string) => { location.hash = v; setView(v as View); window.scrollTo(0, 0); }, []);
  const open = useCallback((id: string) => setSel(id), []);

  if (state === 'login') return <Login />;
  if (state === 'none') return <div className="min-h-screen grid place-items-center text-mute text-[14px] px-6 text-center">Biuro nie jest jeszcze połączone z bazą danych.</div>;
  if (state === 'loading' || !office.ready) return <div className="min-h-screen grid place-items-center text-mute text-[14px]">Otwieram biuro…</div>;

  const page = {
    biuro: <OfficePage onOpen={open} selected={sel} go={go} />,
    skrzynka: <InboxPage onOpen={open} />,
    rozmowy: <ChatPage onOpen={open} />,
    wyniki: <ResultsPage onOpen={open} />,
    raporty: <ReportsPage />,
    zespol: <TeamPage onOpen={open} />,
  }[view];

  return (
    <OfficeCtx.Provider value={office}>
      <div className="min-h-screen lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside className="hidden lg:flex flex-col sticky top-0 h-screen border-r border-line bg-[#FBFBFA] px-3 py-5">
          <div className="flex items-center gap-2.5 px-2.5 mb-6">
            <div className="h-9 w-9 rounded-[10px] bg-ink text-white grid place-items-center font-semibold text-[12.5px] tracking-wide">OA</div>
            <div><p className="text-[14px] font-semibold leading-tight">Osteria Antonina</p><p className="text-[12px] text-mute">Biuro</p></div>
          </div>
          <nav className="space-y-0.5">
            {NAV.map(([k, l, ic]) => (
              <a key={k} href={`#${k}`} onClick={(e) => { e.preventDefault(); go(k); }} aria-current={view === k ? 'page' : undefined}
                className={`flex items-center gap-3 h-9 px-2.5 rounded-lg text-[14px] font-medium ${view === k ? 'bg-white border border-line shadow-card text-ink' : 'text-[#4A4A52] hover:bg-[#F1F1EE]'}`}>
                <Icon name={ic} />{l}
                {k === 'skrzynka' && office.pending.length > 0 && <span className="ml-auto h-5 min-w-5 px-1.5 rounded-full bg-hot text-white text-[11px] font-semibold grid place-items-center">{office.pending.length}</span>}
              </a>
            ))}
          </nav>
          <div className="mt-8 px-2.5">
            <p className="text-[11.5px] font-semibold text-faint mb-2">Połączenia</p>
            <ul className="space-y-1.5">
              {SOURCES.map(([n, id]) => {
                const s = office.agents[id]?.status;
                return <li key={n} className="flex items-center gap-2 text-[12.5px] text-[#4A4A52]"><span className={`h-1.5 w-1.5 rounded-full ${s === 'dziala' ? 'bg-ok' : s === 'czeka' ? 'bg-warn' : 'bg-faint'}`} />{n}</li>;
              })}
            </ul>
          </div>
          <div className="mt-auto flex items-center gap-2.5 px-2.5 pt-4 border-t border-line">
            <Avatar id="ty" size={30} />
            <div className="min-w-0"><p className="text-[13px] font-semibold">Dawid</p><p className="text-[11.5px] text-mute flex items-center gap-1.5"><span className={`h-1.5 w-1.5 rounded-full ${office.live ? 'bg-ok' : 'bg-warn'}`} />{office.live ? 'na żywo' : 'przerwa w połączeniu'}</p></div>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="lg:hidden sticky top-0 z-30 bg-canvas/90 backdrop-blur border-b border-line px-4 h-14 flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-[9px] bg-ink text-white grid place-items-center font-semibold text-[11.5px]">OA</div>
            <p className="text-[15px] font-semibold">{NAV.find((n) => n[0] === view)?.[1]}</p>
            <span className={`ml-auto h-2 w-2 rounded-full ${office.live ? 'bg-ok' : 'bg-warn'}`} />
          </header>
          <main className="px-4 sm:px-6 lg:px-10 py-6 lg:py-8 pb-28 lg:pb-10 max-w-[1500px]">{page}</main>
        </div>

        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-line grid grid-cols-6 pb-[env(safe-area-inset-bottom)]">
          {NAV.map(([k, l, ic]) => (
            <a key={k} href={`#${k}`} onClick={(e) => { e.preventDefault(); go(k); }} className={`relative flex flex-col items-center gap-0.5 py-2 text-[10.5px] font-medium ${view === k ? 'text-ink' : 'text-faint'}`}>
              <Icon name={ic} className="w-5 h-5" />{l}
              {k === 'skrzynka' && office.pending.length > 0 && <span className="absolute top-1 left-1/2 ml-2 h-4 min-w-4 px-1 rounded-full bg-hot text-white text-[10px] font-semibold grid place-items-center">{office.pending.length}</span>}
            </a>
          ))}
        </nav>
      </div>
      {sel && <AgentPanel id={sel} onClose={() => setSel(null)} onOpen={open} />}
    </OfficeCtx.Provider>
  );
}
