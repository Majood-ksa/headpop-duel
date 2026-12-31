/* ================= online free-for-all =================
   Every player owns their own body and publishes one small state object many times a second:
   where they are, what they fired, who they hit, and who popped them. The host also owns the round and the map.
   Everything read from another player is checked before use. */
function netPublish(dt){
  net.sendT -= dt; if(net.sendT > 0 || !net.tr) return; net.sendT = net.tr.rate;
  const P = player;
  const o = {v:3, id:P.id, nm:P.name, lk:P.look, w:P.weapon, a:P.abil, role:net.role, mn:net.mn, hb:(++net.hb)&1023,
    p:[r2(P.x),r2(P.y),r2(P.z), r2(P.vx),r2(P.vy),r2(P.vz), r3(wrap(P.yaw)), r3(P.pitch)],
    i:r3(P.infl), f:(P.dashing?1:0)|(P.onGround?2:0)|((P.dead || !started)?4:0)|(P.shieldT>0?8:0)|(P.shrinkT>0?16:0)|(P.spawnT>0?32:0)|(P.freezeT>0?64:0),
    zn:zones.filter(z => z.owner === P).slice(0,4).map(z => [z.type === 'vortex' ? 1 : 2, r2(z.x), r2(z.y), r2(z.z), r2(z.t)]),
    g:P.hook ? [r2(P.hook.x),r2(P.hook.y),r2(P.hook.z)] : 0,
    sh:net.shLog.slice(), ht:net.htLog.slice(), fx:net.fxLog.slice(), kl:Object.assign({}, net.kl)};
  if(net.role === 'host'){ o.ph = net.ph; o.th = [net.thSeq, th.b, th.warned ? 1 : 0]; }
  net.tr.send(o);
}
function maxId(a){ let m = 0; if(Array.isArray(a)) for(const x of a) if(Array.isArray(x) && num(x[0],0) > m) m = x[0]; return m; }
function cleanName(s){ return (typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0,12) || 'Eyeball'; }
/* the full list of the other players' latest states */
function netFrame(list){
  const seen = new Set();
  for(const o of list){
    if(!o || o.v !== 3 || typeof o.id !== 'string' || o.id === player.id || !/^p[a-z0-9]{5}$/.test(o.id) || seen.has(o.id)) continue;
    let e = net.rem.get(o.id);
    if(!e){
      if(net.rem.size >= 7) continue;
      e = makeEnt('remote', o.id, cleanName(o.nm), 0); e.snap = true; e.dead = true;
      net.rem.set(o.id, e); ents.push(e); feed(e.name + ' joined');
    }
    seen.add(o.id); e.st = o; e.stAt = performance.now();
  }
  for(const [id, e] of net.rem) if(!seen.has(id)){
    net.rem.delete(id); ents = ents.filter(x => x !== e); feed(e.name + ' left');
    if(e.isHost && net.role === 'guest'){ netLeave('The host left, so the duel ended.'); return; }
  }
  rosterDirty = true;
}
function netApplyEnt(e, dt){
  const o = e.st; if(!o) return;
  const nm = cleanName(o.nm); if(nm !== e.name){ e.name = nm; rosterDirty = true; }
  const lk = clamp(num(o.lk,0)|0, 0, LOOKS.length-1), w = clamp(num(o.w,0)|0, 0, WEAPONS.length-1), a = clamp(num(o.a,0)|0, 0, ABIL.length-1);
  if(lk !== e.look || w !== e.weapon || a !== e.abil){ e.look = lk; e.weapon = w; e.abil = a; rosterDirty = true; }
  e.isHost = o.role === 'host';
  const mn = num(o.mn,0)|0, same = mn === net.mn;

  /* guests follow the host's round and the host's map */
  if(e.isHost && net.role === 'guest'){
    const ph = num(o.ph,0)|0;
    if(mn !== net.mn){ net.mn = mn; if(ph === 1) netBegin(); }
    else if(ph === 2 && (state === 'play' || state === 'countdown')){ let top = player; for(const x of ents) if(x.kills > top.kills) top = x; endMatch(top); }
    if(Array.isArray(o.th)){
      const seq = num(o.th[0],0), idx = clamp(num(o.th[1],0)|0, 0, THEMES.length-1);
      if(net.seenTh === -1) themeSet(idx); else if(seq !== net.seenTh) themeStart(idx);
      net.seenTh = seq;
      const wn = o.th[2] ? 1 : 0;
      if(wn && !net.seenWarn && state === 'play'){ banner('THE MAP IS CHANGING', 'Hold on to your hat.', 3.2); sfx.warn(); }
      net.seenWarn = wn;
    }
  }

  const p = o.p;
  if(Array.isArray(p)){
    const age = Math.min(0.25, (performance.now()-e.stAt)/1000);
    const vx = clamp(num(p[3],0),-40,40), vy = clamp(num(p[4],0),-40,40), vz = clamp(num(p[5],0),-40,40);
    const tx = clamp(num(p[0],e.x),-200,200)+vx*age, ty = clamp(num(p[1],e.y),-60,200)+vy*age, tz = clamp(num(p[2],e.z),-200,200)+vz*age;
    const k = (e.snap || Math.hypot(tx-e.x, ty-e.y, tz-e.z) > 6) ? 1 : Math.min(1, dt*16);
    e.x += (tx-e.x)*k; e.y += (ty-e.y)*k; e.z += (tz-e.z)*k; e.vx = vx; e.vy = vy; e.vz = vz;
    const t = Math.min(1, dt*20);
    e.yaw += wrap(num(p[6],e.yaw)-e.yaw)*t; e.pitch += (clamp(num(p[7],0),-1.5,1.5)-e.pitch)*t;
    e.snap = false;
  }
  const f = num(o.f,0)|0;
  e.infl = clamp(num(o.i,0),0,1.2); e.dashing = !!(f&1); e.onGround = !!(f&2); e.dead = !!(f&4) || !same;
  e.shieldT = f&8 ? 1 : 0; e.shrinkT = f&16 ? 1 : 0; e.spawnT = f&32 ? 1 : 0; e.freezeT = f&64 ? 1 : 0;
  /* their whirlpools and mines; a mine I already stepped on stays hidden until they take it away */
  const zn = [];
  if(same && Array.isArray(o.zn)) for(const z of o.zn.slice(0,4)){
    if(!Array.isArray(z)) continue;
    const zx = clamp(num(z[1],0),-60,60), zy = clamp(num(z[2],0),-10,60), zz = clamp(num(z[3],0),-60,60), ty = z[0] === 1 ? 'vortex' : 'mine';
    if(ty === 'mine' && net.tripped[e.id + ':' + Math.round(zx) + ':' + Math.round(zz)]) continue;
    zn.push({type:ty, x:zx, y:zy, z:zz, t:clamp(num(z[4],0),0,30), owner:e});
  }
  e.zn = zn;
  e.hook = Array.isArray(o.g) ? {x:clamp(num(o.g[0],0),-200,200), y:clamp(num(o.g[1],0),-60,200), z:clamp(num(o.g[2],0),-200,200)} : null;
  anim(e, dt);
  if(e.dashing && !e.dead && Math.random() < dt*45){ const h = headC(e); spawnP(h.x, h.y-h.R*0.5, h.z, 1, 2, [1,0.96,0.9], 0.16, 0.5, -1); }

  /* on the first packet from someone, skip whatever they did before we met */
  if(e.seenSh === undefined){ e.seenSh = maxId(o.sh); e.seenHt = maxId(o.ht); e.seenFx = maxId(o.fx); }
  if(Array.isArray(o.sh)) for(const s of o.sh){
    if(!Array.isArray(s) || !(num(s[0],0) > e.seenSh)) continue;
    e.seenSh = s[0];
    if(!started || !same || e.dead) continue;
    const dx = num(s[4],0), dy = num(s[5],0), dz = num(s[6],0), dl = Math.hypot(dx,dy,dz); if(dl < 0.5) continue;
    const wi = clamp(num(s[7],0)|0, 0, WEAPONS.length-1);
    spawnShots(e, [clamp(num(s[1],e.x),-200,200), clamp(num(s[2],e.y+1.5),-60,200), clamp(num(s[3],e.z),-200,200)], [dx/dl,dy/dl,dz/dl], wi, num(s[8],1)|0);
    e.recoil = 1; sfx.shot(e, wi);
  }
  if(Array.isArray(o.ht)) for(const h of o.ht){
    if(!Array.isArray(h) || !(num(h[0],0) > e.seenHt)) continue;
    e.seenHt = h[0];
    if(h[1] === player.id && same && state === 'play' && !player.dead) applyHit(player, e, clamp(num(h[2],0),0,0.5), num(h[3],0), num(h[4],1), clamp(num(h[5],1),0,4), clamp(num(h[6],0)|0,0,2), num(h[7],0), num(h[8],0), num(h[9],0));
  }
  if(Array.isArray(o.fx)) for(const x of o.fx){
    if(!Array.isArray(x) || !(num(x[0],0) > e.seenFx)) continue;
    e.seenFx = x[0];
    if(started && same && FX_TYPES[x[1]] === 1) playFx(x[1], clamp(num(x[2],0),-200,200), clamp(num(x[3],0),-60,200), clamp(num(x[4],0),-200,200));
  }
  /* who popped them: this is where everyone's score comes from */
  const kl = same && o.kl && typeof o.kl === 'object' ? o.kl : null;
  if(kl && e.klPrev && state !== 'menu') for(const key in kl){
    if((num(kl[key],0)|0) > (num(e.klPrev[key],0)|0)) announce(entById(key), e, key === 'none');
  }
  e.kl = kl; e.klPrev = kl ? Object.assign({}, kl) : {};
}
function netTick(dt){
  for(const e of Array.from(net.rem.values())){ if(!net.on) return; netApplyEnt(e, dt); }
  for(const e of ents){
    let k = 0;
    for(const v of ents){ if(v === e) continue; const m = v === player ? net.kl : v.kl; if(m) k += clamp(num(m[e.id],0)|0, 0, 99); }
    e.kills = k;
  }
  if(net.role === 'host' && state === 'play'){
    let top = null; for(const e of ents) if(e.kills >= WIN && (!top || e.kills > top.kills)) top = e;
    if(top){ net.ph = 2; endMatch(top); }
  }
}
function hostStart(){
  net.mn++; net.ph = 1; themeSet(0); th.nextT = 22; net.thSeq++;
  netBegin();
}
/* a round begins for me: host and guests all run this */
function netBegin(){
  net.kl = {};
  for(const e of net.rem.values()){ e.klPrev = {}; e.kl = null; }
  const ids = ents.map(e => e.id).sort(), n = ids.length, idx = Math.max(0, ids.indexOf(player.id));
  placeAt(player, Math.floor(idx*8/n) % 8);
  running = true; beginRound(4.2);
  if(!inputOn) setMenu('jump');
}
function netMsg(t){ $('netMsg').textContent = t || ''; }
function genCode(){ const A = 'ACDEFGHJKLMNPQRSTUVWXYZ'; let c = ''; for(let i=0;i<4;i++) c += A[Math.floor(Math.random()*A.length)]; return c; }

