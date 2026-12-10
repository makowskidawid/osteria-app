-- Biuro Osterii — baza w Supabase (uruchom raz w SQL Editor)
-- Jedna tabela dokumentów, taka sama struktura jak w obecnym biurze: collection / id / data.

create table if not exists public.docs (
  collection text not null,
  id         text not null,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);
create index if not exists docs_collection_idx on public.docs (collection);

-- Kto może wejść do biura: tylko adresy z tej listy (dopisz swój e-mail).
create table if not exists public.owners (email text primary key);

alter table public.docs   enable row level security;
alter table public.owners enable row level security;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from owners where email = auth.jwt() ->> 'email');
$$;

drop policy if exists docs_owner_all on public.docs;
create policy docs_owner_all on public.docs for all to authenticated
  using (public.is_owner()) with check (public.is_owner());

-- Częściowa aktualizacja dokumentu (scalanie pól), używana przez aplikację.
create or replace function public.merge_doc(p_collection text, p_id text, p_patch jsonb) returns void
language plpgsql security invoker set search_path = public as $$
begin
  update docs set data = data || p_patch, updated_at = now()
   where collection = p_collection and id = p_id;
  if not found then raise exception 'doc % / % not found', p_collection, p_id; end if;
end $$;

-- Zapis od agentów: jeden tajny token, bez logowania. Token trzymasz tylko Ty i zadania agentów.
create table if not exists public.agent_tokens (token text primary key, note text);
alter table public.agent_tokens enable row level security;  -- brak polityk = niewidoczne z zewnątrz

-- ops: [{"op":"set"|"merge"|"delete","collection":"…","id":"…","data":{…}}]
create or replace function public.agent_write(p_token text, p_ops jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare o jsonb; n int := 0;
begin
  if not exists (select 1 from agent_tokens where token = p_token) then raise exception 'bad token'; end if;
  for o in select * from jsonb_array_elements(p_ops) loop
    if o->>'op' = 'delete' then
      delete from docs where collection = o->>'collection' and id = o->>'id';
    elsif o->>'op' = 'merge' then
      insert into docs(collection, id, data) values (o->>'collection', o->>'id', o->'data')
      on conflict (collection, id) do update set data = docs.data || excluded.data, updated_at = now();
    else
      insert into docs(collection, id, data) values (o->>'collection', o->>'id', o->'data')
      on conflict (collection, id) do update set data = excluded.data, updated_at = now();
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;

create or replace function public.agent_read(p_token text, p_collection text) returns setof jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from agent_tokens where token = p_token) then raise exception 'bad token'; end if;
  return query select jsonb_build_object('id', id, 'data', data, 'updated_at', updated_at) from docs where collection = p_collection;
end $$;

grant execute on function public.agent_write(text, jsonb) to anon, authenticated;
grant execute on function public.agent_read(text, text) to anon, authenticated;

-- Na żywo w aplikacji
alter publication supabase_realtime add table public.docs;

-- Uprawnienia API (projekt utworzony bez automatycznego dostępu do nowych tabel)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.docs to authenticated;
grant execute on function public.merge_doc(text, text, jsonb) to authenticated;
grant execute on function public.is_owner() to authenticated;
