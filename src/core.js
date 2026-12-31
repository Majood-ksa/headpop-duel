/* ---------- matrices ---------- */
function mul4(a,b){ const o = new Float32Array(16); for(let c=0;c<4;c++) for(let r=0;r<4;r++) o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3]; return o; }
function persp(fov, asp, n, f){ const t = 1/Math.tan(fov/2), o = new Float32Array(16); o[0]=t/asp; o[5]=t; o[10]=(f+n)/(n-f); o[11]=-1; o[14]=2*f*n/(n-f); return o; }
function ortho(l,r,b,t,n,f){ const o = new Float32Array(16); o[0]=2/(r-l); o[5]=2/(t-b); o[10]=-2/(f-n); o[12]=-(r+l)/(r-l); o[13]=-(t+b)/(t-b); o[14]=-(f+n)/(f-n); o[15]=1; return o; }
const cam = {x:0,y:0,z:0, f:[0,0,1], r:[-1,0,0], u:[0,1,0], vp:null, tan:1, asp:1};
function setCamera(ex,ey,ez, yaw,pitch,roll, fovDeg){
  const cp = Math.cos(pitch), sp = Math.sin(pitch), sy = Math.sin(yaw), cy = Math.cos(yaw);
  const fx = sy*cp, fy = sp, fz = cy*cp;
  let rx = -cy, ry = 0, rz = sy;
  let ux = ry*fz-rz*fy, uy = rz*fx-rx*fz, uz = rx*fy-ry*fx;
  if(roll){ const cr = Math.cos(roll), sr = Math.sin(roll);
    const r2x = rx*cr+ux*sr, r2y = ry*cr+uy*sr, r2z = rz*cr+uz*sr;
    ux = ux*cr-rx*sr; uy = uy*cr-ry*sr; uz = uz*cr-rz*sr; rx = r2x; ry = r2y; rz = r2z; }
  const v = new Float32Array([rx,ux,-fx,0, ry,uy,-fy,0, rz,uz,-fz,0, -(rx*ex+ry*ey+rz*ez), -(ux*ex+uy*ey+uz*ez), fx*ex+fy*ey+fz*ez, 1]);
  const fov = fovDeg*Math.PI/180;
  cam.asp = canvas.width/canvas.height; cam.tan = Math.tan(fov/2);
  cam.vp = mul4(persp(fov, cam.asp, 0.08, 600), v);
  cam.x = ex; cam.y = ey; cam.z = ez; cam.f = [fx,fy,fz]; cam.r = [rx,ry,rz]; cam.u = [ux,uy,uz];
}
/* the sun's view of the island, for shadows; its direction matches the light in the shader */
const LIGHT_VP = (() => {
  const ll = Math.hypot(0.4,0.8,0.3), lx = 0.4/ll, ly = 0.8/ll, lz = 0.3/ll;
  const fx = -lx, fy = -ly, fz = -lz;
  let rx = -fz, ry = 0, rz = fx; const rl = Math.hypot(rx,rz); rx /= rl; rz /= rl;
  const ux = ry*fz-rz*fy, uy = rz*fx-rx*fz, uz = rx*fy-ry*fx;
  const ex = lx*70, ey = ly*70, ez = lz*70;
  const v = new Float32Array([rx,ux,-fx,0, ry,uy,-fy,0, rz,uz,-fz,0, -(rx*ex+ry*ey+rz*ez), -(ux*ex+uy*ey+uz*ez), fx*ex+fy*ey+fz*ez, 1]);
  return mul4(ortho(-38,38,-38,38, 10,135), v);
})();

/* ================= game data ================= */
const C = { pink:[0.98,0.66,0.74], mint:[0.56,0.92,0.78], lilac:[0.74,0.66,0.96], lemon:[1.0,0.90,0.48], sky:[0.60,0.80,1.0], coral:[1.0,0.55,0.50], brass:[0.95,0.72,0.25], skin:[1.0,0.76,0.60] };
const PASTEL = [C.pink, C.mint, C.lilac, C.lemon, C.sky, C.coral];
const WH = [0.97,0.95,0.92], DK = [0.16,0.10,0.22], RED = [0.90,0.22,0.30];
/* eight outfits so everyone in a free-for-all looks different */
const LOOKS = [
  {iris:[0.30,0.55,0.95], coat:[0.45,0.85,0.80], css:'#73d9cc'},
  {iris:[0.35,0.75,0.35], coat:[0.95,0.75,0.25], css:'#f2bf40'},
  {iris:[0.90,0.40,0.62], coat:[0.98,0.58,0.72], css:'#fa94b8'},
  {iris:[0.95,0.60,0.20], coat:[0.72,0.62,0.96], css:'#b89ef5'},
  {iris:[0.85,0.25,0.25], coat:[0.42,0.48,0.62], css:'#6b7a9e'},
  {iris:[0.62,0.40,0.92], coat:[0.70,0.90,0.40], css:'#b3e666'},
  {iris:[0.25,0.75,0.75], coat:[1.0,0.60,0.35], css:'#ff9959'},
  {iris:[0.55,0.45,0.30], coat:[0.93,0.93,0.90], css:'#ededE6'}
];
/* weapons: head/body = how much air one hit pumps in (1.0 pops a head) */
const WEAPONS = [
  {id:'horn',    name:'Toot Horn',     desc:'Reliable brass. Medium at everything.',            cd:0.30, speed:44,  r:0.22, head:0.16,  body:0.11, kb:1.0,  n:1, spread:0,     life:3.2, splash:0},
  {id:'kazoo',   name:'Twin Kazoo',    desc:'Sprays tiny toots very fast. A bit wild.',         cd:0.10, speed:52,  r:0.13, head:0.055, body:0.04, kb:0.35, n:1, spread:0.035, life:2.0, splash:0},
  {id:'tuba',    name:'Tuba',          desc:'One huge slow blast that splashes everyone near.', cd:0.95, speed:23,  r:0.60, head:0.30,  body:0.26, kb:2.2,  n:1, spread:0,     life:4.0, splash:3.4, splashAmt:0.13},
  {id:'bagpipe', name:'Bagpipe',       desc:'Six pellets at once. Brutal up close, useless far.', cd:0.80, speed:40, r:0.15, head:0.075, body:0.06, kb:0.5,  n:6, spread:0.085, life:0.55, splash:0},
  {id:'whistle', name:'Slide Whistle', desc:'A thin, very fast, very rude dart. Aim for the head.', cd:1.25, speed:120, r:0.10, head:0.42, body:0.25, kb:1.4, n:1, spread:0,   life:2.5, splash:0},
  {id:'mortar',   name:'Boom Bugle',    desc:'Lobs a heavy toot in an arc. It bursts where it lands.', cd:0.90, speed:27, r:0.34, head:0.24, body:0.22, kb:1.6, n:1, spread:0, life:4.0, splash:4.2, splashAmt:0.20, grav:20},
  {id:'accordion', name:'Accordion',    desc:'A steady stream of breath. Short range, never stops.',   cd:0.05, speed:30, r:0.20, head:0.026, body:0.022, kb:0.12, n:1, spread:0.07, life:0.30, splash:0},
  {id:'cymbal',   name:'Cymbal',        desc:'A spinning disc that bounces off walls three times.',    cd:0.70, speed:36, r:0.30, head:0.20, body:0.17, kb:1.2, n:1, spread:0, life:3.5, splash:0, bounce:3, shape:'disc'},
  {id:'triangle', name:'Ding Triangle', desc:'A slow chime that curves toward the nearest head.',      cd:0.85, speed:19, r:0.24, head:0.20, body:0.18, kb:0.9, n:1, spread:0, life:4.5, splash:0, home:2.6, shape:'tri'},
  {id:'vuvu',     name:'Vuvuzela',      desc:'Three sharp toots in a row.',                            cd:0.62, speed:62, r:0.15, head:0.11, body:0.085, kb:0.6, n:1, spread:0.012, life:2.4, splash:0, burst:3}
];
const ABIL = [
  {id:'blink',  name:'Blink',      cd:6,  desc:'Teleport a short way in the direction you look.'},
  {id:'bubble', name:'Bubble',     cd:11, desc:'For 2.5 seconds nothing can pump air into you.'},
  {id:'slam',   name:'Slam',       cd:9,  desc:'Leap up, crash down, and blow everyone nearby away. Press again in the air to dive.'},
  {id:'burp',   name:'Big Burp',   cd:10, desc:'Spit all the air in your head at whoever is in front of you.'},
  {id:'hook',   name:'Nerve Hook', cd:7,  desc:'Fire your optic nerve at a wall and reel yourself in.'},
  {id:'shrink', name:'Shrink',     cd:12, desc:'Tiny head, faster legs, hard to hit for 5 seconds.'},
  {id:'vortex', name:'Whirlpool',  cd:13, desc:'Throw a whirlpool where you look. It drags everyone else toward it for 3 seconds.'},
  {id:'freeze', name:'Freeze Honk', cd:12, desc:'Freeze everyone in front of you solid for a moment.'},
  {id:'mine',   name:'Whoopee Mine', cd:8, desc:'Drop a cushion at your feet. Whoever steps on it gets a faceful of air and flies up.'},
  {id:'swap',   name:'Swap',       cd:10, desc:'Trade places with the player you are looking at.'},
  {id:'rewind', name:'Rewind',     cd:12, desc:'Jump back to where you stood 3 seconds ago, with the smaller head you had then.'},
  {id:'pin',    name:'Pin',        cd:9,  desc:'Prick your own head and lose almost half the air in it at once.'}
];
const DIFFS = {
  sleepy:{cdMul:2.6, err:0.13,  turn:2.2, react:0.65, lead:0.35, dashAt:0.78, speed:6.0},
  normal:{cdMul:1.8, err:0.085, turn:3.4, react:0.4,  lead:0.7,  dashAt:0.6,  speed:7.2},
  rude:  {cdMul:1.25, err:0.04, turn:5.5, react:0.2,  lead:1.0,  dashAt:0.4,  speed:8.5}
};
/* worlds: each has its own look, its own block layout and one rule */
const THEMES = [
  {id:'candy',  name:'CANDY ISLAND', rule:'Home sweet home.', grav:1, fric:1, half:22, fog:[1.0,0.80,0.74], fogD:0.011, lit:[1.05,1.05,1.05], shade:[0.60,0.50,0.74], floor:[0.98,0.66,0.74], side:[0.78,0.50,0.66],
    pal:[[0.74,0.66,0.96],[0.56,0.92,0.78],[1.0,0.90,0.48],[0.60,0.80,1.0],[1.0,0.55,0.50],[0.98,0.66,0.74]]},
  {id:'desert', name:'DUNE SEA', rule:'A sandstorm hides anything far away.', grav:1, fric:1, half:22, fog:[0.96,0.80,0.56], fogD:0.030, lit:[1.12,1.04,0.90], shade:[0.72,0.52,0.42], floor:[0.94,0.80,0.55], side:[0.76,0.58,0.38],
    pal:[[0.86,0.66,0.42],[0.93,0.76,0.50],[0.78,0.52,0.34],[0.90,0.70,0.46],[0.70,0.46,0.32],[0.95,0.84,0.60]]},
  {id:'space',  name:'DEEP SPACE', rule:'Gravity is very weak here.', grav:0.3, fric:1, half:22, fog:[0.05,0.04,0.12], fogD:0.004, lit:[0.95,1.0,1.12], shade:[0.26,0.24,0.42], floor:[0.12,0.13,0.24], side:[0.10,0.10,0.20],
    pal:[[0.32,0.34,0.56],[0.20,0.60,0.70],[0.58,0.36,0.78],[0.25,0.42,0.72],[0.72,0.30,0.56],[0.36,0.40,0.52]]},
  {id:'ice',    name:'FROZEN LAKE', rule:'The floor is slippery.', grav:1, fric:0.12, half:22, fog:[0.78,0.90,0.98], fogD:0.012, lit:[1.0,1.05,1.10], shade:[0.55,0.66,0.86], floor:[0.76,0.89,0.97], side:[0.55,0.72,0.88],
    pal:[[0.70,0.86,0.98],[0.85,0.95,1.0],[0.55,0.75,0.95],[0.78,0.92,0.98],[0.60,0.82,0.92],[0.90,0.97,1.0]]},
  {id:'lava',   name:'LAVA CRATER', rule:'The island shrinks. Mind the edge.', grav:1, fric:1, half:15, fog:[0.42,0.14,0.12], fogD:0.014, lit:[1.12,0.88,0.72], shade:[0.46,0.24,0.26], floor:[0.18,0.13,0.15], side:[0.14,0.09,0.10],
    pal:[[0.30,0.22,0.24],[0.42,0.26,0.24],[0.24,0.18,0.20],[0.50,0.28,0.22],[0.36,0.22,0.22],[0.28,0.20,0.20]]}
];
/* the home world is a wooden deck on stilts in a tropical bay */
Object.assign(THEMES[0], {id:'island', name:'PARADISE BAY', rule:'Home sweet home. Do not fall in the sea.', fog:[0.80,0.92,0.98], fogD:0.006, lit:[1.08,1.04,0.98], shade:[0.52,0.60,0.86],
  floor:[0.80,0.60,0.38], side:[0.50,0.34,0.22], pal:[[0.25,0.75,0.72],[1.0,0.52,0.44],[1.0,0.82,0.36],[0.96,0.94,0.88],[0.72,0.50,0.30],[0.45,0.70,0.95]]});
