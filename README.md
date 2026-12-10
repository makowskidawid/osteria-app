# Biuro Osterii

Wewnętrzna aplikacja Osterii Antonina: biuro cyfrowych pracowników (plan biura, skrzynka decyzji, rozmowy, wyniki, raporty, zespół).

## Uruchomienie na własnym hostingu (Vercel + Supabase)

1. **Supabase** (supabase.com, plan darmowy): nowy projekt → SQL Editor → wklej `supabase/schema.sql` → Run.
   Potem: `insert into owners(email) values ('twoj@email');` oraz
   `insert into agent_tokens(token, note) values ('<długi losowy token>', 'agenci Claude');`
   W Authentication → URL Configuration wpisz adres aplikacji z Vercela.
2. **Vercel** (vercel.com, logowanie przez GitHub): Import repozytorium → Framework: Vite →
   Environment Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (Supabase → Project Settings → API) → Deploy.
3. Logowanie do aplikacji: link na e-mail (tylko adresy z tabeli `owners`).

## Dane
Aplikacja czyta tabelę `docs` (kolekcje: agents, approvals, messages, signals, reports, log, kpi).
Agenci zapisują przez funkcję `agent_write(token, ops)`; Dawid pisze z aplikacji po zalogowaniu.

## Rozwój
`npm install && npm run dev` · build: `npm run build` (katalog `dist`).
