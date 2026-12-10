/* Data layer. The same app runs in two places:
   - inside Claude (artifact preview): documents live in the artifact's own database;
   - on external hosting: documents live in Supabase, table `docs` (see supabase/schema.sql). */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type Doc = { id: string; [k: string]: any };
export type Unsub = () => void;

export interface Source {
  kind: 'artifact' | 'supabase';
  watch(collection: string, cb: (docs: Doc[]) => void, onError?: (e: unknown) => void): Unsub;
  update(collection: string, id: string, patch: Record<string, any>): Promise<void>;
  add(collection: string, data: Record<string, any>): Promise<void>;
}

declare global {
  interface Window { claude?: { use(name: string): Promise<any> } }
}

async function artifactSource(): Promise<Source | null> {
  // inside Claude the runtime attaches window.claude shortly after load
  const inFrame = window.self !== window.top || /claudeusercontent|claude\.ai|frame\.localhost/.test(location.hostname);
  for (let i = 0; !window.claude?.use && inFrame && i < 40; i++) await new Promise((r) => setTimeout(r, 100));
  if (!window.claude?.use) return null;
  const db = await window.claude.use('db');
  if (!db) return null;
  return {
    kind: 'artifact',
    watch(collection, cb, onError) {
      return db.collection(collection).onSnapshot(
        (s: any) => cb(s.docs.map((d: any) => ({ id: d.id, ...d.data() }))),
        onError,
      );
    },
    update: (c, id, patch) => db.doc(`${c}/${id}`).update(patch),
    add: (c, data) => db.collection(c).add(data).then(() => undefined),
  };
}

function supabaseSource(sb: SupabaseClient): Source {
  return {
    kind: 'supabase',
    watch(collection, cb, onError) {
      const map = new Map<string, Doc>();
      const emit = () => cb([...map.values()]);
      sb.from('docs').select('id,data').eq('collection', collection).then(({ data, error }) => {
        if (error) return onError?.(error);
        (data || []).forEach((r: any) => map.set(r.id, { id: r.id, ...r.data }));
        emit();
      });
      const ch = sb
        .channel(`docs-${collection}-${Math.random().toString(36).slice(2)}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'docs', filter: `collection=eq.${collection}` }, (p: any) => {
          if (p.eventType === 'DELETE') map.delete(p.old.id);
          else map.set(p.new.id, { id: p.new.id, ...p.new.data });
          emit();
        })
        .subscribe();
      return () => { sb.removeChannel(ch); };
    },
    async update(collection, id, patch) {
      const { error } = await sb.rpc('merge_doc', { p_collection: collection, p_id: id, p_patch: patch });
      if (error) throw error;
    },
    async add(collection, data) {
      const { error } = await sb.from('docs').insert({ collection, id: crypto.randomUUID(), data });
      if (error) throw error;
    },
  };
}

export const supabase: SupabaseClient | null =
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
    ? createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
    : null;

export async function connect(): Promise<Source | 'login' | null> {
  const a = await artifactSource().catch(() => null);
  if (a) return a;
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return 'login';
    return supabaseSource(supabase);
  }
  return null;
}
