// Network-first: zawsze pobiera z sieci, cache tylko gdy offline
const CACHE = 'osteria-v340';

self.addEventListener('install', e => {
  // Natychmiast przejmij kontrolę — nie czekaj na zamknięcie kart
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  // Usuń wszystkie stare cache'e
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  // API, Supabase, fonty — zawsze sieć, bez cache
  if (
    e.request.url.includes('supabase.co') ||
    e.request.url.includes('fonts.g') ||
    e.request.url.includes('fonts.googleapis') ||
    e.request.url.includes('fonts.gstatic')
  ) {
    return; // przeglądarka obsługuje samodzielnie
  }

  // Network-first dla wszystkiego innego
  e.respondWith(
    fetch(e.request, { cache: 'no-store' })
      .then(res => {
        // Zapisz świeżą kopię do cache (jako fallback offline)
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      })
      .catch(() => {
        // Offline fallback — zwróć z cache jeśli jest
        return caches.match(e.request);
      })
  );
});

// Obsługa wiadomości z aplikacji
self.addEventListener('message', e => {
  if (e.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (e.data?.type === 'SHIFT_NOTIFICATION') {
    const { duration } = e.data;
    const h = Math.floor(duration / 60), m = duration % 60;
    const timeStr = h > 0 ? `${h}h ${m}min` : `${m} min`;
    self.registration.showNotification('⏱ Osteria – zmiana trwa ' + timeStr, {
      body: 'Pamiętaj o przerwie! Kliknij aby otworzyć aplikację.',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'shift-timer',
      requireInteraction: false,
      silent: false
    });
  }
});

// Kliknięcie w powiadomienie otwiera aplikację
function _badgeSync(){
  return self.registration.getNotifications().then(n=>{
    const nav=self.navigator;
    if(!nav) return;
    if(n.length>0 && nav.setAppBadge) return nav.setAppBadge(n.length);
    if(n.length===0 && nav.clearAppBadge) return nav.clearAppBadge();
  }).catch(()=>{});
}

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url=(e.notification.data && e.notification.data.url) || '/';
  let go=''; try{ go=new URL(url,self.location.origin).searchParams.get('go')||''; }catch(_){}
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const c of list) {
        if (c.url.includes(self.location.origin)) {
          if(go) try{ c.postMessage({type:'go', view:go}); }catch(_){}
          return c.focus();
        }
      }
      return clients.openWindow(url);
    }).then(()=>_badgeSync())
  );
});

// Web Push: wiadomość z serwera
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: 'Osteria', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Osteria Antonina', {
    body: d.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    data: { url: d.url || '/' }
  }).then(()=>_badgeSync()));
});