/* Two ways to reach the others, both carrying the same state objects:
   inside the Claude page, the live room of people who have it open; as a website or file, PeerJS links through the host. */
const roomP = (window.claude && typeof window.claude.use === 'function') ? Promise.resolve(window.claude.use('room')).catch(() => null) : null;
async function roomTransport(room, role, code, cb){
  let chan = room;
  try { chan = await room.join('duel-' + code.toLowerCase()); } catch(e){ chan = room; }
  let closed = false, up = false;
  const fits = p => !p.sameTab && p.presence && p.presence.v === 3 && p.presence.code === code;
  const un = chan.onPeers(ch => {
    if(closed) return;
    const list = ch.peers.filter(fits).map(p => p.presence);
    if(role === 'guest'){
      const hasHost = list.some(o => o.role === 'host');
      if(hasHost && !up){ up = true; cb.up(); }
      if(!hasHost && up){ cb.down(); return; }
      if(!up) return;
    }
    cb.frame(list);
  }, () => { if(!closed) cb.fail('room'); });
  chan.presence({v:3, code, role, id:player.id}).catch(() => {});
  if(role === 'host'){ up = true; setTimeout(() => { if(!closed) cb.up(); }, 0); }
  return { rate:0.05,
    send(o){ o.code = code; chan.presence(o).catch(() => {}); },
    close(){ closed = true; try { un(); } catch(e){}
      if(chan !== room) chan.leave().catch(() => {}); else room.presence({v:null, role:null, code:null}).catch(() => {}); } };
}
function loadPeerJS(){
  return new Promise((res, rej) => {
    if(window.Peer) return res();
    const add = (src, bad) => { const s = document.createElement('script'); s.src = src; s.onload = () => res(); s.onerror = bad; document.head.appendChild(s); };
    add('https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', () => add('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', () => rej(new Error('network'))));
  });
}
async function peerTransport(role, code, cb){
  await loadPeerJS();
  return new Promise((resolve, reject) => {
    const hostId = 'headpop-duel-' + code.toLowerCase();
    const peer = role === 'host' ? new Peer(hostId) : new Peer();
    let opened = false, conn = null;
    const conns = new Map();   /* host only: each guest's link and their latest state */
    const pushFrame = () => cb.frame(Array.from(conns.values()).filter(Boolean));
    const api = { rate:0.05,
      send(o){
        if(role === 'host'){
          for(const [c] of conns){ if(!c.open) continue; const all = [o]; for(const [c2, st] of conns) if(c2 !== c && st) all.push(st); c.send({all}); }
        } else if(conn && conn.open) conn.send({me:o});
      },
      close(){ try { peer.destroy(); } catch(e){} } };
    peer.on('open', () => {
      opened = true;
      if(role === 'guest'){
        conn = peer.connect(hostId, {serialization:'json'});
        conn.on('open', () => cb.up());
        conn.on('data', d => { if(d && Array.isArray(d.all)) cb.frame(d.all); });
        conn.on('close', () => cb.down()); conn.on('error', () => cb.down());
      } else cb.up();
      resolve(api);
    });
    peer.on('connection', c => {
      if(role !== 'host' || conns.size >= 5){ try { c.close(); } catch(e){} return; }
      conns.set(c, null);
      c.on('data', d => { if(d && d.me && conns.has(c)){ conns.set(c, d.me); pushFrame(); } });
      const gone = () => { if(conns.delete(c)) pushFrame(); };
      c.on('close', gone); c.on('error', gone);
    });
    peer.on('error', e => { const t = (e && e.type) || 'network'; if(!opened) reject(new Error(t)); else if(t === 'peer-unavailable' || t === 'unavailable-id' || t === 'browser-incompatible') cb.fail(t); });
    setTimeout(() => { if(!opened) reject(new Error('network')); }, 15000);
  });
}
function netWhy(t){
  if(t === 'peer-unavailable') return 'No duel found with that code. Check it with your friend.';
  if(t === 'unavailable-id') return 'That code is already in use. Press Host a duel again.';
  if(t === 'noroom' || t === 'room') return 'This Claude page could not connect you. Use the public website link instead.';
  if(t === 'browser-incompatible') return 'This browser cannot make the direct connection. Try a current Chrome, Edge or Firefox.';
  return 'Could not reach the matchmaking service. Check your internet connection and try again.';
}
function lookOf(id){ let n = 0; for(let i=0;i<id.length;i++) n = (n*31 + id.charCodeAt(i)) % 9973; return n % LOOKS.length; }
async function netStart(role){
  if(net.on) return;
  const code = role === 'host' ? genCode() : $('code').value.trim().toUpperCase();
  if(role === 'guest' && !/^[A-Z0-9]{4}$/.test(code)){ netMsg('Type the 4-letter code your friend sees.'); return; }
  initAudio(); netMsg('');
  net.rem.clear();
  Object.assign(net, {on:true, role, up:false, tr:null, code, mn:0, ph:0, kl:{}, shLog:[], htLog:[], fxLog:[], thSeq:0, seenTh:-1, seenWarn:0, sendT:0, tripped:{}});
  zones = []; zonesAll = [];
  const sess = ++net.sess, mine = () => net.on && net.sess === sess;
  state = 'menu'; started = false; running = false; inputOn = false; shots = []; ents = [player]; winner = null;
  player.kills = 0; player.look = lookOf(myId); player.name = myName(); themeSet(0); placeAt(player, 0);
  setMenu(role === 'host' ? 'lobby' : 'wait');
  const cb = {
    up(){ if(!mine() || net.up) return; net.up = true; sfx.chime(); setMenu('lobby'); },
    frame(list){ if(mine()) netFrame(list); },
    down(){ if(mine()) netLeave('The host left, so the duel ended.'); },
    fail(t){ if(mine()) netLeave(netWhy(t)); }
  };
  try {
    let tr;
    if(roomP){
      const room = await Promise.race([roomP, new Promise(r => setTimeout(() => r(null), 12000))]);
      if(!room) throw new Error('noroom');
      tr = await roomTransport(room, role, code, cb);
    } else tr = await peerTransport(role, code, cb);
    if(!mine()){ tr.close(); return; }
    net.tr = tr;
  } catch(e){ if(mine()) netLeave(netWhy(e && e.message)); }
}
function netLeave(msg){
  const tr = net.tr; net.on = false; net.up = false; net.tr = null; net.sess++; net.rem.clear();
  if(tr) try { tr.close(); } catch(e){}
  shots = []; started = false; running = false; state = 'menu'; ents = [player]; winner = null; player.kills = 0; player.look = 0;
  quiet(); themeSet(0); placeAt(player, 0);
  setMenu('main'); netMsg(msg || '');
}

