/* Service worker : la page vient du réseau quand il est disponible (mise à jour dès le premier rechargement) et reste ouvrable sans réseau grâce à la copie en mémoire. */
var CACHE='lod-v11v-1';
var FICHIERS=['./','./index.html','./manifest.webmanifest','./apple-touch-icon.png','./favicon.png','./icone_192x192.png','./icone_512x512.png'];
var DELAI=4000;
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(FICHIERS.map(function(u){return c.add(new Request(u,{cache:'reload'}));}));
  }).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(noms){
    return Promise.all(noms.filter(function(n){return n!==CACHE;}).map(function(n){return caches.delete(n);}));
  }).then(function(){return self.clients.claim();}));
});
function enMemoire(rep){
  return caches.open(CACHE).then(function(c){
    return Promise.all([c.put('./index.html',rep.clone()),c.put('./',rep.clone())]);
  });
}
function pageReseau(r,estPage){
  var demande=fetch(r.url,{cache:'no-store',credentials:'same-origin'}).then(function(rep){
    if(!rep||!rep.ok)throw new Error('reseau');
    if(!estPage||(rep.headers.get('Content-Type')||'').toLowerCase().indexOf('text/html')<0)return rep;
    return enMemoire(rep.clone()).then(function(){return rep;});
  });
  var delai=new Promise(function(res,rej){setTimeout(function(){rej(new Error('delai'));},DELAI);});
  return Promise.race([demande,delai]).catch(function(){
    return caches.match('./index.html');
  });
}
self.addEventListener('fetch',function(e){
  var r=e.request;
  if(r.method!=='GET')return;
  var u=new URL(r.url);
  if(u.origin!==self.location.origin)return;
  var chemin=u.pathname;
  var estPage=(chemin==='/'||chemin==='/index.html');
  if(r.mode==='navigate'||estPage){
    e.respondWith(pageReseau(r,estPage));
    return;
  }
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(function(h){
    return h||Response.error();
  }));
});