THEMES[1].fogD = 0.02;
/* where the sea (or sand, ice, lava) lies in each world, and how deep you sink before you are out */
const SEA = [-2.3,-2.3,-70,-2.3,-2.3], KILLY = [-3.8,-3.8,-30,-3.8,-3.8];
/* block layouts, one per world: [centre x, centre z, size x, size z, height, bottom y, colour slot]. Blocks slide between layouts. */
const LAYOUTS = [
  [[0,0,3,3,6,0,0],[-11,-9,5,5,1,0,1],[11,9,5,5,1,0,1],[-12.5,-10.5,2,2,1.1,1,2],[12.5,10.5,2,2,1.1,1,2],[8,-6,7,1,2.6,0,3],[-8,6,7,1,2.6,0,3],
   [-6,-13,1,6,2.6,0,4],[6,13,1,6,2.6,0,4],[-15,3,1.6,1.6,1.6,0,2],[15,-3,1.6,1.6,1.6,0,2],[16,-15,1.2,1.2,4.2,0,0],[-16,15,1.2,1.2,4.2,0,0]],
  [[0,0,4,4,3,0,2],[0,0,8,8,2,0,1],[0,0,12,12,1,0,0],[-13,-8,6,1.2,1.4,0,3],[13,8,6,1.2,1.4,0,3],[8,-14,1.2,6,1.4,0,3],[-8,14,1.2,6,1.4,0,3],
   [-16,-16,1.4,1.4,5,0,4],[16,16,1.4,1.4,5,0,4],[15,-12,3,3,1.2,0,5],[-15,12,3,3,1.2,0,5],[-17,0,2,2,2.2,0,2],[17,0,2,2,2.2,0,2]],
  [[0,0,3,3,2,0,0],[-10,-8,6,6,0.6,2.2,1],[10,8,6,6,0.6,2.2,1],[-10,8,4,4,0.6,4.2,2],[10,-8,4,4,0.6,4.2,2],[0,-13,8,3,0.6,3.2,3],[0,13,8,3,0.6,3.2,3],
   [0,0,6,6,0.6,5.6,4],[-17,0,2,2,1.2,0,5],[17,0,2,2,1.2,0,5],[-15,-15,2.5,2.5,0.6,1.4,1],[15,15,2.5,2.5,0.6,1.4,1],[15,-15,1.2,1.2,3.5,0,0]],
  [[0,0,2,2,1,0,1],[-9,-9,8,1.2,1.2,0,0],[9,9,8,1.2,1.2,0,0],[-9,9,1.2,8,1.2,0,3],[9,-9,1.2,8,1.2,0,3],[-15,-15,2,2,4.5,0,2],[15,15,2,2,4.5,0,2],
   [-15,15,2,2,4.5,0,2],[15,-15,2,2,4.5,0,2],[0,-16,5,2,2,0,4],[0,16,5,2,2,0,4],[-16,0,2,5,2,0,5],[16,0,2,5,2,0,5]],
  [[0,0,2.5,2.5,2.6,0,3],[0,0,7,7,1.2,0,1],[9,0,1.6,1.6,3,0,0],[-9,0,1.6,1.6,3,0,0],[0,9,1.6,1.6,3,0,0],[0,-9,1.6,1.6,3,0,0],[10,10,3,3,1,0,2],
   [-10,-10,3,3,1,0,2],[10,-10,3,3,1,0,2],[-10,10,3,3,1,0,2],[-5,-12.5,5,1,1.8,0,4],[5,12.5,5,1,1.8,0,4],[0,0,0.6,0.6,0.8,-1.0,5]]
];
const NBOX = 14, WIN = 7, BOT_NAMES = ['Gary','Mona','Blinky'];

/* ================= state ================= */
const net = {on:false, role:null, tr:null, up:false, code:'', sess:0, sendT:0, hb:0, mn:0, ph:0, kl:{},
  shLog:[], htLog:[], fxLog:[], shId:0, htId:0, fxId:0, thSeq:0, seenTh:-1, seenWarn:0, rem:new Map(), slot:0, tripped:{}};
let state = 'menu', started = false, running = false, inputOn = false;
let time = 0, gtime = 0, cd = 0, winner = null, floorHalf = 22, qHeld = false;
let diffName = 'normal', diff = DIFFS.normal, sensV = 5, muted = false, botCount = 2;
let shots = [], parts = [], feedLines = [], zones = [], zonesAll = [];
let shake = 0, hurt = 0, hitMark = 0, fovPunch = 0, flash = 0, msgT = 0, bannerT = 0;
const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const boxes = []; for(let i=0;i<NBOX;i++) boxes.push({ci:0});
const th = {a:0, b:0, t:1, w:1, nextT:26, warned:false};

