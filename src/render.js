/* ================= render ================= */
function mixc(a, b, t){ return [lerp(a[0],b[0],t), lerp(a[1],b[1],t), lerp(a[2],b[2],t)]; }
function dim(c, k){ return [c[0]*k, c[1]*k, c[2]*k]; }
/* a round bar from a to c, radius r0 at a and r1 at c */
function tube(a, c, r0, r1, col, em, pat, nofog){
  const dx = c[0]-a[0], dy = c[1]-a[1], dz = c[2]-a[2], len = Math.hypot(dx,dy,dz) || 1e-4;
  push(cyls, (a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2, r0*2,len,r0*2, Math.atan2(dx,dz), Math.acos(clamp(dy/len,-1,1)),
    col[0],col[1],col[2], em||0, pat||0, 0, r1/r0-1, nofog||0);
}
function ball(p, r, col, em, pat, nofog){ push(spheres, p[0],p[1],p[2], r,r,r, 0,0, col[0],col[1],col[2], em||0, pat||0, 0, 0, nofog||0); }
/* a box whose length runs along d */
function boxAlong(p, d, w, h, len, col, em, pat){ push(cubes, p[0],p[1],p[2], w,h,len, Math.atan2(d[0],d[2]), -Math.asin(clamp(d[1],-1,1)), col[0],col[1],col[2], em||0, pat||0); }
function box(x,y,z, sx,sy,sz, col, pat, nofog, yaw){ push(cubes, x,y,z, sx,sy,sz, yaw||0,0, col[0],col[1],col[2],0, pat||0, 0, 0, nofog||0); }

/* the ten weapons. Mouth end at A, pointing along d. Returns three spots on top where fingers rest. */
function drawWeapon(wi, A, d, sc, k, press){
  const at = t => [A[0]+d[0]*t*sc, A[1]+d[1]*t*sc, A[2]+d[2]*t*sc];
  const off = (p, u) => [p[0], p[1]+u*sc, p[2]];
  const sl = Math.hypot(d[0], d[2]) || 1, sx = -d[2]/sl, sz = d[0]/sl;                 /* sideways */
  const side = (p, s) => [p[0]+sx*s*sc, p[1], p[2]+sz*s*sc];
  const BR = C.brass, M = 4, caps = [], id = WEAPONS[wi].id, kk = 1+(k-1)*0.5;
  const grip = (t0, up) => { for(let i=0;i<3;i++) caps.push(off(at(t0+i*0.05), up)); };
  if(id === 'horn' || id === 'tuba'){
    const fat = id === 'tuba' ? 1.7 : 1, col = id === 'tuba' ? [0.86,0.60,0.22] : BR;
    tube(at(-0.035), at(0.03), 0.024*sc, 0.011*sc, [0.92,0.9,0.88], 0, M);
    tube(at(0.02), at(0.36), 0.0155*sc*fat, 0.0155*sc*fat, col, 0, M);
    const l0 = off(at(0.07),-0.05*fat), l1 = off(at(0.31),-0.05*fat);
    tube(l0, l1, 0.013*sc*fat, 0.013*sc*fat, col, 0, M);
    tube(at(0.07), l0, 0.013*sc*fat, 0.013*sc*fat, col, 0, M); tube(at(0.31), l1, 0.013*sc*fat, 0.013*sc*fat, col, 0, M);
    ball(l0, 0.0165*sc*fat, col, 0, M); ball(l1, 0.0165*sc*fat, col, 0, M);
    if(id === 'tuba'){ const c0 = off(at(0.19),-0.12); push(spheres, c0[0],c0[1],c0[2], 0.07*sc,0.085*sc,0.11*sc, Math.atan2(d[0],d[2]),0, col[0],col[1],col[2],0, M); }
    for(let i=0;i<3;i++){
      const p = at(0.13+i*0.055), dn = (i === 1 ? 0.02 : i === 0 ? 0.012 : 0.004)*press;
      tube(off(p,-0.047), off(p,0.04), 0.0145*sc, 0.0145*sc, col, 0, M);
      tube(off(p,0.04), off(p,0.062-dn), 0.006*sc, 0.006*sc, WH, 0, M);
      const cap = off(p,0.066-dn); ball(cap, 0.0135*sc, WH, 0, 6); caps.push(cap);
    }
    tube(at(0.35), at(0.45), 0.017*sc*fat, 0.038*sc*fat, col, 0, M);
    tube(at(0.45), at(0.515), 0.038*sc*fat, 0.072*sc*kk*fat, col, 0, M);
    tube(at(0.515), at(0.56), 0.072*sc*kk*fat, 0.126*sc*k*fat, col, 0, M);
    tube(at(0.56), at(0.573), 0.126*sc*k*fat, 0.135*sc*k*fat, col, 0, M);
    tube(at(0.5735), at(0.575), 0.112*sc*k*fat, 0.112*sc*k*fat, [0.30,0.14,0.22], 0, 0);
  } else if(id === 'kazoo'){
    for(const s of [-1,1]){
      const col = s < 0 ? [0.25,0.78,0.76] : [1.0,0.62,0.30];
      const a = side(at(0.0), 0.028*s), b = side(at(0.30), 0.028*s), c = side(at(0.345), 0.028*s);
      tube(side(at(-0.03), 0.028*s), a, 0.012*sc, 0.022*sc, WH, 0, 6);
      tube(a, b, 0.022*sc, 0.022*sc, col, 0, 6);
      tube(b, c, 0.022*sc, 0.036*sc*k, col, 0, 6);
      tube(side(at(0.346), 0.028*s), side(at(0.348), 0.028*s), 0.03*sc*k, 0.03*sc*k, [0.25,0.12,0.2], 0, 0);
      const m0 = off(side(at(0.12), 0.028*s), 0.022); tube(m0, off(m0, 0.016), 0.016*sc, 0.016*sc, WH, 0, 6);
    }
    tube(side(at(0.06), -0.028), side(at(0.06), 0.028), 0.01*sc, 0.01*sc, DK); tube(side(at(0.24), -0.028), side(at(0.24), 0.028), 0.01*sc, 0.01*sc, DK);
    grip(0.07, 0.035);
  } else if(id === 'bagpipe'){
    const bag = off(at(0.14), -0.075), yaw = Math.atan2(d[0], d[2]);
    push(spheres, bag[0],bag[1],bag[2], 0.085*sc,0.08*sc,0.13*sc, yaw,0, 0.80,0.20,0.26,0, 5);
    tube(at(-0.03), bag, 0.012*sc, 0.016*sc, DK);
    for(const f of [[-0.07,0.09],[0,0.13],[0.07,0.09]]){
      const tip = side(off(at(0.56), f[1]), f[0]), mid = [lerp(bag[0],tip[0],0.86), lerp(bag[1],tip[1],0.86), lerp(bag[2],tip[2],0.86)];
      tube(off(bag, 0.03), mid, 0.016*sc, 0.014*sc, DK);
      tube(mid, tip, 0.014*sc, 0.026*sc*k, WH, 0, 6);
    }
    tube(off(bag,-0.02), at(0.42), 0.014*sc, 0.012*sc, [0.86,0.60,0.22], 0, M);
    grip(0.09, 0.012);
  } else if(id === 'whistle'){
    const SV = [0.82,0.85,0.92];
    tube(at(-0.04), at(0.0), 0.02*sc, 0.012*sc, WH, 0, 6);
    tube(at(0.0), at(0.62), 0.014*sc, 0.014*sc, SV, 0, M);
    const sp = 0.30 + 0.12*press;
    tube(at(sp-0.02), at(sp+0.02), 0.024*sc, 0.024*sc, RED, 0, 6);
    tube(at(sp), off(at(sp), -0.06), 0.008*sc, 0.008*sc, SV, 0, M); ball(off(at(sp), -0.065), 0.016*sc, RED, 0, 6);
    tube(at(0.62), at(0.68), 0.014*sc, 0.034*sc*k, SV, 0, M);
    tube(at(0.681), at(0.683), 0.028*sc*k, 0.028*sc*k, [0.25,0.12,0.2], 0, 0);
    grip(0.08, 0.016);
  } else if(id === 'mortar'){
    /* a blunderbuss of a bugle: short, fat, with a huge dark mouth */
    const col = [0.72,0.48,0.24];
    tube(at(-0.04), at(0.02), 0.026*sc, 0.014*sc, [0.92,0.9,0.88], 0, M);
    tube(at(0.02), at(0.14), 0.02*sc, 0.03*sc, col, 0, M);
    tube(at(0.14), at(0.34), 0.03*sc, 0.05*sc, col, 0, M);
    tube(at(0.16), at(0.19), 0.045*sc, 0.045*sc, DK, 0, M); tube(at(0.28), at(0.31), 0.056*sc, 0.056*sc, DK, 0, M);
    tube(at(0.34), at(0.44), 0.05*sc, 0.125*sc*k, col, 0, M);
    tube(at(0.44), at(0.452), 0.125*sc*k, 0.135*sc*k, BR, 0, M);
    tube(at(0.4525), at(0.454), 0.115*sc*k, 0.115*sc*k, [0.22,0.1,0.16], 0, 0);
    const c0 = off(at(0.2), -0.07); ball(c0, 0.045*sc, col, 0, M);
    grip(0.05, 0.03);
  } else if(id === 'accordion'){
    const sq = 1-0.35*press;
    boxAlong(off(at(0.04), -0.01), d, 0.13*sc, 0.17*sc, 0.05*sc, RED, 0, 6);
    for(let i=0;i<6;i++) boxAlong(off(at(0.085+i*0.03*sq), -0.01), d, (i%2 ? 0.115 : 0.095)*sc, (i%2 ? 0.155 : 0.135)*sc, 0.016*sc, i%2 ? DK : WH);
    const fe = 0.085+6*0.03*sq+0.01;
    boxAlong(off(at(fe+0.02), -0.01), d, 0.13*sc, 0.17*sc, 0.05*sc, RED, 0, 6);
    for(let i=0;i<4;i++) ball(side(off(at(fe+0.047), -0.05+i*0.03), -0.03), 0.011*sc, WH, 0, 6);
    for(let i=0;i<3;i++) tube(side(off(at(fe+0.045), 0.02-i*0.035), 0.035), side(off(at(fe+0.11+0.02*k), 0.02-i*0.035), 0.035), 0.012*sc, 0.02*sc*k, BR, 0, M);
    grip(0.02, 0.085);
  } else if(id === 'cymbal'){
    tube(at(0.0), at(0.2), 0.015*sc, 0.013*sc, [0.60,0.40,0.25]);
    tube(at(0.2), at(0.30), 0.006*sc, 0.006*sc, DK);
    tube(at(0.30), at(0.312), 0.15*sc*kk, 0.15*sc*kk, [0.98,0.82,0.30], 0, M);
    tube(at(0.312), at(0.335), 0.05*sc, 0.02*sc, [0.98,0.82,0.30], 0, M);
    tube(at(0.288), at(0.30), 0.04*sc, 0.15*sc*kk, [0.9,0.72,0.26], 0, M);
    grip(0.04, 0.02);
  } else if(id === 'triangle'){
    const SV = [0.86,0.88,0.94], c0 = at(0.30);
    const top = off(c0, 0.11), lft = side(off(c0, -0.07), -0.1), rgt = side(off(c0, -0.07), 0.1);
    tube(top, lft, 0.009*sc, 0.009*sc, SV, 0, M); tube(lft, rgt, 0.009*sc, 0.009*sc, SV, 0, M); tube(rgt, [lerp(rgt[0],top[0],0.85), lerp(rgt[1],top[1],0.85), lerp(rgt[2],top[2],0.85)], 0.009*sc, 0.009*sc, SV, 0, M);
    tube(off(at(0.14), 0.05), top, 0.004*sc, 0.004*sc, RED);
    tube(at(0.0), at(0.15), 0.014*sc, 0.012*sc, [0.60,0.40,0.25]); tube(at(0.15), off(at(0.14), 0.05), 0.008*sc, 0.008*sc, [0.60,0.40,0.25]);
    const bt = side(off(c0, 0.0 - 0.04*press), 0.02);
    tube(side(off(at(0.1), -0.04), 0.06), bt, 0.006*sc, 0.006*sc, SV, 0, M); ball(bt, 0.012*sc, SV, 0, M);
    grip(0.03, 0.018);
  } else {
    /* vuvuzela: one long plastic cone */
    const col = [0.55,0.92,0.30];
    tube(at(-0.03), at(0.0), 0.02*sc, 0.013*sc, WH, 0, 6);
    tube(at(0.0), at(0.45), 0.013*sc, 0.03*sc, col, 0, 6);
    tube(at(0.45), at(0.68), 0.03*sc, 0.075*sc*k, col, 0, 6);
    tube(at(0.681), at(0.683), 0.066*sc*k, 0.066*sc*k, [0.2,0.1,0.16], 0, 0);
    tube(at(0.2), at(0.215), 0.022*sc, 0.022*sc, [1.0,0.85,0.2], 0, 6);
    grip(0.06, 0.02);
  }
  return caps;
}

function drawChar(e){
  const c = Math.cos(e.yaw), s = Math.sin(e.yaw);
  const P = (lx,ly,lz) => [e.x - c*lx + s*lz, e.y + ly, e.z + s*lx + c*lz];   /* lx to its right, lz forward */
  const infl = Math.min(1, e.infl), amp = e.moveAmt, SK = C.skin, LK = LOOKS[e.look], SH = LK.coat;
  const TR = [SH[0]*0.42, SH[1]*0.42, SH[2]*0.55], LAP = dim(SH, 0.78);
  e.airS = (e.airS||0) + ((e.onGround ? 0 : 1) - (e.airS||0))*0.18;
  const air = e.airS, gnd = 1-air, ty = Math.abs(Math.sin(e.walk))*0.025*amp*gnd;

  /* legs: thigh, knee, striped sock, spat, two-tone shoe with laces */
  for(const side of [-1,1]){
    const ph = e.walk + (side > 0 ? 0 : Math.PI);
    const thg = Math.sin(ph)*0.75*amp*gnd + (0.2+0.25*side)*air;
    const kn = (0.12 + Math.max(0, Math.cos(ph))*0.95*amp)*gnd + 0.8*air;
    const hx = 0.125*side, hy = 0.66+ty;
    const ky = hy - Math.cos(thg)*0.30, kz = Math.sin(thg)*0.30;
    const ay = Math.max(0.065, ky - Math.cos(thg-kn)*0.30), az = kz + Math.sin(thg-kn)*0.30;
    const H = P(hx,hy,0), Kn = P(hx,ky,kz), A = P(hx,ay,az);
    tube(H, Kn, 0.078, 0.064, TR); ball(Kn, 0.064, TR);
    tube(Kn, A, 0.056, 0.044, RED, 0, 5);
    tube(P(hx,ay-0.01,az), P(hx,ay+0.06,az), 0.064, 0.058, WH);
    const so = P(hx, ay-0.04, az+0.06); push(cubes, so[0],so[1],so[2], 0.15,0.045,0.31, e.yaw,0, DK[0],DK[1],DK[2],0, 0);
    const up = P(hx, ay-0.012, az+0.05); push(spheres, up[0],up[1],up[2], 0.074,0.062,0.135, e.yaw,0, RED[0],RED[1],RED[2],0, 6);
    ball(P(hx, ay-0.01, az+0.155), 0.066, WH, 0, 6);
    ball(P(hx, ay+0.045, az+0.06), 0.02, WH); ball(P(hx, ay+0.04, az+0.1), 0.018, WH);
  }

  /* tailcoat body, lapels, shirt front, buttons, bow tie, belt, pocket square, coat tails */
  ball(P(0,0.63+ty,0), 0.17, TR);
  tube(P(0,0.62+ty,0), P(0,1.07+ty,0), 0.17, 0.215, SH);
  tube(P(0,0.655+ty,0), P(0,0.70+ty,0), 0.176, 0.181, DK);
  const bk = P(0,0.678+ty,0.178); push(cubes, bk[0],bk[1],bk[2], 0.06,0.05,0.02, e.yaw,0, C.brass[0],C.brass[1],C.brass[2],0, 4);
  const sf = P(0,0.88+ty,0.165); push(spheres, sf[0],sf[1],sf[2], 0.10,0.18,0.06, e.yaw,0, WH[0],WH[1],WH[2],0, 0);
  for(const side of [-1,1]){ const lp = P(0.105*side, 0.95+ty, 0.175); push(cubes, lp[0],lp[1],lp[2], 0.085,0.2,0.03, e.yaw+0.45*side, 0.12, LAP[0],LAP[1],LAP[2],0, 0); }
  const pk = P(-0.13, 0.93+ty, 0.185); push(cubes, pk[0],pk[1],pk[2], 0.05,0.035,0.02, e.yaw-0.4,0, LK.iris[0],LK.iris[1],LK.iris[2],0, 0);
  ball(P(0,0.93+ty,0.222), 0.017, DK); ball(P(0,0.83+ty,0.215), 0.017, DK); ball(P(0,0.75+ty,0.2), 0.017, DK);
  const bt = P(0,1.035+ty,0.225);
  tube(bt, P(0.105,1.04+ty,0.215), 0.016, 0.052, RED); tube(bt, P(-0.105,1.04+ty,0.215), 0.016, 0.052, RED); ball(bt, 0.03, RED);
  const sway = Math.sin(e.walk)*0.2*amp;
  for(const side of [-1,1]){ const t = P(0.075*side, 0.49+ty, -0.185); push(cubes, t[0],t[1],t[2], 0.115,0.30,0.035, e.yaw, 0.28+sway*side+air*0.6, SH[0],SH[1],SH[2],0, 0); }

  /* left arm swings (or flails in the air) and has cuff and fingers; right arm holds the weapon */
  const sw = -Math.sin(e.walk)*0.6*amp*gnd + (2.5 + Math.sin(time*9 + e.look)*0.35)*air, f1 = sw+0.45;
  const S1 = P(-0.225,0.99+ty,0), E1 = P(-0.265, 0.99+ty-Math.cos(sw)*0.19, Math.sin(sw)*0.19);
  const hy1 = 0.99+ty-Math.cos(sw)*0.19-Math.cos(f1)*0.18, hz1 = Math.sin(sw)*0.19+Math.sin(f1)*0.18, H1 = P(-0.265, hy1, hz1);
  ball(S1, 0.062, SH); tube(S1, E1, 0.052, 0.046, SH); ball(E1, 0.046, SH); tube(E1, H1, 0.046, 0.04, SH);
  tube([lerp(E1[0],H1[0],0.72), lerp(E1[1],H1[1],0.72), lerp(E1[2],H1[2],0.72)], H1, 0.05, 0.05, WH); ball(H1, 0.058, WH);
  for(let i=-1;i<=1;i++) ball(P(-0.265+i*0.035, hy1-Math.cos(f1)*0.06, hz1+Math.sin(f1)*0.06), 0.022, WH);
  const rk = e.recoil*0.05;
  const S2 = P(0.225,0.99+ty,0), E2 = P(0.30,0.83+ty,0.05-rk), H2 = P(0.255,0.93+ty,0.235-rk);
  ball(S2, 0.062, SH); tube(S2, E2, 0.052, 0.046, SH); ball(E2, 0.046, SH); tube(E2, H2, 0.046, 0.04, SH);
  tube([lerp(E2[0],H2[0],0.72), lerp(E2[1],H2[1],0.72), lerp(E2[2],H2[2],0.72)], H2, 0.05, 0.05, WH); ball(H2, 0.058, WH);
  const hp = e.pitch*0.6, chp = Math.cos(hp), d = [s*chp, Math.sin(hp), c*chp];
  drawWeapon(e.weapon, [H2[0]-d[0]*0.16, H2[1]+0.05-d[1]*0.16, H2[2]-d[2]*0.16], d, 1, 1+0.5*e.recoil, e.recoil);
  if(e.hook) tube(H2, [e.hook.x,e.hook.y,e.hook.z], 0.03, 0.02, [0.96,0.52,0.62], 0.3, 0);

  /* head: one big eyeball with lids that blink, squint by mood and fly open when hit */
  const hc = headC(e), R = hc.R*(1 + 0.22*e.squash*Math.sin(e.squash*18) + 0.025*infl*Math.sin(time*9));
  const HP = (lx,ly,lz) => [hc.x - c*lx*R + s*lz*R, hc.y + ly*R, hc.z + s*lx*R + c*lz*R];   /* in head radii */
  tube(P(0,1.05+ty,0), [hc.x, hc.y-R*0.8, hc.z], 0.075, 0.06, SK);
  push(spheres, hc.x,hc.y,hc.z, R,R,R, e.yaw,-e.pitch, LK.iris[0],LK.iris[1],LK.iris[2],0, 2, 0, 0.30-0.15*infl, 0);
  const mood = e.kind === 'bot' ? (diffName === 'sleepy' ? -0.36 : diffName === 'rude' ? -0.5 : -0.64) : -0.64;
  const bp = (time*0.31 + e.look*0.13) % 1, blink = bp < 0.05 ? Math.sin(bp/0.05*Math.PI) : 0;
  const wide = e.squash*0.5 + infl*0.35;
  const lidU = (mood - wide)*(1-blink) + 0.12*blink, lidL = (0.82 + wide*0.5)*(1-blink) + 0.22*blink;
  const LR = R*1.045;
  push(domes, hc.x,hc.y,hc.z, LR,LR,LR, e.yaw, -e.pitch+lidU, SK[0],SK[1],SK[2],0, 0);
  push(domes, hc.x,hc.y,hc.z, LR,LR,LR, e.yaw, -e.pitch+Math.PI+lidL, SK[0]*0.96,SK[1]*0.93,SK[2]*0.93,0, 0);
  /* one thick brow that says how it feels, and the optic nerve trailing behind like a ponytail */
  const br = 0.80 + wide*0.25 - (mood+0.64)*0.5, ang = e.kind === 'bot' && diffName === 'rude' ? -0.14 : 0.03;
  tube(HP(-0.52, br+ang, 0.80), HP(0, br-ang+0.06, 0.98), 0.07*R, 0.085*R, DK); tube(HP(0, br-ang+0.06, 0.98), HP(0.52, br+ang, 0.80), 0.085*R, 0.07*R, DK);
  const NV = [0.92,0.46,0.52], wag = Math.sin(time*5 + e.look)*0.12;
  tube(HP(0,0.1,-0.95), HP(wag*0.5,-0.25,-1.3), 0.11*R, 0.09*R, NV); tube(HP(wag*0.5,-0.25,-1.3), HP(wag,-0.75,-1.28), 0.09*R, 0.06*R, NV); ball(HP(wag,-0.75,-1.28), 0.075*R, NV);

  /* top hat with a band in the owner's colour and a feather; it stays small however big the head gets */
  const hs = e.shrinkT > 0 ? 0.6 : 1, hy = hc.y + LR - 0.035*hs;
  push(cyls, hc.x,hy,hc.z, 0.46*hs,0.03,0.46*hs, e.yaw,0, DK[0],DK[1],DK[2],0, 0);
  tube([hc.x,hy,hc.z], [hc.x,hy+0.31*hs,hc.z], 0.135*hs, 0.152*hs, DK);
  tube([hc.x,hy+0.02,hc.z], [hc.x,hy+0.085*hs,hc.z], 0.141*hs, 0.143*hs, SH);
  const fb = [hc.x - c*0.15*hs, hy+0.06*hs, hc.z + s*0.15*hs];
  tube(fb, [fb[0]-c*0.1*hs-s*0.12*hs, fb[1]+0.42*hs, fb[2]+s*0.1*hs-c*0.12*hs], 0.034*hs, 0.006, LK.iris, 0, 6);

  /* bubble: a cage of beads circling the head */
  if(e.shieldT > 0) for(let i=0;i<12;i++){
    const a = time*3.2 + i*0.5236, rr = hc.R*1.35+0.35, tilt = i%2 ? 0.6 : -0.6;
    push(spheres, hc.x+Math.cos(a)*rr, hc.y+Math.sin(a)*rr*Math.sin(tilt), hc.z+Math.sin(a)*rr*Math.cos(tilt), 0.075,0.075,0.075, 0,0, 0.6,0.85,1.0,0.35, 6);
  }
  /* frozen: ice crystals grow around the feet and snow circles the head */
  if(e.freezeT > 0){
    const ICE = [0.74,0.90,1.0];
    for(let i=0;i<6;i++){ const a = i*1.047+e.look, r = 0.42; tube([e.x+Math.cos(a)*r, e.y, e.z+Math.sin(a)*r], [e.x+Math.cos(a)*r*1.4, e.y+0.7+(i%3)*0.25, e.z+Math.sin(a)*r*1.4], 0.16, 0.01, ICE, 0, 6); }
    for(let i=0;i<8;i++){ const a = time*2 + i*0.785; ball([hc.x+Math.cos(a)*(hc.R+0.3), hc.y+Math.sin(a*2)*0.2, hc.z+Math.sin(a)*(hc.R+0.3)], 0.06, WH, 0.5); }
  }
}

/* ---------- scenery pieces ---------- */
function palm(x, y, z, hgt, yaw, s, nf){
  const TRK = [0.62,0.44,0.28], LEAF = [0.30,0.68,0.34], lx = Math.sin(yaw), lz = Math.cos(yaw);
  let px = x, py = y, pz = z;
  for(let i=0;i<5;i++){
    const seg = hgt/5*s, nx = px+lx*0.06*seg*(i+1), ny = py+seg, nz = pz+lz*0.06*seg*(i+1);
    tube([px,py,pz], [nx,ny,nz], (0.34-i*0.035)*s+0.01, (0.31-i*0.035)*s+0.01, TRK, 0, 5, nf);
    px = nx; py = ny; pz = nz;
  }
  for(let k=0;k<7;k++){
    const a = yaw + k*0.898 + 0.3, sw = Math.sin(time*1.1 + x + k)*0.05, L = 2.4*s*(0.85+0.075*((k*7)%3));
    const cn = Math.cos(a), sn = Math.sin(a);
    push(cubes, px+sn*L*0.25, py+0.24*s, pz+cn*L*0.25, 0.55*s,0.05*s+0.01,L*0.52, a,-0.45, LEAF[0],LEAF[1],LEAF[2],0, 0, 0, 0, nf);
    push(cubes, px+sn*L*0.70, py+(0.06+sw)*s, pz+cn*L*0.70, 0.42*s,0.05*s+0.01,L*0.5, a,0.5+sw, LEAF[0]*0.9,LEAF[1]*0.92,LEAF[2]*0.9,0, 0, 0, 0, nf);
  }
  for(let k=0;k<3;k++) ball([px+Math.cos(k*2.1)*0.25*s, py-0.12*s, pz+Math.sin(k*2.1)*0.25*s], 0.17*s, [0.45,0.30,0.18], 0, 0, nf);
}
function cloud(x, y, z, sc, s, nf){
  const blobs = [[0,0,0,1],[1.3,-0.1,0.2,0.75],[-1.3,-0.15,-0.1,0.8],[0.5,0.45,0,0.7],[-0.5,0.4,0.2,0.6]];
  for(const b of blobs) push(spheres, x+b[0]*sc, y+b[1]*sc, z+b[2]*sc, b[3]*sc*s,b[3]*sc*0.6*s,b[3]*sc*0.8*s, 0,0, 1,1,1,0.72, 0, 0, 0, nf);
}
function pine(x, y, z, hgt, s, nf){
  tube([x,y,z], [x,y+hgt*0.3*s,z], 0.25*s+0.01, 0.2*s+0.01, [0.45,0.32,0.22], 0, 0, nf);
  for(let i=0;i<3;i++) tube([x,y+hgt*(0.2+i*0.24)*s,z], [x,y+hgt*(0.56+i*0.24)*s,z], (1.5-i*0.38)*s+0.01, 0.03, [0.20,0.48,0.38], 0, 0, nf);
  ball([x,y+hgt*1.02*s,z], 0.14*s, WH, 0, 0, nf);
}

/* ---------- the surroundings of each world; s runs 0..1 while the world arrives or leaves ---------- */
const PROPS = [
  function island(s){
    const Y = -2.3, SAND = [0.97,0.87,0.62], GRASS = [0.42,0.74,0.36], ROCK = [0.50,0.47,0.46], WOOD = [0.62,0.44,0.28], N = 0.35;
    /* the main island: beach, hills, a smoking volcano, palms, huts and a pier */
    const mx = -6, mz = -100;
    tube([mx,Y-2,mz], [mx,Y+0.7*s,mz], 62, 50, SAND, 0, 0, N);
    push(cyls, mx,Y+0.04,mz, 125*s,0.06,125*s, 0,0, 1,1,1,0.6, 0, 0, 0, N);
    push(spheres, mx+8,Y+0.5,mz-8, 40*s,12*s,28*s, 0.3,0, GRASS[0],GRASS[1],GRASS[2],0, 0, 0, 0, N);
    push(spheres, mx-24,Y+0.5,mz+2, 20*s,7.5*s,16*s, 0,0, GRASS[0]*0.9,GRASS[1]*0.94,GRASS[2]*0.9,0, 0, 0, 0, N);
    const vx = mx+16, vz = mz-22, vt = Y+2+36*s;
    tube([vx,Y+2,vz], [vx,vt,vz], 25, 7, [0.52,0.43,0.40], 0, 3, N);
    tube([vx,vt-0.3,vz], [vx,vt+0.2,vz], 7.2, 6.4, [0.34,0.26,0.26], 0, 0, N);
    ball([vx,vt-0.6,vz], 5.6*s, [1.0,0.52,0.16], 0.85, 0, N);
    for(let i=0;i<6;i++){ const q = (time*1.4+i*3.1)%18, r = (2.2+q*0.32)*s; push(spheres, vx+Math.sin(i*2.3+q*0.2)*q*0.25, vt+2+q, vz+q*0.4, r,r*0.8,r, 0,0, 0.92,0.92,0.94,0.6, 0, 0, 0, N); }
    [[-42,-72],[-31,-64],[-19,-60],[-5,-58],[9,-59],[23,-63],[36,-71],[-50,-86],[45,-88],[2,-66],[-12,-70],[18,-72]].forEach((p,i) => palm(p[0], Y+0.5, p[1], 6+(i%3)*1.3, i*1.3, s, N));
    for(let i=0;i<3;i++){
      const hx = -24+i*19, hz = -70-(i%2)*4, hy = Y+0.6;
      for(const a of [[-1.6,-1.6],[1.6,-1.6],[-1.6,1.6],[1.6,1.6]]) tube([hx+a[0],hy-0.4,hz+a[1]], [hx+a[0],hy+1.1*s,hz+a[1]], 0.16, 0.16, WOOD, 0, 0, N);
      box(hx,hy+1.2*s,hz, 4.2*s,0.2,4.2*s, WOOD, 3, N); box(hx,hy+2.5*s,hz, 3.6*s,2.4*s,3.6*s, [0.86,0.70,0.46], 3, N);
      box(hx,hy+2.1*s,hz+1.82*s, 0.9*s,1.6*s,0.06, [0.30,0.20,0.16], 0, N); box(hx+1.0*s,hy+2.8*s,hz+1.82*s, 0.7*s,0.6*s,0.06, [0.55,0.80,0.95], 0, N);
      tube([hx,hy+3.7*s,hz], [hx,hy+6.2*s,hz], 3.5*s+0.01, 0.15, [0.90,0.76,0.38], 0, 3, N);
    }
    for(let i=0;i<8;i++){ box(0,Y+0.95,-56+i*2.1, 2.5*s,0.16,1.95, WOOD, 3, N); if(i%2 === 0) for(const sx of [-1,1]) tube([sx*1.15,Y-1,-56+i*2.1], [sx*1.15,Y+1.5*s,-56+i*2.1], 0.14, 0.14, dim(WOOD,0.75), 0, 0, N); }
    /* lighthouse on its rock */
    const lx = 66, lz = -46, lb = Y+2.2*s;
    tube([lx,Y-1.5,lz], [lx,lb,lz], 8, 4.4, ROCK, 0, 0, N); push(cyls, lx,Y+0.04,lz, 17.5*s,0.06,17.5*s, 0,0, 1,1,1,0.6, 0, 0, 0, N);
    tube([lx,lb,lz], [lx,lb+14*s,lz], 2.3, 1.6, RED, 0, 5, N);
    push(cyls, lx,lb+14.1*s,lz, 4.6*s,0.3,4.6*s, 0,0, DK[0],DK[1],DK[2],0, 0, 0, 0, N);
    ball([lx,lb+15.2*s,lz], 1.1*s, [1.0,0.95,0.7], 0.6+0.35*Math.sin(time*2.2), 0, N);
    tube([lx,lb+16.2*s,lz], [lx,lb+18.2*s,lz], 1.7*s+0.01, 0.1, RED, 0, 0, N);
    /* small islands all round, each with surf, palms and a rock */
    [[60,36,10],[-66,26,12],[-60,-34,8],[42,72,11],[-30,80,9],[88,-2,7],[-90,60,13],[10,100,10]].forEach((p,i) => {
      push(spheres, p[0],Y-0.3,p[1], p[2]*s,2.0*s,p[2]*0.8*s, i,0, SAND[0],SAND[1],SAND[2],0, 0, 0, 0, N);
      push(cyls, p[0],Y+0.04,p[1], p[2]*2.15*s,0.06,p[2]*1.75*s, i,0, 1,1,1,0.6, 0, 0, 0, N);
      palm(p[0]-p[2]*0.2, Y+1.2*s, p[1], 5+(i%3), i*2.1, s, N); if(i%2 === 0) palm(p[0]+p[2]*0.3, Y+1.0*s, p[1]+p[2]*0.15, 4+(i%2)*1.5, i*0.7+2, s, N);
      ball([p[0]+p[2]*0.45, Y+0.7*s, p[1]-p[2]*0.3], 1.3*s, ROCK, 0, 0, N);
    });
    /* rocks and bobbing buoys near the deck */
    for(let i=0;i<6;i++){ const a = i*1.05+0.4, r = floorHalf+7+(i*5%7), x = Math.cos(a)*r, z = Math.sin(a)*r, q = (1.2+(i%3)*0.6)*s;
      push(spheres, x,Y+0.1,z, q*1.3,q*0.8,q, i,0, ROCK[0],ROCK[1],ROCK[2],0, 0); push(cyls, x,Y+0.04,z, q*3.1,0.05,q*2.5, i,0, 1,1,1,0.6, 0); }
    for(let i=0;i<4;i++){ const a = i*1.57+0.9, r = floorHalf+12, x = Math.cos(a)*r, z = Math.sin(a)*r, by = Y+0.2+Math.sin(time*1.3+i)*0.14;
      ball([x,by,z], 0.6*s, RED, 0, 6); tube([x,by+0.4*s,z], [x+Math.sin(time+i)*0.15,by+2.0*s,z], 0.05, 0.04, WH); ball([x+Math.sin(time+i)*0.15,by+2.0*s,z], 0.14*s, [1.0,0.9,0.3], 0.6); }
    /* sailboats drifting by */
    for(let b=0;b<3;b++){
      const a = time*0.018*(b%2 ? 1 : -1)+b*2.2, rad = 44+b*24, x = Math.cos(a)*rad, z = Math.sin(a)*rad, hd = a+(b%2 ? 0 : Math.PI), by = Y+0.25+Math.sin(time*1.2+b)*0.12;
      const hull = b === 1 ? RED : (b === 2 ? [0.25,0.6,0.9] : WH);
      push(spheres, x,by,z, 1.3*s,1.0*s,3.4*s, hd,0, hull[0],hull[1],hull[2],0, 6, 0, 0, N);
      box(x,by+0.75*s,z, 1.6*s,0.2,4.2*s, WOOD, 3, N, hd);
      tube([x,by+0.8*s,z], [x,by+6.2*s,z], 0.09, 0.06, WOOD, 0, 0, N);
      push(cubes, x+Math.sin(hd)*0.9*s, by+3.6*s, z+Math.cos(hd)*0.9*s, 0.06,4.6*s,2.4*s, hd,0, 1,0.98,0.94,0, 0, 0, 0, N);
      push(cubes, x-Math.sin(hd)*1.3*s, by+2.6*s, z-Math.cos(hd)*1.3*s, 0.06,2.6*s,1.5*s, hd,0, 1,0.86,0.5,0, 0, 0, 0, N);
    }
    /* clouds, and gulls circling overhead */
    for(let i=0;i<10;i++){ const a = i*0.64+time*0.004, rad = 120+(i*37%70); cloud(Math.cos(a)*rad, 36+(i*13%26), Math.sin(a)*rad, 7+(i%3)*3, s, 0.55); }
    for(let i=0;i<7;i++){
      const a = time*0.22+i*0.9, rad = 24+i*4.5, x = Math.cos(a)*rad, z = Math.sin(a)*rad, y = 18+Math.sin(time*0.6+i)*3+i, hd = a+Math.PI/2, fl = Math.sin(time*7+i)*0.55;
      box(x,y,z, 0.16*s,0.14*s,0.5*s, WH, 0, 0, hd);
      for(const w of [-1,1]){ const wy = hd+w*Math.PI/2; push(cubes, x+Math.sin(wy)*0.55*s, y+Math.sin(fl)*0.3*s, z+Math.cos(wy)*0.55*s, 0.3*s,0.04,1.1*s, wy,-fl, 0.96,0.96,0.98,0, 0); }
    }
  },
  function desert(s){
    const Y = -2.3, c = floorHalf-1.6, G = [0.36,0.62,0.36], SAND = [0.93,0.78,0.52];
    for(const sx of [-1,1]) for(const sz of [-1,1]){
      const x = sx*c, z = sz*c, h = 2.8*s;
      tube([x,0,z], [x,h,z], 0.32, 0.28, G, 0, 3); ball([x,h,z], 0.28, G);
      tube([x,h*0.45,z], [x+0.75*sx*s,h*0.45,z], 0.17, 0.17, G); tube([x+0.75*sx*s,h*0.45,z], [x+0.75*sx*s,h*0.85,z], 0.17, 0.15, G, 0, 3);
      tube([x,h*0.6,z], [x,h*0.6,z-0.6*sz*s], 0.15, 0.15, G); tube([x,h*0.6,z-0.6*sz*s], [x,h*0.92,z-0.6*sz*s], 0.15, 0.13, G, 0, 3);
      ball([x,h+0.3*s,z], 0.16*s, [0.98,0.5,0.62]);
    }
    /* dunes rolling away, pyramids with golden caps, an oasis, tents */
    for(let i=0;i<14;i++){ const a = i*0.449+0.2, rad = 38+(i*17%50), q = 12+(i*7%14); push(spheres, Math.cos(a)*rad,Y-1,Math.sin(a)*rad, q*s,(3+(i%4)*1.6)*s,q*0.7*s, a,0, SAND[0]*(0.94+(i%3)*0.03),SAND[1]*(0.94+(i%3)*0.03),SAND[2],0, 0, 0, 0, 0.45); }
    [[66,42,1.0],[-60,54,0.8],[32,-74,1.2]].forEach(p => {
      for(let i=0;i<6;i++){ const w = (32-i*5.6)*p[2], hgt = 4.4*p[2]; push(cubes, p[0], Y-(1-s)*40+hgt*0.5+i*hgt, p[1], w,hgt,w, 0.4,0, 0.88-i*0.02,0.70-i*0.02,0.45,0, 3, 0, 0, 0.6); }
      push(cubes, p[0], Y-(1-s)*40+4.4*p[2]*6.3, p[1], 2.4*p[2],2.6*p[2],2.4*p[2], 0.4,0, 1.0,0.84,0.3,0.3, 4, 0, 0, 0.6);
    });
    const ox = -44, oz = -40;
    push(cyls, ox,Y+0.05,oz, 16*s,0.08,12*s, 0.3,0, 0.25,0.70,0.80,0.25, 0, 0, 0, 0.45);
    for(let i=0;i<5;i++) palm(ox+Math.cos(i*1.3)*7, Y+0.1, oz+Math.sin(i*1.3)*5.5, 5+(i%2)*1.5, i*1.9, s, 0.45);
    for(let i=0;i<3;i++){ const tx = 40+i*7, tz = -30+i*9; tube([tx,Y,tz], [tx,Y+3.4*s,tz], 2.6*s+0.01, 0.1, i%2 ? [0.86,0.36,0.30] : [0.94,0.90,0.80], 0, 5, 0.45); tube([tx,Y+3.4*s,tz], [tx,Y+4.2*s,tz], 0.05, 0.05, DK, 0, 0, 0.45); }
  },
  function space(s){
    /* a ringed planet, a moon, a space station, drifting rocks, and beacons on the corners */
    push(spheres, 70,34,46, 20*s,20*s,20*s, 0.4,0.3, 0.86,0.56,0.40,0, 3, 0, 0, 0.9);
    push(cyls, 70,34,46, 62*s,0.5,62*s, 0.4,0.42, 0.95,0.82,0.62,0.4, 0, 0, 0, 0.9);
    push(spheres, -60,48,-30, 7*s,7*s,7*s, 0,0, 0.72,0.74,0.82,0, 0, 0, 0, 0.9);
    const stx = -40, sty = 26, stz = 50, sr = time*0.15, MET = [0.70,0.74,0.84];
    push(cyls, stx,sty,stz, 22*s,1.6*s,22*s, sr,1.2, MET[0],MET[1],MET[2],0, 4, 0, 0, 0.9);
    push(cyls, stx,sty,stz, 17*s,1.9*s,17*s, sr,1.2, 0.05,0.04,0.12,0, 0, 0, 0, 0.9);
    ball([stx,sty,stz], 3.2*s, MET, 0, 4, 0.9);
    for(const w of [-1,1]){ push(cubes, stx+Math.sin(sr)*8*w*s,sty+Math.cos(1.2)*0,stz+Math.cos(sr)*8*w*s, 0.5*s,0.5*s,10*s, sr,0, MET[0],MET[1],MET[2],0, 4, 0, 0, 0.9);
      push(cubes, stx+Math.sin(sr)*15*w*s,sty,stz+Math.cos(sr)*15*w*s, 6*s,0.15,5*s, sr,0.4, 0.2,0.35,0.85,0.25, 0, 0, 0, 0.9); }
    for(let i=0;i<16;i++){
      const a = i*0.393 + time*0.04*(i%2 ? 1 : -1), rad = 30+(i*5%16), sz = (1.0+(i%4)*0.7)*s;
      push(cubes, Math.cos(a)*rad, -4+(i*7%22)+Math.sin(time*0.3+i), Math.sin(a)*rad, sz,sz*0.8,sz*1.2, time*0.3+i, time*0.21+i*2, 0.30,0.28,0.38,0, 0);
    }
    const c = floorHalf-1.2;
    for(const sx of [-1,1]) for(const sz of [-1,1]){
      const x = sx*c, z = sz*c;
      tube([x,0,z], [x,3.6*s,z], 0.07, 0.04, [0.55,0.58,0.7], 0, 4);
      ball([x,3.6*s+0.1,z], 0.14*s, [1.0,0.25,0.3], 0.5+0.45*Math.sin(time*4+sx+sz*2), 0);
    }
  },
  function ice(s){
    const Y = -2.3, c = floorHalf-1.8;
    for(const sx of [-1,1]) for(const sz of [-1,1]){
      const x = sx*c, z = sz*c, yaw = Math.atan2(-x,-z), fx = Math.sin(yaw), fz = Math.cos(yaw);
      ball([x,0.5*s,z], 0.58*s, WH); ball([x,1.3*s,z], 0.42*s, WH); ball([x,1.92*s,z], 0.3*s, WH);
      tube([x+fx*0.28*s,1.92*s,z+fz*0.28*s], [x+fx*0.62*s,1.9*s,z+fz*0.62*s], 0.06*s+0.001, 0.005, [1.0,0.55,0.2]);
      push(cyls, x,2.2*s,z, 0.5*s,0.03,0.5*s, 0,0, DK[0],DK[1],DK[2],0, 0); tube([x,2.2*s,z], [x,2.5*s,z], 0.16*s+0.001, 0.17*s+0.001, DK);
      ball([x+fx*0.25*s-fz*0.1*s,2.02*s,z+fz*0.25*s+fx*0.1*s], 0.035*s, DK); ball([x+fx*0.25*s+fz*0.1*s,2.02*s,z+fz*0.25*s-fx*0.1*s], 0.035*s, DK);
      tube([x,1.6*s,z], [x,1.75*s,z], 0.36*s+0.001, 0.36*s+0.001, RED);
    }
    /* icebergs, snowy hills with pines, an igloo, penguins on the ice, falling snow */
    for(let i=0;i<10;i++){ const a = i*0.628+0.2, rad = floorHalf+9+(i*7%9), x = Math.cos(a)*rad, z = Math.sin(a)*rad; tube([x,Y-1,z], [x,Y+(6+(i*5%7))*s,z], 3.2, 0.3, [0.78,0.92,1.0], 0, 6); }
    for(let i=0;i<7;i++){ const a = i*0.9+0.5, rad = 62+(i*13%30), x = Math.cos(a)*rad, z = Math.sin(a)*rad, q = 18+(i%3)*6;
      push(spheres, x,Y,z, q*s,(7+(i%2)*3)*s,q*0.8*s, a,0, 0.95,0.97,1.0,0, 0, 0, 0, 0.5);
      for(let k=0;k<4;k++) pine(x+Math.cos(k*1.7+i)*q*0.45, Y+(4+(i%2)*2)*s, z+Math.sin(k*1.7+i)*q*0.35, 6+(k%2)*2, s, 0.5); }
    const ix = floorHalf+14, iz = -8;
    push(cyls, ix,Y+0.1,iz, 13*s,0.3,10*s, 0.5,0, 0.92,0.96,1.0,0, 0);
    push(domes, ix,Y+0.2,iz, 3.2*s,3.2*s,3.2*s, 0,0, 0.94,0.97,1.0,0, 3);
    box(ix-2.9*s,Y+0.9*s,iz, 1.6*s,1.5*s,1.5*s, [0.9,0.95,1.0], 3); box(ix-3.72*s,Y+0.75*s,iz, 0.06,1.1*s,0.9*s, [0.15,0.2,0.35]);
    for(let i=0;i<5;i++){
      const px = -floorHalf-10+(i%2)*3, pz = -9+i*4.5, wob = Math.sin(time*3+i)*0.12, py = Y+0.3;
      push(cyls, px,Y+0.1,pz, 4*s,0.25,3.4*s, i,0, 0.92,0.96,1.0,0, 0);
      push(spheres, px,py+0.75*s,pz, 0.42*s,0.75*s,0.4*s, wob,0, 0.12,0.12,0.18,0, 6); push(spheres, px+0.2*s,py+0.7*s,pz, 0.3*s,0.56*s,0.3*s, wob,0, 0.97,0.97,0.95,0, 0);
      ball([px+0.08*s,py+1.55*s,pz], 0.3*s, [0.12,0.12,0.18], 0, 6); tube([px+0.3*s,py+1.52*s,pz], [px+0.6*s,py+1.46*s,pz], 0.09*s+0.001, 0.01, [1.0,0.62,0.15]);
      ball([px+0.28*s,py+1.65*s,pz+0.13*s], 0.045*s, WH); ball([px+0.28*s,py+1.65*s,pz-0.13*s], 0.045*s, WH);
      for(const w of [-1,1]) push(cubes, px,py+0.85*s,pz+0.42*w*s, 0.2*s,0.6*s,0.06, wob,0.4*w+wob*w, 0.12,0.12,0.18,0, 0);
      tube([px+0.1*s,py,pz+0.15*s], [px+0.4*s,py,pz+0.2*s], 0.1*s+0.001, 0.07*s+0.001, [1.0,0.62,0.15]); tube([px+0.1*s,py,pz-0.15*s], [px+0.4*s,py,pz-0.2*s], 0.1*s+0.001, 0.07*s+0.001, [1.0,0.62,0.15]);
    }
    for(let i=0;i<80;i++){
      const x = ((i*37.7)%60)-30 + Math.sin(time*0.7+i)*0.8, z = ((i*91.3)%60)-30, y = 22 - ((time*2.4 + i*1.9) % 25);
      push(spheres, x,y,z, 0.06*s,0.06*s,0.06*s, 0,0, 1,1,1,0.9, 0);
    }
  },
  function lava(s){
    const Y = -2.3, RK = [0.22,0.16,0.18];
    for(let i=0;i<10;i++){
      const a = i*0.628+0.3, rad = floorHalf+8+(i*5%10), x = Math.cos(a)*rad, z = Math.sin(a)*rad;
      tube([x,Y-2,z], [x,Y+(8+(i*3%9))*s,z], 3.4, 0.25, RK, 0, 3);
    }
    /* a volcano spilling lava, burnt trees, floating crusts, embers */
    const vx = 20, vz = -84, vt = Y+44*s;
    tube([vx,Y-1,vz], [vx,vt,vz], 46, 9, [0.26,0.18,0.19], 0, 3, 0.5);
    ball([vx,vt-1,vz], 8*s, [1.0,0.5,0.12], 0.9, 0, 0.5);
    for(let i=0;i<4;i++){ const a = i*1.4+0.6; tube([vx+Math.cos(a)*7,vt-1,vz+Math.sin(a)*7], [vx+Math.cos(a)*34,Y+4,vz+Math.sin(a)*34], 1.6*s+0.01, 2.6*s+0.01, [1.0,0.42,0.08], 0.85, 0, 0.5); }
    for(let i=0;i<7;i++){ const q = (time*1.2+i*2.7)%20, r = (3+q*0.4)*s; push(spheres, vx+Math.sin(i*2.1)*q*0.3, vt+3+q, vz+q*0.3, r,r*0.8,r, 0,0, 0.30,0.24,0.26,0.35, 0, 0, 0, 0.5); }
    for(let i=0;i<8;i++){ const a = i*0.785+0.1, rad = floorHalf+16+(i*7%12), x = Math.cos(a)*rad, z = Math.sin(a)*rad;
      push(cyls, x,Y+0.12,z, (5+(i%3)*2)*s,0.3,(4+(i%2)*2)*s, a,0, RK[0],RK[1],RK[2],0, 0);
      if(i%2){ tube([x,Y+0.2,z], [x+0.3,Y+3.2*s,z], 0.2*s+0.01, 0.1*s+0.01, [0.14,0.10,0.11]); tube([x+0.2,Y+2.0*s,z], [x+1.2*s,Y+2.9*s,z+0.3], 0.09, 0.03, [0.14,0.10,0.11]); tube([x+0.25,Y+2.5*s,z], [x-0.8*s,Y+3.4*s,z-0.4], 0.08, 0.03, [0.14,0.10,0.11]); } }
    for(let i=0;i<44;i++){
      const x = ((i*53.1)%56)-28, z = ((i*29.7)%56)-28, y = -3 + ((time*3.0 + i*2.3) % 24), q = 0.09*s;
      push(cubes, x+Math.sin(time+i)*0.6,y,z, q,q,q, time+i, time*1.3+i, 1.0,0.6,0.15,0.9, 0);
    }
  }
];

function buildWorld(){
  const A = THEMES[th.a], B = THEMES[th.b], t = th.w, half = floorHalf, kf = half/22;
  const wSpace = (th.a === 2 ? 1-t : 0) + (th.b === 2 ? t : 0), land = th.a === 2 && th.b === 2 ? 0 : 1-wSpace;
  const seaY = lerp(SEA[th.a], SEA[th.b], t), side = mixc(A.side, B.side, t), dark = dim(side, 0.7);

  /* the sea (or dunes, ice, lava) all the way to the horizon */
  push(cubes, 0,seaY-0.5,0, 900,1,900, 0,0, 0.2,0.5,0.6,0, 7);

  /* the deck: top painted by the floor shader, fascia boards round the rim, a frame underneath */
  push(cubes, 0,-0.3,0, half*2,0.6,half*2, 0,0, side[0],side[1],side[2],0, 1);
  box(0,-0.74,0, half*2-1.0,0.28,half*2-1.0, dark);
  for(const q of [-1,1]){ box(0,-0.34,q*(half+0.07), half*2+0.28,0.74,0.14, dark, 3); box(q*(half+0.07),-0.34,0, 0.14,0.74,half*2+0.28, dark, 3); }
  for(let i=-2;i<=2;i++){ box(i*half*0.4,-0.98,0, 0.34,0.26,half*2-1.4, dark); box(0,-1.02,i*half*0.4, half*2-1.4,0.2,0.3, dark); }
  if(land > 0.02){
    /* stilts into the water with weed at the waterline, braces between them, life rings, a ladder */
    const g = half-1.3, WET = [0.22,0.34,0.26];
    for(const gx of [-1,0,1]) for(const gz of [-1,0,1]){
      if(!gx && !gz) continue;
      const x = gx*g, z = gz*g;
      tube([x,-0.7,z], [x,seaY-1.4,z], 0.42*land, 0.5*land, dark, 0, 3);
      tube([x,seaY+0.5,z], [x,seaY-0.3,z], 0.50*land, 0.58*land, WET);
      tube([x,-1.25,z], [x,-1.4,z], 0.5*land, 0.5*land, DK);
    }
    for(const q of [-1,1]) for(const w of [-1,1]){
      tube([q*g,-0.9,w*g], [q*g,seaY+0.3,0], 0.11*land, 0.11*land, dark); tube([q*g,-0.9,0], [q*g,seaY+0.3,w*g], 0.11*land, 0.11*land, dark);
      tube([w*g,-0.9,q*g], [0,seaY+0.3,q*g], 0.11*land, 0.11*land, dark); tube([0,-0.9,q*g], [w*g,seaY+0.3,q*g], 0.11*land, 0.11*land, dark);
    }
    for(const q of [-1,1]){
      tube([half*0.45,-0.75,q*(half+0.12)], [half*0.45,-0.75,q*(half+0.3)], 0.42*land, 0.42*land, WH); tube([half*0.45,-0.75,q*(half+0.3)], [half*0.45,-0.75,q*(half+0.31)], 0.2*land, 0.2*land, DK);
      tube([q*(half+0.12),-0.75,-half*0.45], [q*(half+0.3),-0.75,-half*0.45], 0.42*land, 0.42*land, RED); tube([q*(half+0.3),-0.75,-half*0.45], [q*(half+0.31),-0.75,-half*0.45], 0.2*land, 0.2*land, DK);
    }
    for(const q of [-0.35,0.35]) tube([half+0.22,0.5*land,q-half*0.2], [half+0.22,seaY-0.4,q-half*0.2], 0.06*land, 0.06*land, DK);
    for(let i=0;i<7;i++) tube([half+0.22,0.2-i*0.42,-0.35-half*0.2], [half+0.22,0.2-i*0.42,0.35-half*0.2], 0.045*land, 0.045*land, WH);
  }
  if(wSpace > 0.02){
    /* in space the deck rides a chunk of rock with a crystal underneath */
    const steps = [[38,2.2,-2.3,0.92],[30,2.6,-4.7,0.80],[20,3.0,-7.5,0.68],[9,3.4,-10.7,0.58]];
    for(const st of steps) push(cubes, 0,st[2],0, st[0]*kf*wSpace,st[1],st[0]*kf*wSpace, 0,0, side[0]*st[3]+0.08,side[1]*st[3]+0.08,side[2]*st[3]+0.12,0, 3);
    tube([0,-12.4,0], [0,-12.4-6*wSpace,0], 2.4*kf*wSpace, 0.06, mixc(A.pal[0], B.pal[0], t), 0, 6);
  }

  /* cover blocks: body, cap, plinth, corner posts; tall ones are totems with faces; low ones carry a plant */
  for(let i=1;i<NBOX;i++){
    const b = boxes[i], k = b.col; if(b.y1 < 0.05) continue;
    const lite = [Math.min(1,k[0]*1.08+0.04), Math.min(1,k[1]*1.08+0.04), Math.min(1,k[2]*1.08+0.04)], dk = [k[0]*0.72,k[1]*0.68,k[2]*0.78];
    push(cubes, b.cx,b.cy,b.cz, b.sx,b.sy,b.sz, 0,0, k[0],k[1],k[2],0, 3);
    box(b.cx,b.y1-0.07,b.cz, b.sx+0.2,0.14,b.sz+0.2, lite);
    if(b.y0 < 0.3) box(b.cx,b.y0+0.09,b.cz, b.sx+0.18,0.18,b.sz+0.18, dk);
    else { box(b.cx,b.y0+0.05,b.cz, b.sx*0.6,0.2,b.sz*0.6, dk); tube([b.cx,b.y0,b.cz], [b.cx,b.y0-0.5,b.cz], Math.min(b.sx,b.sz)*0.22, 0.05, lite, 0.4); }
    if(b.sy > 0.5) for(const qx of [-1,1]) for(const qz of [-1,1]) box(b.cx+qx*(b.sx/2-0.03), b.cy, b.cz+qz*(b.sz/2-0.03), 0.16,b.sy-0.02,0.16, dk);
    if(b.sy > 4){
      tube([b.cx,b.y1,b.cz], [b.cx,b.y1+0.25,b.cz], 0.22, 0.1, DK); ball([b.cx,b.y1+0.25+b.sx*0.2,b.cz], b.sx*0.2, mixc(A.pal[2], B.pal[2], t), 0, 6);
      for(const f of [[1,0],[-1,0],[0,1],[0,-1]]){
        const fx = b.cx+f[0]*(b.sx/2+0.01), fz = b.cz+f[1]*(b.sz/2+0.01), px = f[1], pz = f[0], ey = b.y0+b.sy*0.72, w = Math.min(b.sx,b.sz);
        for(const q of [-1,1]){ ball([fx+px*q*w*0.22, ey, fz+pz*q*w*0.22], w*0.13, WH); ball([fx+px*q*w*0.22+f[0]*w*0.09, ey, fz+pz*q*w*0.22+f[1]*w*0.09], w*0.06, DK); }
        push(cubes, fx,ey+w*0.2,fz, f[0] ? 0.08 : w*0.7, 0.1, f[0] ? w*0.7 : 0.08, 0,0, dk[0],dk[1],dk[2],0, 0);
        push(cubes, fx,ey-w*0.36,fz, f[0] ? 0.08 : w*0.5, w*0.16, f[0] ? w*0.5 : 0.08, 0,0, DK[0],DK[1],DK[2],0, 0);
        for(let q=-1;q<=1;q++) push(cubes, fx+px*q*w*0.15+f[0]*0.03,ey-w*0.31,fz+pz*q*w*0.15+f[1]*0.03, f[0] ? 0.05 : w*0.1, w*0.07, f[0] ? w*0.1 : 0.05, 0,0, WH[0],WH[1],WH[2],0, 0);
      }
    } else if(b.y0 < 0.3 && b.sy < 1.8 && b.sy > 0.5 && i%2 === 0 && land > 0.5){
      const px = b.cx+b.sx*0.3, pz = b.cz-b.sz*0.3, py = b.y1;
      tube([px,py,pz], [px,py+0.32,pz], 0.2, 0.26, [0.80,0.42,0.30]);
      for(let q=0;q<5;q++){ const a = q*1.257+i; push(cubes, px+Math.sin(a)*0.3, py+0.62, pz+Math.cos(a)*0.3, 0.2,0.03,0.72, a,-0.7, 0.30,0.66,0.34,0, 0); }
    }
  }
  if(th.a === th.b || t >= 1) PROPS[th.b](1);
  else { if(t < 0.98) PROPS[th.a](1-t); if(t > 0.02) PROPS[th.b](t); }

  /* the referee: a huge eye in the sky that watches the camera and blinks */
  { const ex = 0, ey = 58, ez = -120, dx = cam.x-ex, dy = cam.y-ey, dz = cam.z-ez, R = 20;
    const ic = mixc(A.pal[4], B.pal[4], t);
    const yaw = Math.atan2(dx,dz), pit = -Math.atan2(dy, Math.hypot(dx,dz));
    const bp = (time*0.11) % 1, blink = bp < 0.03 ? Math.sin(bp/0.03*Math.PI) : 0;
    push(spheres, ex,ey,ez, R,R,R, yaw,pit, ic[0],ic[1],ic[2],0, 2, 0, 0.24+0.04*Math.sin(time*0.8), 0.75);
    push(domes, ex,ey,ez, R*1.04,R*1.04,R*1.04, yaw, pit-0.7*(1-blink)+0.12*blink, 0.86,0.60,0.70,0, 0, 0, 0, 0.75);
    push(domes, ex,ey,ez, R*1.04,R*1.04,R*1.04, yaw, pit+Math.PI+0.95*(1-blink)+0.2*blink, 0.80,0.54,0.66,0, 0, 0, 0, 0.75); }

  for(const e of ents){
    if(e === player){
      if(!started) drawChar(e);
      else if(!e.dead){ castOnly = true; drawChar(e); castOnly = false; }   /* your own body only casts its shadow */
      continue;
    }
    if(e.dead || (e.spawnT > 0 && Math.sin(time*30) > 0)) continue;
    drawChar(e);
  }
  /* your own nerve hook, from your hand to the wall */
  if(started && player.hook && !player.dead){
    const o = [cam.x+cam.r[0]*0.25-cam.u[0]*0.22+cam.f[0]*0.6, cam.y+cam.r[1]*0.25-cam.u[1]*0.22+cam.f[1]*0.6, cam.z+cam.r[2]*0.25-cam.u[2]*0.22+cam.f[2]*0.6];
    tube(o, [player.hook.x,player.hook.y,player.hook.z], 0.025, 0.02, [0.96,0.52,0.62], 0.3, 0);
  }
  /* whirlpools and whoopee mines */
  for(const z of zonesAll){
    if(z.gone) continue;
    if(z.type === 'vortex'){
      const q = 0.7+0.15*Math.sin(time*9);
      push(spheres, z.x,z.y,z.z, q,q,q, 0,0, 0.30,0.16,0.50,0.2, 6, 0.2);
      for(let i=0;i<10;i++){ const a = time*5+i*0.628, r = 1.2+(i%3)*0.9; ball([z.x+Math.cos(a)*r, z.y+Math.sin(a*1.3)*0.5, z.z+Math.sin(a)*r], 0.11, [0.62,0.45,0.95], 0.7); }
    } else {
      const col = LOOKS[z.owner.look].coat, puff = 1+0.06*Math.sin(time*4+z.x);
      push(spheres, z.x,z.y+0.05,z.z, 0.46*puff,0.13*puff,0.46*puff, 0,0, 1.0,0.56,0.70,0, 6);
      tube([z.x+0.4,z.y+0.06,z.z], [z.x+0.66,z.y+0.06,z.z], 0.07, 0.045, [0.96,0.46,0.62], 0, 6);
      ball([z.x,z.y+0.2,z.z], 0.07, col, 0.5);
    }
  }
  for(const s of shots){
    const L = LOOKS[s.owner.look].coat, sp = Math.hypot(s.vx,s.vy,s.vz)||1, r = Math.min(1,L[0]*0.6+0.4), g = Math.min(1,L[1]*0.6+0.4), b = Math.min(1,L[2]*0.6+0.4);
    const shape = WEAPONS[s.w].shape;
    if(shape === 'disc'){
      push(cyls, s.x,s.y,s.z, s.r*2.2,0.05,s.r*2.2, time*20,0.25, 0.98,0.82,0.30,0.25, 4);
      ball([s.x,s.y,s.z], s.r*0.3, [r,g,b], 0.8);
    } else if(shape === 'tri'){
      const q = s.r*1.5, a0 = time*6;
      for(let k=0;k<3;k++){ const a = a0+k*2.094, a2 = a0+(k+1)*2.094; tube([s.x+Math.cos(a)*q, s.y+Math.sin(a)*q, s.z], [s.x+Math.cos(a2)*q, s.y+Math.sin(a2)*q, s.z], 0.035, 0.035, [0.9,0.92,0.98], 0.6, 4); }
      ball([s.x,s.y,s.z], s.r*0.4, [r,g,b], 0.8);
    } else {
      push(spheres, s.x,s.y,s.z, s.r,s.r,s.r, 0,0, r,g,b,0.8, 0, 0.18);
      for(let k=1;k<=3;k++){ const q = s.r*(1-k*0.22); push(spheres, s.x-s.vx/sp*k*s.r*1.5, s.y-s.vy/sp*k*s.r*1.5, s.z-s.vz/sp*k*s.r*1.5, q,q,q, 0,0, r,g,b,0.8, 0); }
    }
  }
  for(const p of parts){ const q = p.size*Math.min(1, p.life/p.max*2.5); push(cubes, p.x,p.y,p.z, q,q,q, p.rot+p.life*3, p.rot*2+p.life*2, p.r,p.g,p.b,0.6, 0); }
}

/* your own weapon, gloved hand and sleeve, built in camera space (x right, y up, -z forward) */
function buildGun(){
  const P = player, pi = Math.min(1, P.infl), rc = P.recoil, id = WEAPONS[P.weapon].id;
  const bob = Math.sin(P.walk)*0.012*P.moveAmt, sway = Math.cos(P.walk*0.5)*0.008*P.moveAmt;
  const jx = P.dashing ? Math.sin(time*70)*0.006 : 0;
  const dl = Math.hypot(0.07,0.05,1), d = [-0.07/dl, 0.05/dl, -1/dl];
  const sc = id === 'tuba' ? 0.58 : id === 'mortar' ? 0.8 : id === 'accordion' ? 0.7 : id === 'vuvu' ? 0.82 : id === 'whistle' ? 0.95 : 0.9;
  const kick = id === 'tuba' || id === 'mortar' ? 0.1 : id === 'kazoo' || id === 'accordion' ? 0.02 : 0.06;
  const A = [0.27+jx+sway, -0.27+bob-pi*0.03, -0.36+rc*kick];
  const caps = drawWeapon(P.weapon, A, d, sc, 1+0.55*rc, rc);
  const mid = caps[1], palm = [mid[0]+0.05, mid[1]-0.105, mid[2]+0.005];
  push(spheres, palm[0],palm[1],palm[2], 0.05,0.062,0.085, 0,0, WH[0],WH[1],WH[2],0, 0);
  for(let i=0;i<3;i++){
    const cp = caps[i], kn = [cp[0]+0.05, cp[1]-0.03, cp[2]], tip = [cp[0]+0.004, cp[1]+0.012, cp[2]];
    tube([palm[0], palm[1]+0.03, cp[2]], kn, 0.017, 0.015, WH); ball(kn, 0.0165, WH);
    tube(kn, tip, 0.015, 0.013, WH); ball(tip, 0.0135, WH);
  }
  tube([palm[0]-0.02, palm[1]+0.01, palm[2]+0.03], [palm[0]-0.075, palm[1]+0.035, palm[2]+0.01], 0.017, 0.014, WH);
  const wrist = [palm[0]+0.03, palm[1]-0.055, palm[2]+0.06], elbow = [0.50, -0.56, 0.02];
  const wl = Math.hypot(elbow[0]-wrist[0], elbow[1]-wrist[1], elbow[2]-wrist[2]);
  const cuff = [wrist[0]+(elbow[0]-wrist[0])/wl*0.05, wrist[1]+(elbow[1]-wrist[1])/wl*0.05, wrist[2]+(elbow[2]-wrist[2])/wl*0.05];
  tube(wrist, cuff, 0.058, 0.062, WH);
  ball([cuff[0]-0.045, cuff[1]+0.03, cuff[2]-0.02], 0.012, C.brass, 0, 4);
  tube(cuff, elbow, 0.056, 0.085, LOOKS[P.look].coat);
}

function render(){
  const w = Math.max(1, Math.floor(canvas.clientWidth*Math.min(devicePixelRatio||1, 1.5))), h = Math.max(1, Math.floor(canvas.clientHeight*Math.min(devicePixelRatio||1, 1.5)));
  if(canvas.width !== w || canvas.height !== h){ canvas.width = w; canvas.height = h; }

  const P = player, pi = Math.min(1, P.infl), sk = reduceMotion ? 0.25 : 1;
  if(!started){
    const a = time*0.14, rad = floorHalf+11; const ex = Math.sin(a)*rad, ez = Math.cos(a)*rad, ey = 9;
    setCamera(ex,ey,ez, Math.atan2(-ex,-ez), Math.atan2(2-ey, rad), 0, 62);
  } else {
    const hc = headC(P), sh = shake*shake*sk;
    const roll = -(P.strafeIn||0)*0.018 + sh*Math.sin(time*47)*0.05 + Math.sin(time*1.3)*0.035*pi*sk;
    setCamera(hc.x + sh*Math.sin(time*53)*0.12, hc.y + sh*Math.sin(time*61)*0.12, hc.z, P.yaw + sh*Math.sin(time*41)*0.02, P.pitch, roll, 70 + 24*pi + fovPunch*2);
  }

  clearBatches(); buildWorld(); upload();
  const A = THEMES[th.a], B = THEMES[th.b], t = th.w;
  const fog = mixc(A.fog, B.fog, t), lit = mixc(A.lit, B.lit, t), shade = mixc(A.shade, B.shade, t), fogD = lerp(A.fogD, B.fogD, t);

  /* 1. shadows, seen from the sun */
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFBO); gl.viewport(0, 0, SHADOW, SHADOW); gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(shadowProg.p);
  gl.uniformMatrix4fv(shadowProg.u.uLightVP, false, LIGHT_VP); gl.uniform1f(shadowProg.u.uTime, time);
  gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3.0);
  drawPass(shadowProg);
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);

  /* 2. sky: the old world's sky fades into the new one */
  gl.disable(gl.DEPTH_TEST); gl.useProgram(skyProg.p);
  gl.uniform3fv(skyProg.u.uR, cam.r); gl.uniform3fv(skyProg.u.uU, cam.u); gl.uniform3fv(skyProg.u.uF, cam.f);
  gl.uniform1f(skyProg.u.uTan, cam.tan); gl.uniform1f(skyProg.u.uAspect, cam.asp); gl.uniform1f(skyProg.u.uTime, time);
  gl.uniform1i(skyProg.u.uThA, th.a); gl.uniform1i(skyProg.u.uThB, th.b); gl.uniform1f(skyProg.u.uThMix, t);
  gl.bindVertexArray(skyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);

  /* 3. the world, lit and shadowed, then its ink outline */
  const paint = (vp, cx, cy, cz, fogAmt, shadowOn) => {
    const u = mainProg.u;
    gl.useProgram(mainProg.p);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniformMatrix4fv(u.uLightVP, false, LIGHT_VP);
    gl.uniform1f(u.uTime, time); gl.uniform3f(u.uCam, cx, cy, cz); gl.uniform3f(u.uFog, fog[0], fog[1], fog[2]);
    gl.uniform1f(u.uFogAmt, fogAmt); gl.uniform1f(u.uFogD, fogD); gl.uniform1f(u.uHue, 0); gl.uniform1f(u.uShadowOn, shadowOn);
    gl.uniform1i(u.uThA, th.a); gl.uniform1i(u.uThB, th.b); gl.uniform1f(u.uThMix, t);
    gl.uniform3f(u.uLit, lit[0], lit[1], lit[2]); gl.uniform3f(u.uShade, shade[0], shade[1], shade[2]);
    gl.uniform3f(u.uFloorA, A.floor[0], A.floor[1], A.floor[2]); gl.uniform3f(u.uFloorB, B.floor[0], B.floor[1], B.floor[2]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.uniform1i(u.uShadowMap, 0);
    drawPass(mainProg);
    const v = outProg.u;
    gl.cullFace(gl.FRONT); gl.useProgram(outProg.p);
    gl.uniformMatrix4fv(v.uVP, false, vp); gl.uniform1f(v.uTime, time); gl.uniform3f(v.uCam, cx, cy, cz);
    gl.uniform3f(v.uFog, fog[0], fog[1], fog[2]); gl.uniform1f(v.uFogAmt, fogAmt); gl.uniform1f(v.uFogD, fogD); gl.uniform1f(v.uHue, 0);
    drawPass(outProg);
    gl.cullFace(gl.BACK);
  };
  paint(cam.vp, cam.x, cam.y, cam.z, 1, 1);

  /* 4. the weapon in your hand */
  if(started && !player.dead){
    clearBatches(); buildGun(); upload();
    gl.clear(gl.DEPTH_BUFFER_BIT);
    paint(persp(55*Math.PI/180, cam.asp, 0.03, 10), 0, 0, 0, 0, 0);
  }
}

