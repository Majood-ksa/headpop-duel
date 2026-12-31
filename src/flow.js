/* ================= flow, input, menu ================= */
let locked = false, noLock = false, everLocked = false, last = 0, rosterDirty = false, menuMode = 'main';
function loop(now){
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now-last)/1000 || 0); last = now;
  if(running) update(dt);
  else { time += dt; themeUpdate(dt); if(net.on && net.up){ netTick(dt); netPublish(dt); } }
  if(rosterDirty && menuMode){ rosterDirty = false; if(menuMode === 'lobby') setMenu('lobby'); else drawRoster(); }
  if(gl) render();
}
function show(id, on){ $(id).hidden = !on; }
function myName(){ return ($('nm').value || '').replace(/[\u0000-\u001f\u007f-\u009f]/g, '').trim().slice(0,12) || 'Eye' + myId.slice(1,3).toUpperCase(); }

/* weapon and ability pickers, built from the data tables */
function buildChips(){
  WEAPONS.forEach((w, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'seg'; b.textContent = w.name; b.dataset.w = i;
    b.addEventListener('click', () => { setKit(i, player.abil); save(); }); $('wChips').appendChild(b);
  });
  ABIL.forEach((a, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'seg'; b.textContent = a.name; b.dataset.a = i;
    b.addEventListener('click', () => { setKit(player.weapon, i); save(); }); $('aChips').appendChild(b);
  });
}
function setKit(w, a){
  player.weapon = clamp(w|0, 0, WEAPONS.length-1); player.abil = clamp(a|0, 0, ABIL.length-1);
  document.querySelectorAll('.seg[data-w]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.w === player.weapon)));
  document.querySelectorAll('.seg[data-a]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.a === player.abil)));
  $('wDesc').textContent = WEAPONS[player.weapon].desc;
  $('aDesc').textContent = ABIL[player.abil].desc + ' Press Q. Recharges in ' + ABIL[player.abil].cd + ' seconds.';
  rosterDirty = true;
}
function drawRoster(){
  const el = $('roster'); el.textContent = '';
  for(const e of ents.slice().sort((a,b) => b.kills-a.kills)){
    const li = document.createElement('li'), dot = document.createElement('i'), nm = document.createElement('span'), kit = document.createElement('span'), k = document.createElement('b');
    dot.style.background = LOOKS[e.look].css;
    nm.className = 'rn'; nm.textContent = (e === player ? e.name + ' (you)' : e.name) + ((e.isHost || (e === player && net.on && net.role === 'host')) ? ' · host' : '');
    kit.className = 'rk'; kit.textContent = WEAPONS[e.weapon].name + ' + ' + ABIL[e.abil].name;
    k.textContent = state === 'over' ? e.kills + (e.kills === 1 ? ' pop' : ' pops') : '';
    li.appendChild(dot); li.appendChild(nm); li.appendChild(kit); li.appendChild(k); el.appendChild(li);
  }
}
function setMenu(mode){
  const m = $('menu'); menuMode = mode;
  if(!mode){ m.classList.add('off'); $('hud').classList.add('on'); return; }
  m.classList.remove('off');
  const N = net.on, lobby = mode === 'lobby', over = mode === 'over', pick = mode === 'main' || lobby || over;
  const T = (title, tag, go) => { $('mTitle').textContent = title; $('mTag').textContent = tag; if(go) $('go').textContent = go; show('go', !!go); };
  show('codeBig', false); show('inviteRow', false);
  show('mRules', mode === 'main');
  show('roster', lobby || over);
  show('nameRow', mode === 'main' || lobby);
  show('wRow', pick); show('aRow', pick);
  show('botRow', !N && (mode === 'main' || over)); show('diffRow', !N && (mode === 'main' || over));
  show('sensRow', mode === 'main' || mode === 'pause');
  show('friendRow', !N && (mode === 'main' || over));
  show('leave', N);
  show('keys', mode === 'main' || mode === 'pause' || mode === 'jump');
  const wn = winner === player ? 'YOU WIN' : (winner ? winner.name.toUpperCase() : 'NOBODY') + ' WINS';
  if(mode === 'main') T('HEADPOP', 'Eyeballs with legs pump air into each other until someone pops. Everyone against everyone.', 'Play against bots');
  else if(mode === 'pause') T('PAUSED', N ? 'The fight is still going. The others can see you standing there.' : 'The bots are holding their breath until you come back.', 'Back to the fight');
  else if(over) T(wn, 'First to ' + WIN + ' pops. Change your weapon or ability if you like, then go again.', 'Play again');
  else if(mode === 'wait') T('JOINING', 'Looking for duel ' + net.code + '. The host must have pressed Host a duel and kept the game open.', null);
  else if(lobby){
    const host = net.role === 'host', done = state === 'over';
    T(done ? wn : 'LOBBY',
      host ? (ents.length < 2 ? 'Send the code or the link to your friends. Up to 6 players can join.' : 'Everyone picks a weapon and an ability. Start when you are all ready.')
           : 'Pick your weapon and ability. The host starts the round.',
      host ? (done ? 'Start the next round' : 'Start the round') : null);
    $('codeBig').textContent = net.code; show('codeBig', true);
    /* on a real website the code can travel inside the link */
    if(!roomP && /^https?:$/.test(location.protocol)){ $('invite').value = location.origin + location.pathname + '#' + net.code; $('copyBtn').textContent = 'Copy link'; show('inviteRow', true); }
  }
  else if(mode === 'jump') T('ROUND ON', 'The round is starting. Jump in before the countdown ends.', 'Jump in');
  drawRoster();
}
function tryLock(){
  try { const p = canvas.requestPointerLock(); if(p && p.catch) p.catch(() => { if(!everLocked) noLock = true; }); }
  catch(e){ noLock = true; }
}
function onGo(){
  initAudio(); player.name = myName();
  if(net.on){
    if(state === 'menu' || state === 'over'){
      if(net.role !== 'host') return;
      if(ents.length < 2){ $('mTag').textContent = 'Nobody else is here yet. Wait until at least one friend has joined.'; return; }
      hostStart();
    }
  } else if(state === 'menu' || state === 'over') startMatch();
  running = true; inputOn = true; setMenu(null); tryLock(); canvas.focus();
}
function quiet(){
  inputOn = false; mouse.l = mouse.r = false; for(const k in K) K[k] = false;
  if(dashGain) dashGain.gain.setTargetAtTime(0, AC.currentTime, 0.03);
  if(document.pointerLockElement === canvas) document.exitPointerLock();
}
function pause(){
  if(!inputOn) return;
  if(!net.on) running = false;               /* an online fight cannot stop for one player */
  quiet(); setMenu('pause');
}
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === canvas;
  if(locked){ everLocked = true; noLock = false; }
  else if(inputOn && !noLock) pause();
});
document.addEventListener('pointerlockerror', () => { if(everLocked) pause(); else noLock = true; });
document.addEventListener('mousemove', e => {
  if(!inputOn || !(locked || noLock)) return;
  const s = sensV*0.0005;
  player.yaw -= (e.movementX||0)*s; player.pitch = clamp(player.pitch - (e.movementY||0)*s, -1.5, 1.5);
});
canvas.addEventListener('mousedown', e => { if(!inputOn) return; if(e.button === 0) mouse.l = true; if(e.button === 2) mouse.r = true; if(!locked && !noLock) tryLock(); e.preventDefault(); });
window.addEventListener('mouseup', e => { if(e.button === 0) mouse.l = false; if(e.button === 2) mouse.r = false; });
window.addEventListener('contextmenu', e => { if(inputOn) e.preventDefault(); });
window.addEventListener('keydown', e => {
  if(e.target && e.target.tagName === 'INPUT'){ if(e.code === 'Enter' && e.target.id === 'code') netStart('guest'); return; }
  if(e.code === 'KeyM'){ muted = !muted; if(master) master.gain.value = muted ? 0 : 0.5; save(); }
  if(inputOn){
    K[e.code] = true;
    if(e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Tab') e.preventDefault();
    if(e.code === 'KeyP' || (e.code === 'Escape' && noLock)) pause();
  }
});
window.addEventListener('keyup', e => { K[e.code] = false; });
window.addEventListener('blur', () => { for(const k in K) K[k] = false; mouse.l = mouse.r = false; });
document.addEventListener('visibilitychange', () => { if(document.hidden) pause(); });
window.addEventListener('beforeunload', () => { if(net.tr) try { net.tr.close(); } catch(e){} });

$('go').addEventListener('click', onGo);
$('hostBtn').addEventListener('click', () => { player.name = myName(); netStart('host'); });
$('joinBtn').addEventListener('click', () => { player.name = myName(); netStart('guest'); });
$('leave').addEventListener('click', () => netLeave(''));
$('copyBtn').addEventListener('click', () => {
  const box = $('invite'), done = () => { $('copyBtn').textContent = 'Copied'; };
  try { navigator.clipboard.writeText(box.value).then(done, () => box.select()); } catch(e){ box.select(); }
});
$('nm').addEventListener('input', () => { player.name = myName(); rosterDirty = true; save(); });
function setDiff(name){
  if(!DIFFS[name]) name = 'normal';
  diffName = name; diff = DIFFS[name];
  document.querySelectorAll('.seg[data-diff]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.diff === name)));
}
function setBots(n){
  botCount = clamp(n|0, 1, 3);
  document.querySelectorAll('.seg[data-bots]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.bots === botCount)));
}
document.querySelectorAll('.seg[data-diff]').forEach(b => b.addEventListener('click', () => { setDiff(b.dataset.diff); save(); }));
document.querySelectorAll('.seg[data-bots]').forEach(b => b.addEventListener('click', () => { setBots(+b.dataset.bots); save(); }));
$('sens').addEventListener('input', e => { sensV = +e.target.value || 5; save(); });
function saved(){ return {diff:diffName, sens:sensV, muted, w:player.weapon, a:player.abil, bots:botCount, name:$('nm').value.slice(0,12)}; }
function save(){ try { localStorage.setItem('headpop', JSON.stringify(saved())); } catch(e){} }
function boot(d){
  let s = {}; try { s = JSON.parse(localStorage.getItem('headpop') || '{}') || {}; } catch(e){}
  s = Object.assign(s, d || {});
  buildChips();
  setDiff(s.diff || 'normal'); setBots(s.bots || 2);
  sensV = clamp(+s.sens || 5, 1, 10); $('sens').value = sensV; muted = !!s.muted;
  if(typeof s.name === 'string') $('nm').value = s.name.slice(0,12);
  player.name = myName();
  setKit(num(s.w,0), num(s.a,0));
  placeAt(player, 0); setMenu('main');
  const inv = /^#([A-Za-z]{4})$/.exec(location.hash || '');
  if(inv){ $('code').value = inv[1].toUpperCase(); netMsg('You were invited to duel ' + inv[1].toUpperCase() + '. Pick your kit, then press Join.'); }
  requestAnimationFrame(loop);
}
const hot = window.claude && window.claude.hot;
if(hot && hot.snapshot) hot.snapshot(saved);
if(hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