function clamp(v,a,b){ return v < a ? a : v > b ? b : v; }
function wrap(a){ return Math.atan2(Math.sin(a), Math.cos(a)); }
function r2(v){ return Math.round(v*100)/100; }
function r3(v){ return Math.round(v*1000)/1000; }
function num(v, d){ return typeof v === 'number' && isFinite(v) ? v : d; }
function lerp(a,b,t){ return a+(b-a)*t; }
function mulberry(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function makeEnt(kind, id, name, look){
  return {kind, id, name, look, x:0,y:0,z:0, vx:0,vy:0,vz:0, yaw:0,pitch:0, hw:0.35, h:1.6, onGround:false, hitWall:false,
    infl:0, kills:0, dead:false, respawnT:0, spawnT:0, cool:0, lastHit:-99, lastBy:null, lastByT:-99, dashing:false,
    walk:0, moveAmt:0, squash:0, recoil:0, airS:0, weapon:0, abil:0, abilCd:0, shieldT:0, shrinkT:0, slam:0, hook:null,
    freezeT:0, hist:[], histT:0, burstN:0, burstT:0, shotN:0,
    strafe:1, strafeT:0, seeT:0, errT:0, ex:0, ey:0, dashT:0, dashDir:[0,1,0], target:null, retT:0, diff:null};
}
const myId = 'p' + (Math.random().toString(36).slice(2,7) + '00000').slice(0,5);
const player = makeEnt('me', myId, 'You', 0);
let ents = [player];
function entById(id){ for(const e of ents) if(e.id === id) return e; return null; }
function headR(e){ return (0.36 + 0.85*Math.min(e.infl, 1.15))*(e.shrinkT > 0 ? 0.5 : 1); }
function headC(e){ const R = headR(e); return {x:e.x, y:e.y+1.15+R*0.9, z:e.z, R}; }
function aimDir(e){ const cp = Math.cos(e.pitch); return [Math.sin(e.yaw)*cp, Math.sin(e.pitch), Math.cos(e.yaw)*cp]; }

/* ================= the map: blocks that slide between layouts ================= */
const HIDDEN = [0,0,0.6,0.6,0.8,-1.0,0];
function setBox(b, cx,cz,sx,sz,h,y0){ b.cx=cx; b.cz=cz; b.sx=sx; b.sz=sz; b.sy=h; b.y0=y0; b.y1=y0+h; b.cy=y0+h/2; b.x0=cx-sx/2; b.x1=cx+sx/2; b.z0=cz-sz/2; b.z1=cz+sz/2; }
function setBoxes(){
  const A = th.a, B = th.b, t = th.w;
  floorHalf = lerp(THEMES[A].half, THEMES[B].half, t);
  setBox(boxes[0], 0,0, floorHalf*2,floorHalf*2, 3,-3);
  for(let i=1;i<NBOX;i++){
    const a = LAYOUTS[A][i-1] || HIDDEN, b = LAYOUTS[B][i-1] || HIDDEN, bx = boxes[i];
    setBox(bx, lerp(a[0],b[0],t), lerp(a[1],b[1],t), lerp(a[2],b[2],t), lerp(a[3],b[3],t), lerp(a[4],b[4],t), lerp(a[5],b[5],t));
    const ca = THEMES[A].pal[a[6]], cb = THEMES[B].pal[b[6]];
    bx.col = [lerp(ca[0],cb[0],t), lerp(ca[1],cb[1],t), lerp(ca[2],cb[2],t)];
  }
}
function TH(){ return THEMES[th.t > 0.5 ? th.b : th.a]; }
function themeSet(i){ th.a = th.b = i; th.t = 1; th.w = 1; th.warned = false; setBoxes(); }
function themeStart(i){
  if(i === th.b) return;
  th.a = th.b; th.b = i; th.t = 0; th.w = 0; th.warned = false;
  banner(THEMES[i].name, THEMES[i].rule, 5.5); sfx.morph(); shake = Math.max(shake, 0.55); flash = Math.max(flash, 0.5);
}
function themeUpdate(dt){
  if(th.t >= 1) return;
  th.t = Math.min(1, th.t + dt/3.2); const t = th.t; th.w = t*t*(3-2*t);
  setBoxes();
}
/* only the host (or the solo game) decides when the world changes */
function themeSchedule(dt){
  th.nextT -= dt;
  if(th.nextT < 3.2 && !th.warned){ th.warned = true; banner('THE MAP IS CHANGING', 'Hold on to your hat.', 3.2); sfx.warn(); }
  if(th.nextT <= 0){
    let i; do { i = Math.floor(Math.random()*THEMES.length); } while(i === th.b);
    themeStart(i); th.nextT = 24 + Math.random()*8; net.thSeq++;
  }
}
themeSet(0);

function overlaps(e,b){ return e.x+e.hw > b.x0 && e.x-e.hw < b.x1 && e.y+e.h > b.y0 && e.y < b.y1 && e.z+e.hw > b.z0 && e.z-e.hw < b.z1; }
function segBlocked(ax,ay,az, bx,by,bz){
  const dx = bx-ax, dy = by-ay, dz = bz-az;
  for(const b of boxes){
    let t0 = 0, t1 = 1, a, c, t;
    if(Math.abs(dx) < 1e-8){ if(ax < b.x0 || ax > b.x1) continue; }
    else { a = (b.x0-ax)/dx; c = (b.x1-ax)/dx; if(a > c){ t = a; a = c; c = t; } if(a > t0) t0 = a; if(c < t1) t1 = c; if(t0 > t1) continue; }
    if(Math.abs(dy) < 1e-8){ if(ay < b.y0 || ay > b.y1) continue; }
    else { a = (b.y0-ay)/dy; c = (b.y1-ay)/dy; if(a > c){ t = a; a = c; c = t; } if(a > t0) t0 = a; if(c < t1) t1 = c; if(t0 > t1) continue; }
    if(Math.abs(dz) < 1e-8){ if(az < b.z0 || az > b.z1) continue; }
    else { a = (b.z0-az)/dz; c = (b.z1-az)/dz; if(a > c){ t = a; a = c; c = t; } if(a > t0) t0 = a; if(c < t1) t1 = c; if(t0 > t1) continue; }
    return true;
  }
  return false;
}
/* how far along a ray the first block is, or null */
function rayBoxes(ox,oy,oz, dx,dy,dz, maxT){
  let best = null;
  for(const b of boxes){
    let t0 = 0, t1 = maxT, a, c, t, miss = false;
    const O = [ox,oy,oz], D = [dx,dy,dz], lo = [b.x0,b.y0,b.z0], hi = [b.x1,b.y1,b.z1];
    for(let k=0;k<3;k++){
      if(Math.abs(D[k]) < 1e-8){ if(O[k] < lo[k] || O[k] > hi[k]){ miss = true; break; } }
      else { a = (lo[k]-O[k])/D[k]; c = (hi[k]-O[k])/D[k]; if(a > c){ t = a; a = c; c = t; } if(a > t0) t0 = a; if(c < t1) t1 = c; if(t0 > t1){ miss = true; break; } }
    }
    if(!miss && t0 > 0.3 && (best === null || t0 < best)) best = t0;
  }
  return best;
}
function groundY(x, z, y){
  let best = -999;
  for(const b of boxes) if(x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 <= y+0.2 && b.y1 > best) best = b.y1;
  return best;
}
function spawnPos(i){
  const a = (i*45+22.5)*Math.PI/180, r = floorHalf*0.72, x = Math.cos(a)*r, z = Math.sin(a)*r;
  return [x, Math.max(0, groundY(x,z,60))+0.05, z];
}
function placeAt(e, i){
  const p = spawnPos(i);
  Object.assign(e, {x:p[0], y:p[1], z:p[2], vx:0,vy:0,vz:0, yaw:Math.atan2(-p[0],-p[2]), pitch:0, infl:0, dead:false, cool:0.3,
    dashT:0, lastHit:-99, lastBy:null, lastByT:-99, hook:null, slam:0, shieldT:0, shrinkT:0, onGround:false, dashing:false, freezeT:0, burstN:0, hist:[]});
}
function respawn(e){
  let best = 0, bd = -1;
  for(let i=0;i<8;i++){
    const p = spawnPos(i); let md = 1e9;
    for(const o of ents){ if(o === e || o.dead) continue; md = Math.min(md, Math.hypot(o.x-p[0], o.z-p[2])); }
    if(md > bd){ bd = md; best = i; }
  }
  placeAt(e, best); e.spawnT = 1.6; fxAt('spawn', e.x, e.y+1, e.z, e);
}

/* ================= physics ================= */
function moveEntity(e, dt){
  e.hitWall = false; e.onGround = false;
  e.x += e.vx*dt;
  for(const b of boxes) if(overlaps(e,b)){ e.x = e.vx > 0 ? b.x0-e.hw-1e-3 : b.x1+e.hw+1e-3; e.vx = 0; e.hitWall = true; }
  e.z += e.vz*dt;
  for(const b of boxes) if(overlaps(e,b)){ e.z = e.vz > 0 ? b.z0-e.hw-1e-3 : b.z1+e.hw+1e-3; e.vz = 0; e.hitWall = true; }
  e.y += e.vy*dt;
  for(const b of boxes) if(overlaps(e,b)){
    if(e.vy > 0){ e.y = b.y0-e.h-1e-3; e.vy = 0; }
    else { e.y = b.y1; e.vy = 0; e.onGround = true; if(e.slam){ e.slam = 0; doSlam(e); } }
  }
  if(e.hook && e.hitWall) e.hook = null;
}
/* while the map is sliding, anything caught inside a block is pushed out the nearest way (up, if it is a small step) */
function unstick(e){
  for(const b of boxes) if(overlaps(e,b)){
    const up = b.y1-e.y;
    if(up < 1.5 || b === boxes[0]){ e.y = b.y1; if(e.vy < 0) e.vy = 0; e.onGround = true; continue; }
    const a = e.x+e.hw-b.x0, c = b.x1-(e.x-e.hw), d = e.z+e.hw-b.z0, f = b.z1-(e.z-e.hw), m = Math.min(a,c,d,f,up);
    if(m === up){ e.y = b.y1; if(e.vy < 0) e.vy = 0; }
    else if(m === a) e.x = b.x0-e.hw-0.01; else if(m === c) e.x = b.x1+e.hw+0.01;
    else if(m === d) e.z = b.z0-e.hw-0.01; else e.z = b.z1+e.hw+0.01;
  }
}
function steer(e, wx, wz, speed, dt){
  if(e.hook) return;
  const k = e.dashing ? 1.5 : e.onGround ? 12*TH().fric : (1.5 + 3*e.infl);
  const t = 1 - Math.exp(-k*dt);
  e.vx += (wx*speed - e.vx)*t; e.vz += (wz*speed - e.vz)*t;
}
function applyDash(e, dx,dy,dz, dt){
  e.dashing = true;
  e.vx += dx*40*dt; e.vy += dy*40*dt + 14*dt; e.vz += dz*40*dt;
  const sp = Math.hypot(e.vx,e.vy,e.vz); if(sp > 24){ const k = 24/sp; e.vx *= k; e.vy *= k; e.vz *= k; }
  e.infl = Math.max(0, e.infl - 0.24*dt);
  if(Math.random() < dt*45){ const h = headC(e); spawnP(h.x-dx*h.R, h.y-dy*h.R, h.z-dz*h.R, 1, 2, [1,0.96,0.9], 0.16, 0.5, -1, -dx*6,-dy*6,-dz*6); }
}
function anim(e, dt){
  e.recoil = Math.max(0, e.recoil - dt*6); e.squash = Math.max(0, e.squash - dt*3);
  const sp = Math.hypot(e.vx, e.vz);
  if(e.onGround) e.walk += sp*dt*1.6;
  e.moveAmt += ((e.onGround ? Math.min(1, sp/6) : 0.35) - e.moveAmt)*Math.min(1, dt*10);
}
/* runs for every body this computer is in charge of: you, and the bots in a solo game */
function physics(e, dt){
  e.cool -= dt; e.abilCd = Math.max(0, e.abilCd - dt); e.shieldT = Math.max(0, e.shieldT - dt);
  e.shrinkT = Math.max(0, e.shrinkT - dt); e.spawnT = Math.max(0, e.spawnT - dt); e.freezeT = Math.max(0, e.freezeT - dt);
  if(e.dead){ e.recoil = 0; e.respawnT -= dt; if(e.respawnT <= 0 && state === 'play') respawn(e); return; }
  if(e.burstN > 0){ e.burstT -= dt; if(e.burstT <= 0){ e.burstN--; e.burstT = 0.075; if(state === 'play' && e.freezeT <= 0) emitShot(e); } }
  e.histT -= dt; if(e.histT <= 0){ e.histT = 0.2; e.hist.push([e.x,e.y,e.z,e.infl]); if(e.hist.length > 16) e.hist.shift(); }
  if(e.hook){
    const h = headC(e), dx = e.hook.x-h.x, dy = e.hook.y-h.y, dz = e.hook.z-h.z, d = Math.hypot(dx,dy,dz) || 1;
    e.hook.t -= dt;
    if(d < 1.7 || e.hook.t <= 0){ e.hook = null; e.vy = Math.max(e.vy, 4); }
    else { const k = Math.min(1, dt*8); e.vx += (dx/d*27-e.vx)*k; e.vy += (dy/d*27-e.vy)*k; e.vz += (dz/d*27-e.vz)*k; }
  } else {
    e.vy -= 22*(1-0.72*Math.min(1,e.infl))*TH().grav*dt; if(e.vy < -40) e.vy = -40;
  }
  moveEntity(e, dt);
  if(th.t < 1) unstick(e);
  if(gtime - e.lastHit > 2.5) e.infl = Math.max(0, e.infl - 0.05*dt);
  anim(e, dt);
  if(e.y < KILLY[th.t > 0.5 ? th.b : th.a]){ if(state === 'play') popEnt(e, true); else { respawn(e); e.spawnT = 0; } }
}

/* ---------- you ---------- */
const K = {}; const mouse = {l:false, r:false};
function updatePlayer(dt, dtReal){
  const P = player; if(P.dead){ qHeld = !!K.KeyQ; return; }
  const look = 2.2*dtReal;
  if(K.ArrowLeft) P.yaw += look; if(K.ArrowRight) P.yaw -= look;
  if(K.ArrowUp) P.pitch += look*0.7; if(K.ArrowDown) P.pitch -= look*0.7;
  P.pitch = clamp(P.pitch, -1.5, 1.5);
  const frozen = P.freezeT > 0, f = frozen ? 0 : (K.KeyW?1:0)-(K.KeyS?1:0), s = frozen ? 0 : (K.KeyD?1:0)-(K.KeyA?1:0);
  const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
  let wx = sy*f - cy*s, wz = cy*f + sy*s; const l = Math.hypot(wx,wz); if(l > 0){ wx /= l; wz /= l; }
  P.strafeIn = s;
  const act = state === 'play' && !frozen;
  P.dashing = false;
  if(act && (K.ShiftLeft || K.ShiftRight || mouse.r) && P.infl > 0.02){ const d = aimDir(P); applyDash(P, d[0],d[1],d[2], dt); }
  steer(P, wx, wz, P.shrinkT > 0 ? 11 : 8.5, dt);
  if(K.Space && P.onGround && !frozen) P.vy = 7.6;
  if(act && mouse.l && P.cool <= 0) fire(P);
  if(act && K.KeyQ && !qHeld) useAbility(P);
  qHeld = !!K.KeyQ;
}

/* ---------- bots (solo game) ---------- */
function pickTarget(B){
  let best = null, bd = 1e9;
  for(const e of ents){ if(e === B || e.dead) continue; const d = Math.hypot(e.x-B.x, e.z-B.z)*(e === B.target ? 0.75 : 1); if(d < bd){ bd = d; best = e; } }
  return best;
}
function updateBot(B, dt){
  if(B.dead) return;
  const D = B.diff, W = WEAPONS[B.weapon], act = state === 'play';
  B.retT -= dt; if(B.retT <= 0 || !B.target || B.target.dead){ B.target = pickTarget(B); B.retT = 1.5; }
  const P = B.target;
  B.dashing = false;
  if(!P || B.freezeT > 0){ steer(B, 0, 0, 0, dt); return; }
  const bh = headC(B), ph = headC(P);
  let dx = P.x-B.x, dz = P.z-B.z; const dist = Math.hypot(dx,dz)||1; dx /= dist; dz /= dist;
  const los = !segBlocked(bh.x,bh.y,bh.z, ph.x,ph.y,ph.z);
  B.seeT = los ? B.seeT+dt : 0;
  B.strafeT -= dt;
  if(B.strafeT <= 0){ B.strafe = Math.random() < 0.5 ? -1 : 1; if(Math.random() < 0.12) B.strafe = 0; B.strafeT = 0.6+Math.random()*1.5; }
  const close = W.id === 'bagpipe' || W.id === 'accordion';
  const near = close ? 2.5 : W.id === 'whistle' ? 13 : 8, farD = close ? 5.5 : W.id === 'whistle' ? 22 : 15;
  let fwd = dist > farD ? 1 : dist < near ? -0.9 : 0.15; if(!los) fwd = 1;
  const sk = los ? 1 : 0.7;
  let wx = dx*fwd - dz*B.strafe*sk, wz = dz*fwd + dx*B.strafe*sk;
  const lim = floorHalf-5.5;
  if(B.x > lim) wx -= (B.x-lim)*1.2; if(B.x < -lim) wx += (-lim-B.x)*1.2;
  if(B.z > lim) wz -= (B.z-lim)*1.2; if(B.z < -lim) wz += (-lim-B.z)*1.2;
  const wl = Math.hypot(wx,wz); if(wl > 1){ wx /= wl; wz /= wl; }
  if(B.hitWall && B.onGround){ if(Math.random() < 0.5) B.vy = 7.6; else B.strafe = -B.strafe || 1; }
  if(B.onGround && Math.random() < 0.3*dt) B.vy = 7.6;

  const outside = Math.abs(B.x) > floorHalf-2.5 || Math.abs(B.z) > floorHalf-2.5 || B.y < -0.5;
  if(act && outside && B.infl > 0.04){
    const l = Math.hypot(B.x,B.z)||1; applyDash(B, -B.x/l*0.8, 0.6, -B.z/l*0.8, dt);
  } else if(act && B.dashT > 0){
    B.dashT -= dt; applyDash(B, B.dashDir[0],B.dashDir[1],B.dashDir[2], dt); if(B.infl <= 0.03) B.dashT = 0;
  } else if(act && B.infl > D.dashAt && Math.random() < 1.3*dt){
    const sd = B.strafe || 1; let ddx = -dz*sd, ddz = dx*sd;
    if(Math.abs(B.x+ddx*7) > lim || Math.abs(B.z+ddz*7) > lim){ const l = Math.hypot(B.x,B.z)||1; ddx = -B.x/l; ddz = -B.z/l; }
    B.dashDir = [ddx*0.9, 0.2, ddz*0.9]; B.dashT = 0.3+Math.random()*0.3;
  }
  steer(B, wx, wz, D.speed*(B.shrinkT > 0 ? 1.3 : 1), dt);

  const d3 = Math.hypot(ph.x-bh.x, ph.y-bh.y, ph.z-bh.z), tof = d3/W.speed;
  const tx = ph.x + P.vx*tof*D.lead, ty = ph.y - 0.3 + P.vy*tof*D.lead*0.4, tz = ph.z + P.vz*tof*D.lead;
  B.errT -= dt;
  if(B.errT <= 0){ B.ex = (Math.random()*2-1)*D.err; B.ey = (Math.random()*2-1)*D.err*0.6; B.errT = 0.2+Math.random()*0.4; }
  const ax = tx-bh.x, ay = ty-bh.y, az = tz-bh.z;
  let wantYaw = Math.atan2(ax,az)+B.ex, wantPitch = Math.atan2(ay, Math.hypot(ax,az))+B.ey;
  if(W.grav) wantPitch += 0.5*Math.asin(clamp(W.grav*d3/(W.speed*W.speed), 0, 1));   /* aim a lobbed shot upward */
  if(!los){ wantPitch = 0; if(wl > 0.1) wantYaw = Math.atan2(wx,wz); }
  const step = D.turn*dt, dyaw = wrap(wantYaw-B.yaw);
  B.yaw += clamp(dyaw, -step, step); B.pitch += clamp(wantPitch-B.pitch, -step, step);
  if(act && los && B.seeT > D.react && B.cool <= 0 && Math.abs(dyaw) < 0.14 && d3 < W.speed*W.life*1.2 + 4) fire(B);

  /* each bot uses its one ability when the moment suits it */
  if(act && B.abilCd <= 0 && Math.random() < 2.5*dt){
    const id = ABIL[B.abil].id;
    if((id === 'bubble' && B.infl > 0.5) || (id === 'slam' && dist < 6 && B.onGround) || (id === 'blink' && B.infl > 0.45 && !outside)
      || (id === 'burp' && B.infl > 0.45 && dist < 8 && los) || (id === 'shrink' && los && B.infl > 0.25)
      || (id === 'pin' && B.infl > 0.5) || (id === 'rewind' && B.infl > 0.6) || (id === 'freeze' && dist < 8 && los)
      || (id === 'vortex' && los && dist < 14) || (id === 'mine' && dist < 12) || (id === 'swap' && los && dist > 9 && Math.abs(dyaw) < 0.1)) useAbility(B);
  }
}

/* ================= weapons ================= */
function spawnShots(owner, o, d, wi, seed){
  const W = WEAPONS[wi], rnd = mulberry(seed);
  for(let i=0;i<W.n;i++){
    let dx = d[0], dy = d[1], dz = d[2];
    if(W.spread){ dx += (rnd()*2-1)*W.spread; dy += (rnd()*2-1)*W.spread; dz += (rnd()*2-1)*W.spread; const l = Math.hypot(dx,dy,dz); dx /= l; dy /= l; dz /= l; }
    shots.push({x:o[0],y:o[1],z:o[2], px:o[0],py:o[1],pz:o[2], vx:dx*W.speed, vy:dy*W.speed, vz:dz*W.speed, r:W.r, life:W.life, owner, w:wi, bn:0});
  }
}
function emitShot(e){
  const wi = e.weapon, W = WEAPONS[wi], h = headC(e), f = aimDir(e);
  let o, d;
  if(e === player){
    const r = [-Math.cos(e.yaw), 0, Math.sin(e.yaw)];
    o = [h.x+f[0]*0.5+r[0]*0.2, h.y+f[1]*0.5-0.16, h.z+f[2]*0.5+r[2]*0.2];
    const tx = h.x+f[0]*30-o[0], ty = h.y+f[1]*30-o[1], tz = h.z+f[2]*30-o[2], l = Math.hypot(tx,ty,tz);
    d = [tx/l, ty/l, tz/l]; fovPunch = Math.min(1.6, 0.3+W.kb*0.5);
  } else { o = [h.x+f[0]*(h.R+0.3), h.y+f[1]*(h.R+0.3)-0.25, h.z+f[2]*(h.R+0.3)]; d = f; }
  e.recoil = 1;
  const seed = (Math.random()*1e9)|0;
  spawnShots(e, o, d, wi, seed);
  if(net.on && e === player){
    net.shId++; net.shLog.push([net.shId, r2(o[0]),r2(o[1]),r2(o[2]), r3(d[0]),r3(d[1]),r3(d[2]), wi, seed]);
    if(net.shLog.length > 8) net.shLog.shift();
  }
  e.shotN++; if(W.id !== 'accordion' || e.shotN % 3 === 0) sfx.shot(e, wi);
}
function fire(e){
  const W = WEAPONS[e.weapon];
  e.cool = e === player ? W.cd : W.cd*e.diff.cdMul*(0.85+Math.random()*0.4);
  if(W.burst){ e.burstN = W.burst-1; e.burstT = 0.075; }
  emitShot(e);
}
function shotHits(s, t){
  if(t.dead) return 0;
  const hc = headC(t);
  let dx = s.x-hc.x, dy = s.y-hc.y, dz = s.z-hc.z; const rr = hc.R+s.r;
  if(dx*dx+dy*dy+dz*dz < rr*rr) return 2;
  const cy = clamp(s.y, t.y+0.25, t.y+1.1); dx = s.x-t.x; dy = s.y-cy; dz = s.z-t.z; const br = 0.36+s.r;
  return dx*dx+dy*dy+dz*dz < br*br ? 1 : 0;
}
function splashAt(s, own, skip){
  const W = WEAPONS[s.w];
  playFx('boom', s.x, s.y, s.z);
  if(own.kind === 'remote') return;
  for(const t of ents){
    if(t === own || t === skip || t.dead) continue;
    const h = headC(t), d = Math.hypot(h.x-s.x, h.y-0.4-s.y, h.z-s.z);
    if(d < W.splash) dealHit(own, t, W.splashAmt*(1-0.6*d/W.splash), h.x-s.x, h.z-s.z, W.kb*0.7);
  }
}
function updateShots(dt){
  const m = 0.08;
  for(let i = shots.length-1; i >= 0; i--){
    const s = shots[i], W = WEAPONS[s.w], own = s.owner; let dead = false;
    s.life -= dt; if(s.life <= 0) dead = true;
    if(W.home && !dead){
      /* curve toward the nearest head that is not the owner's */
      let best = null, bd = 30;
      for(const t of ents){ if(t === own || t.dead) continue; const h = headC(t), d = Math.hypot(h.x-s.x, h.y-s.y, h.z-s.z); if(d < bd){ bd = d; best = h; } }
      if(best && bd > 0.01){
        const v0 = Math.hypot(s.vx,s.vy,s.vz) || 1, k = Math.min(1, W.home*dt);
        const nx = s.vx/v0+((best.x-s.x)/bd-s.vx/v0)*k, ny = s.vy/v0+((best.y-s.y)/bd-s.vy/v0)*k, nz = s.vz/v0+((best.z-s.z)/bd-s.vz/v0)*k, nl = Math.hypot(nx,ny,nz) || 1;
        s.vx = nx/nl*v0; s.vy = ny/nl*v0; s.vz = nz/nl*v0;
      }
    }
    const sp = Math.hypot(s.vx,s.vy,s.vz), N = Math.max(2, Math.ceil(sp*dt/0.3)), sd = dt/N;
    for(let k = 0; k < N && !dead; k++){
      s.px = s.x; s.py = s.y; s.pz = s.z;
      if(W.grav) s.vy -= W.grav*sd;
      s.x += s.vx*sd; s.y += s.vy*sd; s.z += s.vz*sd;
      let hb = null;
      for(const b of boxes) if(s.x > b.x0-m && s.x < b.x1+m && s.y > b.y0-m && s.y < b.y1+m && s.z > b.z0-m && s.z < b.z1+m){ hb = b; break; }
      if(hb){
        if(W.bounce && s.bn < W.bounce){
          if(s.px <= hb.x0-m || s.px >= hb.x1+m) s.vx = -s.vx; else if(s.py <= hb.y0-m || s.py >= hb.y1+m) s.vy = -s.vy; else s.vz = -s.vz;
          s.x = s.px; s.y = s.py; s.z = s.pz; s.bn++;
          sfx.blip(300, 380, clamp(1 - Math.hypot(s.x-player.x, s.z-player.z)/40, 0.1, 0.5));
          continue;
        }
        dead = true; s.x = s.px; s.y = s.py; s.z = s.pz;
        if(W.splash) splashAt(s, own, null); else spawnP(s.x,s.y,s.z, 4, 3, [1,0.97,0.92], 0.11, 0.35, 2);
        break;
      }
      if(state !== 'play') continue;
      for(const t of ents){
        if(t === own || t.dead) continue;
        const hit = shotHits(s, t); if(!hit) continue;
        /* whoever fired decides the hit; a remote player's toots are only drawn here */
        if(own.kind !== 'remote') dealHit(own, t, hit === 2 ? W.head : W.body, s.vx, s.vz, W.kb);
        if(W.splash) splashAt(s, own, t);
        dead = true; break;
      }
    }
    if(dead) shots.splice(i, 1);
  }
}
/* att hits t. If t is another human, they are told and their own computer applies it.
   eff: 0 nothing extra, 1 freeze, 2 swap (ex,ey,ez is where t must go). */
function dealHit(att, t, amt, dx, dz, kbMul, eff, ex, ey, ez){
  if(state !== 'play' || t.dead) return;
  if(t.kind === 'remote'){
    if(att !== player) return;
    const l = Math.hypot(dx,dz) || 1;
    net.htId++; net.htLog.push([net.htId, t.id, r3(amt), r3(dx/l), r3(dz/l), r2(kbMul), eff|0, r2(ex||0), r2(ey||0), r2(ez||0)]);
    if(net.htLog.length > 10) net.htLog.shift();
    const h = headC(t);
    t.squash = 1; hitMark = 1; sfx.hit(t); spawnP(h.x,h.y,h.z, 8, 5, C.mint, 0.14, 0.5, 4);
    return;
  }
  if(applyHit(t, att, amt, dx, dz, kbMul, eff, ex, ey, ez) && att === player) hitMark = 1;
}
function applyHit(t, att, amt, dx, dz, kbMul, eff, ex, ey, ez){
  if(t.dead || t.spawnT > 0) return false;
  const h = headC(t);
  if(t.shieldT > 0){ fxAt('ding', h.x, h.y, h.z, t); return false; }
  if(att && att !== t){ t.lastBy = att.id; t.lastByT = gtime; }
  if(eff === 2){
    fxAt('blink', t.x, t.y+1, t.z, t);
    t.x = clamp(num(ex,t.x),-30,30); t.y = clamp(num(ey,t.y),-2,60)+0.05; t.z = clamp(num(ez,t.z),-30,30);
    t.vx = t.vy = t.vz = 0; t.hook = null; unstick(t);
    if(t === player){ flash = Math.max(flash, 0.5); showMsg('SWAPPED', (att ? att.name : 'Someone') + ' traded places with you.', 1.4); }
    return true;
  }
  if(eff === 1){
    t.freezeT = 1.6; t.hook = null; t.dashing = false; fxAt('freeze', h.x, h.y, h.z, t);
    if(t === player) showMsg('FROZEN', 'Hold still. You have no choice.', 1.4);
  }
  t.infl += amt; t.lastHit = gtime; t.squash = 1;
  const l = Math.hypot(dx,dz) || 1, kb = (2.5 + 9*Math.min(1,t.infl))*kbMul;
  t.vx += dx/l*kb; t.vz += dz/l*kb; t.vy += (1.5 + 3*Math.min(1,t.infl))*Math.min(1.5,kbMul);
  spawnP(h.x,h.y,h.z, 8, 5, t === player ? C.pink : C.mint, 0.14, 0.5, 4);
  sfx.hit(t);
  if(t === player){ shake = Math.min(1, shake+0.3+0.3*kbMul); hurt = 1; }
  if(t.infl >= 1) popEnt(t, false);
  return true;
}
function popEnt(t, fell){
  if(t.dead || state !== 'play') return;
  const kid = (gtime - t.lastByT < 6 && t.lastBy && t.lastBy !== t.id) ? t.lastBy : null, killer = kid ? entById(kid) : null;
  const h = headC(t);
  t.dead = true; t.respawnT = 2.6; t.dashing = false; t.hook = null; t.shieldT = 0; t.shrinkT = 0; t.slam = 0;
  const sea = SEA[th.t > 0.5 ? th.b : th.a];
  if(fell && sea > -10) fxAt('splash', t.x, sea+0.2, t.z, t); else fxAt(fell ? 'fall' : 'pop', h.x, h.y, h.z, t);
  if(net.on){ if(t === player){ const k = kid || 'none'; net.kl[k] = (net.kl[k]||0)+1; } }
  else if(killer) killer.kills++;
  announce(killer, t, fell);
  if(!net.on && killer && killer.kills >= WIN) endMatch(killer);
}
function announce(killer, victim, fell){
  const kn = killer ? (killer === player ? 'You' : killer.name) : null, vn = victim === player ? 'you' : victim.name;
  feed(kn ? kn + ' popped ' + vn : (victim === player ? 'You' : victim.name) + (fell ? ' fell off the map' : ' popped'));
  if(victim === player){ shake = 1; showMsg(fell ? 'WHOOPS' : 'POP.', killer ? killer.name + ' got you. Back in a moment.' : 'You fell off the map.', 2.2); }
  else if(killer === player) showMsg('POP!', victim.name + ' is now mostly confetti.', 1.4);
}

/* ================= abilities ================= */
function useAbility(e){
  if(e.dead || state !== 'play') return;
  const A = ABIL[e.abil], d = aimDir(e), h = headC(e);
  if(A.id === 'slam' && e.slam){ e.vy = -30; return; }
  if(e.abilCd > 0) return;
  e.abilCd = A.cd;
  if(A.id === 'blink'){
    const ox = e.x, oy = e.y, oz = e.z; let bx = ox, by = oy, bz = oz;
    for(let s = 0.5; s <= 10; s += 0.5){
      e.x = ox+d[0]*s; e.y = oy+d[1]*s; e.z = oz+d[2]*s;
      let hit = false; for(const b of boxes) if(overlaps(e,b)){ hit = true; break; }
      if(hit) break; bx = e.x; by = e.y; bz = e.z;
    }
    e.x = bx; e.y = by; e.z = bz; e.vx *= 0.3; e.vz *= 0.3; e.vy = Math.max(e.vy, 1.5); e.hook = null;
    fxAt('blink', ox, oy+1, oz, e); fxAt('blink', bx, by+1, bz, e);
    if(e === player) flash = Math.max(flash, 0.35);
  } else if(A.id === 'bubble'){
    e.shieldT = 2.5; fxAt('bubble', h.x, h.y, h.z, e);
  } else if(A.id === 'slam'){
    if(e.onGround){ e.vy = 13; e.onGround = false; } else e.vy = -30;
    e.slam = 1; e.hook = null;
  } else if(A.id === 'burp'){
    const amt = 0.08 + Math.min(1, e.infl)*0.5;
    for(const t of ents){
      if(t === e || t.dead) continue;
      const th2 = headC(t), vx = th2.x-h.x, vy = th2.y-h.y, vz = th2.z-h.z, dist = Math.hypot(vx,vy,vz)||1;
      if(dist < 11 && (vx*d[0]+vy*d[1]+vz*d[2])/dist > 0.78 && !segBlocked(h.x,h.y,h.z, th2.x,th2.y,th2.z)) dealHit(e, t, amt*(1-dist/16), d[0], d[2], 2.0);
    }
    for(let i=0;i<22;i++) spawnP(h.x+d[0]*0.8, h.y+d[1]*0.8, h.z+d[2]*0.8, 1, 4, [0.72,0.95,0.55], 0.2, 0.6, 1, d[0]*15, d[1]*15, d[2]*15);
    e.infl = 0; e.vx -= d[0]*9; e.vz -= d[2]*9; e.vy += 2 - d[1]*4;
    fxAt('burp', h.x+d[0], h.y+d[1], h.z+d[2], e);
  } else if(A.id === 'hook'){
    const t = rayBoxes(h.x,h.y,h.z, d[0],d[1],d[2], 30);
    if(t === null){ e.abilCd = 1.2; fxAt('ding', h.x+d[0]*2, h.y+d[1]*2, h.z+d[2]*2, e); return; }
    e.hook = {x:h.x+d[0]*t, y:h.y+d[1]*t, z:h.z+d[2]*t, t:1.7}; e.onGround = false;
    fxAt('hook', e.hook.x, e.hook.y, e.hook.z, e);
  } else if(A.id === 'shrink'){
    e.shrinkT = 5; fxAt('shrink', h.x, h.y, h.z, e);
  } else if(A.id === 'vortex'){
    const t = rayBoxes(h.x,h.y,h.z, d[0],d[1],d[2], 14), r = t === null ? 14 : Math.max(1, t-0.6);
    zones.push({type:'vortex', x:h.x+d[0]*r, y:h.y+d[1]*r, z:h.z+d[2]*r, t:3.2, owner:e});
    fxAt('vortex', h.x+d[0]*r, h.y+d[1]*r, h.z+d[2]*r, e);
  } else if(A.id === 'freeze'){
    for(const t of ents){
      if(t === e || t.dead) continue;
      const q = headC(t), vx = q.x-h.x, vy = q.y-h.y, vz = q.z-h.z, dist = Math.hypot(vx,vy,vz)||1;
      if(dist < 10 && (vx*d[0]+vy*d[1]+vz*d[2])/dist > 0.7 && !segBlocked(h.x,h.y,h.z, q.x,q.y,q.z)) dealHit(e, t, 0.03, d[0], d[2], 0.3, 1);
    }
    for(let i=0;i<20;i++) spawnP(h.x+d[0]*0.8, h.y+d[1]*0.8, h.z+d[2]*0.8, 1, 4, [0.75,0.92,1.0], 0.16, 0.5, 0, d[0]*16, d[1]*16, d[2]*16);
    fxAt('freeze', h.x+d[0], h.y+d[1], h.z+d[2], e);
  } else if(A.id === 'mine'){
    const mine = zones.filter(z => z.owner === e && z.type === 'mine');
    if(mine.length >= 2) zones.splice(zones.indexOf(mine[0]), 1);
    zones.push({type:'mine', x:e.x, y:e.y+0.08, z:e.z, t:25, owner:e}); fxAt('pin', e.x, e.y+0.3, e.z, e);
  } else if(A.id === 'swap'){
    let best = null, bd = 0.985;
    for(const t of ents){
      if(t === e || t.dead) continue;
      const q = headC(t), vx = q.x-h.x, vy = q.y-h.y, vz = q.z-h.z, dist = Math.hypot(vx,vy,vz)||1, dot = (vx*d[0]+vy*d[1]+vz*d[2])/dist;
      if(dist < 35 && dot > bd && !segBlocked(h.x,h.y,h.z, q.x,q.y,q.z)){ bd = dot; best = t; }
    }
    if(!best){ e.abilCd = 1.2; fxAt('ding', h.x+d[0]*2, h.y+d[1]*2, h.z+d[2]*2, e); return; }
    const ox = e.x, oy = e.y, oz = e.z, tx = best.x, ty = best.y, tz = best.z;
    dealHit(e, best, 0, 0, 1, 0, 2, ox, oy, oz);
    e.x = tx; e.y = ty+0.05; e.z = tz; e.vx = e.vy = e.vz = 0; e.hook = null; unstick(e);
    fxAt('blink', ox, oy+1, oz, e); fxAt('blink', tx, ty+1, tz, e);
    if(e === player) flash = Math.max(flash, 0.4);
  } else if(A.id === 'rewind'){
    const p = e.hist[0]; if(!p){ e.abilCd = 1; return; }
    fxAt('blink', e.x, e.y+1, e.z, e);
    e.x = p[0]; e.y = p[1]+0.05; e.z = p[2]; e.infl = Math.min(e.infl, p[3]); e.vx = e.vy = e.vz = 0; e.hook = null; e.hist = []; unstick(e);
    fxAt('blink', e.x, e.y+1, e.z, e);
    if(e === player) flash = Math.max(flash, 0.4);
  } else if(A.id === 'pin'){
    e.infl = Math.max(0, e.infl - 0.45); fxAt('pin', h.x, h.y, h.z, e);
  }
}
function doSlam(e){
  fxAt('slam', e.x, e.y+0.1, e.z, e);
  for(const t of ents){
    if(t === e || t.dead) continue;
    const d = Math.hypot(t.x-e.x, t.y-e.y, t.z-e.z);
    if(d < 8.5) dealHit(e, t, 0.16*(1-d/11), t.x-e.x, t.z-e.z, 3.2*(1-d/13));
  }
}
/* an effect at a place: shown here, and passed to the other players if it is mine */
function fxAt(type, x, y, z, e){
  playFx(type, x, y, z);
  if(net.on && e === player){
    net.fxId++; net.fxLog.push([net.fxId, type, r2(x), r2(y), r2(z)]);
    if(net.fxLog.length > 6) net.fxLog.shift();
  }
}
const FX_TYPES = {pop:1, fall:1, blink:1, bubble:1, slam:1, burp:1, hook:1, shrink:1, spawn:1, ding:1, boom:1, splash:1, freeze:1, trip:1, vortex:1, pin:1};
function playFx(type, x, y, z){
  const v = clamp(1 - Math.hypot(x-player.x, z-player.z)/50, 0.25, 1);
  if(type === 'pop'){
    for(let i=0;i<90;i++){ const c = PASTEL[i%PASTEL.length]; spawnP(x,y,z, 1, 6+Math.random()*10, c, 0.1+Math.random()*0.16, 1.4+Math.random()*1.4, 9); }
    spawnP(x,y,z, 12, 4, WH, 0.3, 1.6, 9); sfx.pop(v);
  } else if(type === 'fall') sfx.fall(v);
  else if(type === 'blink'){ spawnP(x,y,z, 16, 4, C.lilac, 0.16, 0.6, -1); sfx.blip(520, 780, v); }
  else if(type === 'bubble'){ spawnP(x,y,z, 12, 3, C.sky, 0.14, 0.7, -2); sfx.blip(330, 494, v); }
  else if(type === 'slam'){
    for(let i=0;i<30;i++){ const a = i/30*Math.PI*2; spawnP(x,y+0.2,z, 1, 0.5, C.lemon, 0.24, 0.7, 2, Math.cos(a)*13, 2, Math.sin(a)*13); }
    sfx.boom(v); if(v > 0.6) shake = Math.max(shake, 0.6);
  } else if(type === 'burp'){ spawnP(x,y,z, 10, 5, [0.72,0.95,0.55], 0.2, 0.6, 1); sfx.burp(v); }
  else if(type === 'hook') sfx.blip(660, 440, v);
  else if(type === 'shrink'){ spawnP(x,y,z, 10, 3, C.mint, 0.12, 0.5, -1); sfx.blip(392, 784, v); }
  else if(type === 'spawn'){ spawnP(x,y,z, 12, 3, WH, 0.12, 0.6, -2); }
  else if(type === 'ding'){ spawnP(x,y,z, 6, 4, C.sky, 0.1, 0.35, 0); sfx.blip(880, 700, v*0.6); }
  else if(type === 'splash'){
    for(let i=0;i<26;i++){ const a = i/26*Math.PI*2; spawnP(x,y,z, 1, 1, [0.85,0.96,1.0], 0.2, 0.8, 9, Math.cos(a)*3.5, 6+Math.random()*4, Math.sin(a)*3.5); }
    sfx.splash(v);
  } else if(type === 'freeze'){ spawnP(x,y,z, 12, 3, [0.75,0.92,1.0], 0.15, 0.6, 0); sfx.blip(700, 350, v); }
  else if(type === 'trip'){
    /* a whoopee mine went off here: it is gone now, whoever owned it */
    zones = zones.filter(m => !(m.type === 'mine' && Math.hypot(m.x-x, m.z-z) < 2));
    spawnP(x,y,z, 16, 5, [1.0,0.6,0.75], 0.18, 0.6, 3); sfx.whoopee(v);
  } else if(type === 'vortex'){ spawnP(x,y,z, 14, 5, [0.55,0.4,0.9], 0.16, 0.6, 0); sfx.blip(180, 90, v); }
  else if(type === 'pin'){ spawnP(x,y,z, 8, 3, WH, 0.1, 0.4, 0); sfx.blip(600, 300, v*0.7); }
  else if(type === 'boom'){
    for(let i=0;i<18;i++){ const a = i/18*Math.PI*2; spawnP(x,y,z, 1, 1, WH, 0.2, 0.45, 0, Math.cos(a)*9, (Math.random()-0.3)*5, Math.sin(a)*9); }
    sfx.boom(v*0.7);
  }
}

/* ---------- zones: whirlpools that drag, and whoopee mines that wait ---------- */
function updateZones(dt){
  for(let i = zones.length-1; i >= 0; i--){ const z = zones[i]; z.t -= dt; if(z.t <= 0) zones.splice(i, 1); }
  zonesAll = zones.slice();
  for(const e of ents) if(e.kind === 'remote' && e.zn && !e.dead) for(const z of e.zn) if(!z.gone) zonesAll.push(z);
  if(state !== 'play') return;
  for(const z of zonesAll){
    if(z.type === 'vortex' && Math.random() < dt*50){ const a = Math.random()*6.28, r = 3+Math.random()*4; spawnP(z.x+Math.cos(a)*r, z.y+(Math.random()-0.5)*2, z.z+Math.sin(a)*r, 1, 0.3, [0.55,0.4,0.9], 0.13, 0.5, 0, -Math.cos(a)*7, 0, -Math.sin(a)*7); }
    for(const e of ents){
      if(e.kind === 'remote' || e === z.owner || e.dead || e.spawnT > 0 || z.gone) continue;
      const dx = z.x-e.x, dy = z.y-(e.y+0.8), dz = z.z-e.z, d = Math.hypot(dx,dy,dz) || 1;
      if(z.type === 'vortex'){
        if(d < 9 && e.shieldT <= 0){ const a = (10 + 26*(1-d/9))*dt; e.vx += dx/d*a; e.vy += dy/d*a*0.6; e.vz += dz/d*a; e.lastBy = z.owner.id; e.lastByT = gtime; }
      } else if(Math.hypot(dx,dz) < 1.3 && Math.abs(dy) < 1.6){
        z.gone = true;
        if(z.owner.kind === 'remote') net.tripped[z.owner.id + ':' + Math.round(z.x) + ':' + Math.round(z.z)] = 1;
        fxAt('trip', z.x, z.y, z.z, e);
        const a = Math.random()*6.28;
        if(applyHit(e, z.owner, 0.3, Math.cos(a), Math.sin(a), 0.5)) e.vy += 11;
      }
    }
  }
}

/* ---------- particles ---------- */
function spawnP(x,y,z, n, speed, col, size, life, grav, bx,by,bz){
  for(let i=0;i<n;i++){
    if(parts.length > 520) parts.shift();
    const a = Math.random()*Math.PI*2, u = Math.random()*2-1, q = Math.sqrt(1-u*u), sp = speed*(0.4+Math.random()*0.6);
    parts.push({x,y,z, vx:q*Math.cos(a)*sp+(bx||0), vy:u*sp+(by||0)+(grav>0?speed*0.4:0), vz:q*Math.sin(a)*sp+(bz||0), life, max:life, size, r:col[0], g:col[1], b:col[2], grav, rot:Math.random()*6});
  }
}
function updateParts(dt){
  for(let i = parts.length-1; i >= 0; i--){
    const p = parts[i]; p.life -= dt; if(p.life <= 0){ parts.splice(i,1); continue; }
    p.vy -= p.grav*dt; const dr = Math.exp(-1.2*dt); p.vx *= dr; p.vz *= dr;
    p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt;
    if(p.y < 0.05 && p.vy < 0 && Math.abs(p.x) < floorHalf && Math.abs(p.z) < floorHalf && p.y > -0.5){ p.y = 0.05; p.vy *= -0.35; }
  }
}

/* ================= sound: soft, low, smooth ================= */
let AC = null, master = null, dashGain = null;
function initAudio(){
  if(AC){ if(AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = muted ? 0 : 0.5;
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700; lp.Q.value = 0.3;
    master.connect(lp); lp.connect(AC.destination);
    for(const f of [98, 98.5, 147]){ const o = AC.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = AC.createGain(); g.gain.value = 0.016; o.connect(g); g.connect(master); o.start(); }
    const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 46;
    const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 240;
    dashGain = AC.createGain(); dashGain.gain.value = 0; o.connect(f); f.connect(dashGain); dashGain.connect(master); o.start();
  } catch(e){ AC = null; }
}
function tone(f0, f1, dur, vol, type, delay){
  if(!AC) return;
  const t = AC.currentTime + (delay||0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1), t+dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t+0.025); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.05);
}
function thump(vol, cutoff, dur){
  if(!AC) return;
  const n = Math.floor(AC.sampleRate*dur), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
  for(let i=0;i<n;i++) d[i] = (Math.random()*2-1)*Math.pow(1-i/n, 2);
  const src = AC.createBufferSource(); src.buffer = buf;
  const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff;
  const g = AC.createGain(), t = AC.currentTime; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t+0.012); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  src.connect(f); f.connect(g); g.connect(master); src.start();
}
function near(e){ if(!e || e === player) return 1; return clamp(1 - Math.hypot(e.x-player.x, e.z-player.z)/55, 0.25, 1); }
const sfx = {
  shot(e, wi){
    const v = near(e)*(e === player ? 1 : 0.8), id = WEAPONS[wi].id;
    if(id === 'horn'){ tone(242, 210, 0.2, 0.14*v, 'triangle'); tone(116, 110, 0.16, 0.07*v, 'sine'); }
    else if(id === 'kazoo') tone(370+Math.random()*40, 330, 0.07, 0.055*v, 'triangle');
    else if(id === 'tuba'){ tone(92, 70, 0.38, 0.2*v, 'triangle'); tone(46, 40, 0.34, 0.14*v, 'sine'); }
    else if(id === 'bagpipe'){ tone(196, 185, 0.2, 0.09*v, 'triangle'); tone(294, 280, 0.2, 0.07*v, 'triangle'); thump(0.12*v, 500, 0.12); }
    else if(id === 'whistle') tone(440, 760, 0.16, 0.08*v, 'sine');
    else if(id === 'mortar'){ tone(110, 60, 0.3, 0.17*v, 'triangle'); thump(0.16*v, 340, 0.2); }
    else if(id === 'accordion') tone(262+Math.random()*30, 247, 0.16, 0.05*v, 'triangle');
    else if(id === 'cymbal'){ thump(0.14*v, 900, 0.3); tone(520, 500, 0.3, 0.04*v, 'sine'); }
    else if(id === 'triangle'){ tone(660, 655, 0.6, 0.07*v, 'sine'); tone(990, 985, 0.4, 0.03*v, 'sine'); }
    else tone(330, 300, 0.09, 0.09*v, 'triangle');
  },
  splash(v){ thump(0.36*v, 700, 0.5); tone(200, 90, 0.35, 0.08*v, 'sine'); },
  whoopee(v){ tone(140, 70, 0.5, 0.14*v, 'sawtooth'); tone(95, 60, 0.45, 0.08*v, 'square', 0.05); },
  hit(t){ const f = 240 + 300*Math.min(1,t.infl); tone(f, f*1.45, 0.16, 0.13*near(t), 'sine'); },
  pop(v){ thump(0.5*v, 480, 0.32); tone(150, 45, 0.35, 0.22*v, 'sine'); tone(392, 330, 0.3, 0.07*v, 'sine', 0.12); },
  fall(v){ tone(330, 60, 0.9, 0.12*v, 'sine'); },
  boom(v){ thump(0.42*v, 380, 0.4); tone(90, 40, 0.4, 0.18*v, 'sine'); },
  burp(v){ tone(120, 62, 0.45, 0.16*v, 'sawtooth'); thump(0.2*v, 300, 0.3); },
  blip(a, b, v){ tone(a, b, 0.2, 0.09*v, 'sine'); },
  morph(){ tone(55, 110, 1.6, 0.16, 'sine'); tone(82, 164, 1.6, 0.08, 'triangle', 0.1); thump(0.25, 260, 1.2); },
  warn(){ tone(294, 294, 0.3, 0.09, 'sine'); tone(294, 294, 0.3, 0.09, 'sine', 0.45); tone(392, 392, 0.5, 0.09, 'sine', 0.9); },
  chime(){ tone(330, 330, 0.5, 0.09, 'sine'); tone(392, 392, 0.5, 0.08, 'sine', 0.13); tone(494, 494, 0.7, 0.07, 'sine', 0.26); },
  tick(){ tone(262, 262, 0.18, 0.08, 'sine'); },
  go(){ tone(392, 392, 0.4, 0.1, 'triangle'); },
  end(win){ const n = win ? [262,330,392,523] : [330,277,233,196]; n.forEach((f,i) => tone(f, f, 0.5, 0.1, 'sine', i*0.17)); }
};

/* ================= HUD ================= */
function showMsg(big, sub, dur){ $('msgBig').textContent = big; $('msgSub').textContent = sub || ''; $('msg').classList.add('on'); msgT = dur; }
function banner(name, desc, dur){ $('evName').textContent = name; $('evDesc').textContent = desc; $('event').classList.add('on'); bannerT = dur; }
function feed(text){ feedLines.push({text, t:5}); if(feedLines.length > 4) feedLines.shift(); drawFeed(); }
function drawFeed(){ const el = $('feed'); el.textContent = ''; for(const f of feedLines){ const d = document.createElement('div'); d.textContent = f.text; el.appendChild(d); } }
let boardSig = '', kitSig = '';
const tagEls = [];
function hud(dt){
  const P = player, pi = Math.min(1, P.infl);
  $('fMe').style.width = (pi*100).toFixed(1) + '%';
  $('pMe').textContent = Math.round(pi*100) + '%';
  $('gMe').classList.toggle('danger', pi > 0.72);
  /* scoreboard: everyone, most pops first */
  const rows = ents.slice().sort((a,b) => b.kills-a.kills);
  const sig = rows.map(e => e.id + ':' + e.kills + ':' + e.name + ':' + e.look).join('|');
  if(sig !== boardSig){
    boardSig = sig; const el = $('board'); el.textContent = '';
    for(const e of rows){
      const r = document.createElement('div'); r.className = 'brow' + (e === P ? ' me' : '');
      const dot = document.createElement('i'); dot.style.background = LOOKS[e.look].css;
      const nm = document.createElement('span'); nm.textContent = e === P ? e.name + ' (you)' : e.name;
      const k = document.createElement('b'); k.textContent = e.kills + ' / ' + WIN;
      r.appendChild(dot); r.appendChild(nm); r.appendChild(k); el.appendChild(r);
    }
  }
  /* weapon and ability */
  const A = ABIL[P.abil], ks = P.weapon + ':' + P.abil;
  if(ks !== kitSig){ kitSig = ks; $('kitW').textContent = WEAPONS[P.weapon].name; $('kitAName').textContent = A.name; }
  $('kitCd').style.transform = 'scaleX(' + clamp(1 - P.abilCd/A.cd, 0, 1).toFixed(3) + ')';
  $('kitA').classList.toggle('ready', P.abilCd <= 0);
  $('vig').style.opacity = clamp(pi*0.75 + hurt*0.5, 0, 1).toFixed(3);
  $('flash').style.opacity = flash.toFixed(3);
  $('cross').classList.toggle('hit', hitMark > 0.5);
  if(msgT > 0){ msgT -= dt; if(msgT <= 0) $('msg').classList.remove('on'); }
  if(bannerT > 0){ bannerT -= dt; if(bannerT <= 0) $('event').classList.remove('on'); }
  if(feedLines.length){ let ch = false; for(const f of feedLines) f.t -= dt; while(feedLines.length && feedLines[0].t <= 0){ feedLines.shift(); ch = true; } if(ch) drawFeed(); }
  const tip = $('tip');
  const want = pi > 0.3 && state === 'play' && !P.dead ? 'Your head is full of air. Hold <kbd>Shift</kbd> to let it out and fly.' : '';
  if(tip.dataset.t !== want){ tip.dataset.t = want; tip.innerHTML = want; }
  /* name tags over the other players, and the one you are aiming at */
  const W2 = canvas.clientWidth, H2 = canvas.clientHeight, box = $('tags');
  let n = 0, aimE = null, aimDot = 0.992;
  if(cam.vp && started) for(const e of ents){
    if(e === P || e.dead) continue;
    const h = headC(e), x = h.x, y = h.y+h.R+0.55, z = h.z, m = cam.vp;
    const cw = m[3]*x+m[7]*y+m[11]*z+m[15]; if(cw < 0.2) continue;
    const dx = h.x-cam.x, dy = h.y-cam.y, dz = h.z-cam.z, dist = Math.hypot(dx,dy,dz);
    if(dist > 70 || segBlocked(cam.x,cam.y,cam.z, h.x,h.y,h.z)) continue;
    const dt2 = (dx*cam.f[0]+dy*cam.f[1]+dz*cam.f[2])/dist; if(dt2 > aimDot){ aimDot = dt2; aimE = e; }
    const sx = ((m[0]*x+m[4]*y+m[8]*z+m[12])/cw*0.5+0.5)*W2, sy = (1-((m[1]*x+m[5]*y+m[9]*z+m[13])/cw*0.5+0.5))*H2;
    let el = tagEls[n]; if(!el){ el = document.createElement('div'); el.className = 'ntag'; box.appendChild(el); tagEls[n] = el; }
    if(el.dataset.n !== e.name){ el.dataset.n = e.name; el.textContent = e.name; }
    el.style.borderColor = LOOKS[e.look].css; el.style.display = ''; el.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px) translate(-50%,-100%)';
    n++;
  }
  for(let i=n;i<tagEls.length;i++) tagEls[i].style.display = 'none';
  const aim = $('aim'), at = aimE ? aimE.name + '  ' + Math.round(Math.min(1,aimE.infl)*100) + '%' : '';
  if(aim.dataset.t !== at){ aim.dataset.t = at; aim.textContent = at; }
}

/* ================= rounds ================= */
function beginRound(first){
  for(const e of ents) e.kills = 0;
  winner = null; shots = []; parts = []; zones = []; zonesAll = []; net.tripped = {}; feedLines = []; drawFeed();
  started = true; state = 'countdown'; cd = first;
}
function startMatch(){   /* solo: you against bots */
  const pool = [0,1,2,3,5,6,7,8,9,10,11], bots = [];
  for(let i=0;i<botCount;i++){
    const b = makeEnt('bot', 'b' + i, BOT_NAMES[i], i+1);
    b.diff = diff; b.weapon = Math.floor(Math.random()*WEAPONS.length); b.abil = pool[Math.floor(Math.random()*pool.length)];
    bots.push(b);
  }
  ents = [player].concat(bots); player.look = 0;
  themeSet(0); th.nextT = 22;
  const slots = [0,4,2,6]; ents.forEach((e,i) => placeAt(e, slots[i]));
  beginRound(3.2);
}
function endMatch(w){
  if(state === 'over') return;
  winner = w; state = 'over'; if(!net.on) running = false;
  quiet(); sfx.end(w === player); setMenu(net.on ? 'lobby' : 'over');
}

/* ================= main update ================= */
function update(dt){
  time += dt; gtime += dt;
  if(state === 'countdown'){
    const before = Math.ceil(cd); cd -= dt; const now = Math.ceil(cd);
    if(cd <= 0){ state = 'play'; showMsg('TOOT!', '', 0.7); sfx.go(); }
    else if(now !== before || !msgT){ showMsg(String(now), 'Everyone against everyone. First to ' + WIN + ' pops wins.', 1.2); sfx.tick(); }
  } else if(state === 'play' && (!net.on || net.role === 'host')) themeSchedule(dt);
  themeUpdate(dt);
  updatePlayer(dt, dt);
  for(const e of ents) if(e.kind === 'bot') updateBot(e, dt);
  for(const e of ents) if(e.kind !== 'remote') physics(e, dt);
  if(net.on && net.up) netTick(dt);
  updateShots(dt); updateZones(dt); updateParts(dt);
  shake = Math.max(0, shake - dt*2.2); hurt = Math.max(0, hurt - dt*2.5); hitMark = Math.max(0, hitMark - dt*6);
  fovPunch = Math.max(0, fovPunch - dt*7); flash = Math.max(0, flash - dt*3);
  if(dashGain) dashGain.gain.setTargetAtTime(player.dashing ? 0.13 : 0, AC.currentTime, 0.06);
  if(net.on && net.up) netPublish(dt);
  hud(dt);
}

