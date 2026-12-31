/* Every mesh instance carries: model matrix, colour (a = glow; -1 = casts a shadow but is not drawn),
   and params (x material, y wobble, z pupil size or cylinder taper, w fog resistance). */
const GLSL_HEAD = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec3 aOut;
layout(location=3) in mat4 aModel;
layout(location=7) in vec4 aColor;
layout(location=8) in vec4 aParam;
uniform float uTime;
uniform float uTaper;
vec3 localPos(){
  vec3 p = aPos;
  if(uTaper > 0.5) p.xz *= 1.0 + aParam.z*(aPos.y+0.5);
  p += aNor * aParam.y * sin(uTime*5.0 + aPos.y*5.0 + aPos.x*4.0 + aModel[3].x);
  return p;
}
`;
const VS = GLSL_HEAD + `
uniform mat4 uVP;
uniform mat4 uLightVP;
out vec3 vN; out vec3 vW; out vec3 vL; out vec4 vColor; out vec4 vParam; out vec4 vShadow;
void main(){
  if(aColor.a < -0.5){ gl_Position = vec4(2.0,2.0,2.0,1.0); return; }
  vec4 wp = aModel * vec4(localPos(),1.0);
  vec3 c0 = aModel[0].xyz, c1 = aModel[1].xyz, c2 = aModel[2].xyz;
  vec3 n = c0*(aNor.x/max(dot(c0,c0),1e-9)) + c1*(aNor.y/max(dot(c1,c1),1e-9)) + c2*(aNor.z/max(dot(c2,c2),1e-9));
  vN = n; vW = wp.xyz; vL = aPos; vColor = aColor; vParam = aParam;
  vShadow = uLightVP * vec4(wp.xyz + normalize(n)*0.06, 1.0);
  gl_Position = uVP * wp;
}`;
const FS = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vN; in vec3 vW; in vec3 vL; in vec4 vColor; in vec4 vParam; in vec4 vShadow;
uniform vec3 uCam; uniform vec3 uFog; uniform float uFogAmt; uniform float uHue; uniform float uShadowOn;
uniform sampler2DShadow uShadowMap;
uniform int uThA; uniform int uThB; uniform float uThMix; uniform float uTime; uniform float uFogD;
uniform vec3 uLit; uniform vec3 uShade; uniform vec3 uFloorA; uniform vec3 uFloorB;
out vec4 o;
vec3 hueShift(vec3 c, float h){
  const vec3 k = vec3(0.57735);
  float ca = cos(h), sa = sin(h);
  return c*ca + cross(k,c)*sa + k*dot(k,c)*(1.0-ca);
}
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
/* the floor of each world: 0 candy tiles, 1 sand, 2 space panels, 3 ice, 4 lava rock */
vec3 floorTex(int th, vec3 base, vec3 W, float dist, out float glow){
  glow = 0.0;
  float far = smoothstep(16.0,46.0,dist);
  if(th==0){
    /* planks: staggered boards, grain, dark gaps, two nails at each joint */
    float bw = 0.7, row = floor(W.z/bw), bx = (W.x + hash(vec2(row,3.0))*3.0)/3.0, board = floor(bx);
    float fz = fract(W.z/bw), fx = fract(bx);
    vec3 wood = base*(0.84+0.30*hash(vec2(board,row)));
    wood *= 0.96+0.06*sin(W.x*9.0+hash(vec2(row,board))*20.0+sin(W.z*14.0)*0.6);
    float gap = min(fz,1.0-fz)*bw, joint = min(fx,1.0-fx)*3.0;
    wood *= mix(mix(0.5,1.0,min(smoothstep(0.0,0.03,gap), smoothstep(0.0,0.03,joint))), 0.95, far);
    float nail = (1.0-smoothstep(0.02,0.035,length(vec2(joint-0.12, (abs(fz-0.5)-0.25)*bw))))*(1.0-far);
    return mix(wood, vec3(0.24,0.2,0.2), nail*0.8);
  } else if(th==1){
    float r = sin(W.x*1.4 + sin(W.z*0.8)*1.6 + sin(W.z*0.23)*3.0)*0.5+0.5;
    vec3 c = mix(base*0.90, base*1.07, r);
    return c*mix(0.94+0.12*hash(floor(W.xz*4.0)), 1.0, far);
  } else if(th==2){
    vec2 q = W.xz/2.0; vec2 g = floor(q), f = fract(q);
    float edge = min(min(f.x,1.0-f.x),min(f.y,1.0-f.y));
    glow = (1.0-smoothstep(0.0,0.05,edge))*mix(1.0,0.4,far)*(0.65+0.35*sin(uTime*2.0+g.x*0.7+g.y*1.3));
    return base*(0.8+0.4*hash(g));
  } else if(th==3){
    float n1 = sin(W.x*0.9+sin(W.z*1.7)*2.0), n2 = sin(W.z*1.1+sin(W.x*1.3)*2.2);
    float crack = (1.0-smoothstep(0.0,0.06,abs(n1)))+(1.0-smoothstep(0.0,0.05,abs(n2)));
    vec3 c = mix(base, vec3(0.94,0.98,1.0), 0.5+0.5*sin(W.x*0.3+W.z*0.4));
    return mix(c, vec3(0.42,0.64,0.86), clamp(crack,0.0,1.0)*(1.0-far)*0.8);
  }
  vec2 q = W.xz/3.0 + vec2(sin(W.z*0.5)*0.25, sin(W.x*0.45)*0.25); vec2 g = floor(q), f = fract(q);
  float edge = min(min(f.x,1.0-f.x),min(f.y,1.0-f.y));
  glow = (1.0-smoothstep(0.0,0.10,edge))*(0.7+0.3*sin(uTime*1.7+hash(g)*6.0));
  return base*(0.8+0.5*hash(g));
}
vec3 glowCol(int th){ return th==2 ? vec3(0.25,0.9,1.0) : vec3(1.0,0.45,0.1); }
vec3 seaTex(int th, vec3 W, float dist, out float glow, out vec3 nrm, out float gloss){
  glow = 0.0; nrm = vec3(0.0,1.0,0.0); gloss = 0.0;
  vec2 p = W.xz; float t = uTime;
  if(th==0){
    float a1 = p.x*0.35 + t*0.9 + sin(p.y*0.2)*1.5, a2 = p.y*0.5 - t*1.1 + p.x*0.15, a3 = (p.x+p.y)*0.9 + t*1.7;
    float hgt = sin(a1)*0.5 + sin(a2)*0.35 + sin(a3)*0.15;
    float dx = cos(a1)*0.175 + cos(a2)*0.0525 + cos(a3)*0.135, dz = cos(a2)*0.175 + cos(a3)*0.135;
    nrm = normalize(vec3(-dx*0.7, 1.0, -dz*0.7));
    vec3 c = mix(vec3(0.30,0.88,0.82), vec3(0.06,0.40,0.68), smoothstep(22.0, 100.0, length(p)));
    c += 0.05*hgt;
    float foam = smoothstep(0.88,1.0, sin(p.x*0.8+sin(p.y*0.6+t*0.5)*2.0+t*0.4)*sin(p.y*0.7-t*0.3+sin(p.x*0.3)*1.5));
    gloss = 1.0;
    return mix(c, vec3(1.0), foam*0.4*(1.0-smoothstep(40.0,130.0,dist)));
  } else if(th==1){
    float d1 = sin(p.x*0.11+sin(p.y*0.07)*2.2)*0.5+0.5, d2 = sin(p.y*0.19+sin(p.x*0.05)*3.0)*0.5+0.5;
    vec3 c = mix(vec3(0.80,0.62,0.38), vec3(0.98,0.84,0.58), d1*0.65+d2*0.35);
    float rip = sin(p.x*2.2+sin(p.y*1.1)*1.4+sin(p.y*0.3)*3.0)*0.5+0.5;
    return c*(0.94+0.08*rip*(1.0-smoothstep(20.0,70.0,dist)));
  } else if(th==2){
    return vec3(0.02,0.02,0.06);
  } else if(th==3){
    vec2 q = p/7.0 + vec2(sin(p.y*0.21)*0.3, sin(p.x*0.19)*0.3); vec2 g = floor(q), f = fract(q);
    float edge = min(min(f.x,1.0-f.x),min(f.y,1.0-f.y));
    gloss = 0.5;
    return mix(vec3(0.10,0.30,0.52), vec3(0.84,0.93,0.99)*(0.93+0.1*hash(g)), smoothstep(0.03,0.07,edge));
  }
  vec2 q = p/6.0 + vec2(sin(p.y*0.3+t*0.15)*0.4, sin(p.x*0.27-t*0.12)*0.4); vec2 g = floor(q), f = fract(q);
  float edge = min(min(f.x,1.0-f.x),min(f.y,1.0-f.y));
  glow = (1.0-smoothstep(0.0,0.2,edge))*(0.8+0.2*sin(t*1.3+hash(g)*6.0)) + 0.22;
  return vec3(0.20,0.10,0.10)*(0.8+0.4*hash(g));
}
float shadowAmt(){
  if(uShadowOn < 0.5) return 1.0;
  vec3 s = vShadow.xyz/vShadow.w*0.5+0.5;
  if(s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0 || s.z > 1.0) return 1.0;
  float t = 0.9/2048.0, z = s.z-0.0005, a = texture(uShadowMap, vec3(s.xy, z));
  a += texture(uShadowMap, vec3(s.xy+vec2(-t,-t), z));
  a += texture(uShadowMap, vec3(s.xy+vec2( t,-t), z));
  a += texture(uShadowMap, vec3(s.xy+vec2(-t, t), z));
  a += texture(uShadowMap, vec3(s.xy+vec2( t, t), z));
  return a*0.2;
}
void main(){
  vec3 n = normalize(vN);
  vec3 V = normalize(uCam - vW);
  vec3 L = normalize(vec3(0.4,0.8,0.3));
  vec3 col = vColor.rgb;
  int pat = int(vParam.x+0.5);
  float dist = length(uCam - vW);
  vec3 emit = vec3(0.0);
  float gloss = 0.0;
  if(pat==1){
    if(n.y > 0.5){
      float ga, gb;
      vec3 ca = floorTex(uThA, uFloorA, vW, dist, ga), cb = floorTex(uThB, uFloorB, vW, dist, gb);
      col = mix(ca, cb, uThMix);
      emit = mix(glowCol(uThA)*ga, glowCol(uThB)*gb, uThMix);
      float rr = length(vW.xz);
      col = mix(col, col*0.45+vec3(0.55), (1.0-smoothstep(0.0,0.05,abs(rr-4.2)-0.1))*0.7*(1.0-smoothstep(30.0,60.0,dist)));
    } else col = vColor.rgb*(0.82+0.18*step(0.5,fract(vW.y*2.5)));
  } else if(pat==2){
    /* eyeball: sclera with veins, fibrous iris with a dark outer ring, soft pupil, two painted catchlights */
    vec3 l = normalize(vL);
    float d = acos(clamp(l.z,-1.0,1.0));
    float pupil = vParam.z, iris = pupil*2.2;
    float ang = atan(l.y,l.x);
    vec3 white = mix(vec3(0.98,0.96,0.93), vec3(0.96,0.78,0.77), smoothstep(1.0,2.6,d));
    float vein = smoothstep(0.90,1.0, sin(ang*11.0+sin(d*6.0)*1.8)) * smoothstep(iris+0.25, 2.0, d)*0.55;
    white = mix(white, vec3(0.80,0.22,0.28), vein);
    float rr = d/iris;
    float fib = 0.5+0.5*sin(ang*34.0 + sin(rr*9.0)*1.2);
    vec3 ir = mix(col*0.55, col*1.25, fib*0.6+0.2+0.2*sin(ang*7.0));
    ir = mix(ir, col*0.4+vec3(1.0,0.86,0.45)*0.75, smoothstep(0.66,0.44,rr)*0.5);
    ir *= 1.0-0.72*smoothstep(0.80,1.0,rr);
    vec3 c2 = mix(ir, white, smoothstep(iris-0.012, iris+0.012, d));
    c2 = mix(vec3(0.03,0.02,0.05), c2, smoothstep(pupil-0.02, pupil+0.02, d));
    c2 = mix(c2, vec3(1.0), smoothstep(0.985,0.991,dot(l,normalize(vec3(0.28,0.34,1.0)))));
    c2 = mix(c2, vec3(1.0), smoothstep(0.9955,0.9975,dot(l,normalize(vec3(-0.2,-0.22,1.0))))*0.75);
    col = c2;
  } else if(pat==3){
    col = mix(col, col*0.82, step(0.5, fract(vW.y*1.1)));
  } else if(pat==5){
    col = mix(col, vec3(0.97,0.95,0.92), step(0.5, fract(vL.y*4.0+0.25)));
  } else if(pat==7){
    float ga, gb, sa, sb; vec3 na, nb;
    vec3 ca = seaTex(uThA, vW, dist, ga, na, sa), cb = seaTex(uThB, vW, dist, gb, nb, sb);
    col = mix(ca, cb, uThMix); emit = mix(glowCol(uThA)*ga, glowCol(uThB)*gb, uThMix);
    n = normalize(mix(na, nb, uThMix)); gloss = mix(sa, sb, uThMix);
  }
  float ndl = dot(n,L);
  float sh = shadowAmt();
  float lightAmt = smoothstep(-0.02, 0.22, ndl)*sh;
  vec3 lit = mix(col*uShade, col*uLit, lightAmt);
  lit *= 0.9+0.1*n.y;
  if(pat!=1) lit *= mix(0.86,1.0,smoothstep(-0.5,0.2,vL.y));
  float ndv = max(dot(n,V),0.0);
  vec3 H = normalize(L+V);
  float nh = max(dot(n,H),0.0);
  if(pat==4){
    /* polished brass: tinted reflection of a made-up sky plus a tight highlight */
    vec3 r = reflect(-V,n);
    vec3 env = mix(vec3(0.42,0.24,0.40), vec3(1.0,0.92,0.86), smoothstep(-0.25,0.5,r.y));
    env += pow(max(dot(r,L),0.0),24.0)*1.3*sh;
    lit = mix(lit, col*env*1.25, 0.62);
  } else if(pat==6){ lit += pow(nh,40.0)*0.5*sh; }
  else if(pat==2){ lit += pow(nh,90.0)*0.7; }
  else if(pat==7){ lit += (pow(nh,140.0)*1.2*sh + pow(1.0-ndv,4.0)*0.22)*gloss; }
  lit += pow(1.0-ndv,3.0)*0.14*(0.35+0.65*lightAmt);
  lit += emit;
  lit = mix(lit, vColor.rgb, clamp(vColor.a,0.0,1.0));
  float fog = (1.0-exp(-dist*uFogD))*uFogAmt*(1.0-vParam.w);
  lit = mix(lit, uFog, fog);
  o = vec4(hueShift(lit,uHue),1.0);
}`;
/* depth-only pass seen from the sun */
const SHADOW_VS = GLSL_HEAD + `
uniform mat4 uLightVP;
void main(){
  if(aColor.a > 0.5 || aParam.w > 0.5){ gl_Position = vec4(2.0,2.0,2.0,1.0); return; }
  gl_Position = uLightVP * (aModel * vec4(localPos(),1.0));
}`;
const SHADOW_FS = `#version 300 es
precision mediump float;
void main(){}`;
/* ink outline: every mesh drawn again slightly fattened, showing only its back faces */
const OUT_VS = GLSL_HEAD + `
uniform mat4 uVP;
uniform vec3 uCam;
uniform float uFogAmt;
uniform float uFogD;
out float vFog;
void main(){
  if(aColor.a > 0.5 || aColor.a < -0.5){ gl_Position = vec4(2.0,2.0,2.0,1.0); return; }
  vec4 wp = aModel * vec4(localPos(),1.0);
  vec3 dir = normalize(aModel[0].xyz)*aOut.x + normalize(aModel[1].xyz)*aOut.y + normalize(aModel[2].xyz)*aOut.z;
  float d = distance(wp.xyz, uCam);
  wp.xyz += dir * clamp(d*0.0024, 0.0035, 0.10);
  vFog = (1.0-exp(-d*uFogD))*uFogAmt*(1.0-aParam.w);
  gl_Position = uVP * wp;
}`;
const OUT_FS = `#version 300 es
precision highp float;
in float vFog;
uniform vec3 uFog; uniform float uHue;
out vec4 o;
vec3 hueShift(vec3 c, float h){
  const vec3 k = vec3(0.57735);
  float ca = cos(h), sa = sin(h);
  return c*ca + cross(k,c)*sa + k*dot(k,c)*(1.0-ca);
}
void main(){ o = vec4(hueShift(mix(vec3(0.20,0.10,0.28), uFog, vFog), uHue), 1.0); }`;
const SKY_VS = `#version 300 es
out vec2 vUV;
void main(){ vec2 p = vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2))*2.0-1.0; vUV=p; gl_Position=vec4(p,0.0,1.0); }`;
const SKY_FS = `#version 300 es
precision highp float;
in vec2 vUV;
uniform vec3 uR, uU, uF; uniform float uTan, uAspect, uTime, uThMix;
uniform int uThA; uniform int uThB;
out vec4 o;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec3 skyTex(int th, vec3 d){
  float h = d.y, ah = abs(h), a = atan(d.z,d.x);
  if(th==0){
    vec3 top = vec3(0.16,0.46,0.92), hor = vec3(0.80,0.92,0.98), bot = vec3(0.16,0.55,0.72);
    vec3 c = h>0.0 ? mix(hor, top, pow(ah,0.5)) : mix(hor, bot, pow(ah,0.5));
    float sd = dot(d, normalize(vec3(0.4,0.8,0.3)));
    c += vec3(1.0,0.96,0.80)*smoothstep(0.9965,0.998,sd) + vec3(1.0,0.9,0.6)*pow(max(sd,0.0),30.0)*0.35;
    float cl = sin(a*3.0+uTime*0.01)*sin(a*7.0-uTime*0.013+2.0)*0.5+0.5;
    float band = smoothstep(0.02,0.10,h)*smoothstep(0.34,0.12,h);
    return mix(c, vec3(1.0), smoothstep(0.62,0.9,cl + 0.25*sin(h*40.0+a*5.0))*band*0.75);
  } else if(th==1){
    vec3 hor = vec3(0.96,0.80,0.56), top = vec3(0.36,0.60,0.86), bot = vec3(0.70,0.52,0.34);
    vec3 c = h>0.0 ? mix(hor, top, pow(ah,0.5)) : mix(hor, bot, pow(ah,0.4));
    float sd = dot(d, normalize(vec3(0.4,0.8,0.3)));
    c += vec3(1.0,0.92,0.65)*smoothstep(0.9945,0.9965,sd) + vec3(1.0,0.75,0.4)*pow(max(sd,0.0),18.0)*0.45;
    float dune = 0.05+0.04*sin(a*5.0)+0.025*sin(a*13.0+1.0);
    return mix(c, vec3(0.80,0.60,0.38), smoothstep(dune, dune-0.012, h)*step(-0.14,h)*0.9);
  } else if(th==2){
    vec3 c = vec3(0.03,0.02,0.08) + vec3(0.13,0.04,0.20)*(0.5+0.5*sin(a*2.0+h*3.0))*smoothstep(-0.2,0.6,sin(a*3.0+h*5.0+1.0));
    c += vec3(0.02,0.10,0.14)*smoothstep(0.2,0.9,sin(a*4.0-h*6.0+2.0));
    vec2 q = vec2(a/6.2831853*90.0, h*45.0); vec2 id = floor(q); vec2 f = fract(q)-0.5;
    float r = hash(vec2(mod(id.x,90.0), id.y));
    float star = step(0.88,r)*smoothstep(0.25*r,0.0,length(f))*(0.6+0.4*sin(uTime*3.0+r*40.0));
    return c + vec3(1.0,0.95,0.9)*star;
  } else if(th==3){
    vec3 hor = vec3(0.78,0.90,0.98), top = vec3(0.10,0.18,0.40), bot = vec3(0.50,0.66,0.84);
    vec3 c = h>0.0 ? mix(hor, top, pow(ah,0.6)) : mix(hor, bot, pow(ah,0.5));
    float band = sin(a*3.0 + uTime*0.15 + sin(a*7.0+uTime*0.2)*0.6);
    float au = smoothstep(0.15,0.5,h)*smoothstep(0.95,0.5,h)*pow(0.5+0.5*band,3.0);
    return c + vec3(0.2,0.95,0.6)*au*0.7 + vec3(0.5,0.3,0.9)*au*0.3*(0.5+0.5*sin(h*20.0+a*4.0));
  }
  vec3 hor = vec3(0.95,0.38,0.12), top = vec3(0.10,0.04,0.07), bot = vec3(0.98,0.5,0.1);
  vec3 c = h>0.0 ? mix(hor, top, pow(ah,0.42)) : mix(hor, bot, pow(ah,0.6));
  float smoke = sin(a*4.0+h*10.0+uTime*0.1)*sin(a*9.0-uTime*0.07+h*4.0);
  return c*(0.85+0.2*smoke*smoothstep(0.0,0.4,h));
}
void main(){
  vec3 d = normalize(uF + uR*vUV.x*uTan*uAspect + uU*vUV.y*uTan);
  o = vec4(mix(skyTex(uThA,d), skyTex(uThB,d), uThMix), 1.0);
}`;

function shader(type, src){
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)) fail('shader: ' + gl.getShaderInfoLog(s));
  return s;
}
function program(vs, fs){
  const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p, gl.LINK_STATUS)) fail('link: ' + gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for(let i=0;i<n;i++){ const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
  return {p, u};
}

/* ---------- meshes: position, normal, and the direction the ink outline grows in ---------- */
function geoCube(){
  const v = [], idx = [], faces = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  const quad = [[-1,-1],[1,-1],[1,1],[-1,1]];
  for(const n of faces){
    const u = n[0] ? [0,1,0] : [1,0,0];
    const w = [n[1]*u[2]-n[2]*u[1], n[2]*u[0]-n[0]*u[2], n[0]*u[1]-n[1]*u[0]];
    const base = v.length/9;
    for(const [a,b] of quad){
      const x = n[0]+u[0]*a+w[0]*b, y = n[1]+u[1]*a+w[1]*b, z = n[2]+u[2]*a+w[2]*b;
      v.push(x*0.5,y*0.5,z*0.5, n[0],n[1],n[2], x,y,z);
    }
    idx.push(base,base+1,base+2, base,base+2,base+3);
  }
  return {v:new Float32Array(v), idx:new Uint16Array(idx)};
}
function geoSphere(seg, rings, half){
  const v = [], idx = [], span = half ? Math.PI/2 : Math.PI;
  for(let i=0;i<=rings;i++){
    const th = i/rings*span, y = Math.cos(th), r = Math.sin(th);
    for(let j=0;j<=seg;j++){ const ph = j/seg*Math.PI*2, x = r*Math.cos(ph), z = r*Math.sin(ph); v.push(x,y,z, x,y,z, x,y,z); }
  }
  for(let i=0;i<rings;i++) for(let j=0;j<seg;j++){ const a = i*(seg+1)+j, b = a+seg+1; idx.push(a,a+1,b, b,a+1,b+1); }
  return {v:new Float32Array(v), idx:new Uint16Array(idx)};
}
function geoCyl(seg){
  const v = [], idx = [];
  for(let j=0;j<=seg;j++){
    const a = j/seg*Math.PI*2, x = Math.cos(a), z = Math.sin(a);
    v.push(x*0.5,-0.5,z*0.5, x,0,z, x,-1,z);
    v.push(x*0.5, 0.5,z*0.5, x,0,z, x, 1,z);
  }
  for(let j=0;j<seg;j++){ const a = j*2, b = a+2, c = a+1, d = a+3; idx.push(a,c,d, a,d,b); }
  for(const top of [1,-1]){
    const base = v.length/9;
    v.push(0,0.5*top,0, 0,top,0, 0,top,0);
    for(let j=0;j<=seg;j++){ const a = j/seg*Math.PI*2, x = Math.cos(a), z = Math.sin(a); v.push(x*0.5,0.5*top,z*0.5, 0,top,0, x,top,z); }
    for(let j=0;j<seg;j++){ if(top > 0) idx.push(base, base+2+j, base+1+j); else idx.push(base, base+1+j, base+2+j); }
  }
  return {v:new Float32Array(v), idx:new Uint16Array(idx)};
}

const STRIDE = 24;
function Batch(max){ this.data = new Float32Array(max*STRIDE); this.n = 0; this.max = max; }
let castOnly = false;
/* model = T * Ry(yaw) * Rx(pitch) * S ; local +z points along (sin yaw, -sin pitch, cos yaw), local +y tips toward +z */
function push(b, x,y,z, sx,sy,sz, yaw,pitch, r,g,bl,em, pat,wob,p2,p3){
  if(b.n >= b.max) return;
  const d = b.data, o = b.n*STRIDE;
  const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  d[o]=c*sx; d[o+1]=0; d[o+2]=-s*sx; d[o+3]=0;
  d[o+4]=s*sp*sy; d[o+5]=cp*sy; d[o+6]=c*sp*sy; d[o+7]=0;
  d[o+8]=s*cp*sz; d[o+9]=-sp*sz; d[o+10]=c*cp*sz; d[o+11]=0;
  d[o+12]=x; d[o+13]=y; d[o+14]=z; d[o+15]=1;
  d[o+16]=r; d[o+17]=g; d[o+18]=bl; d[o+19]=castOnly ? -1 : (em||0);
  d[o+20]=pat||0; d[o+21]=wob||0; d[o+22]=p2||0; d[o+23]=p3||0;
  b.n++;
}

const cubes = new Batch(3200), spheres = new Batch(1400), cyls = new Batch(2400), domes = new Batch(90);
const MESH = {};
const SHADOW = 2048;
let mainProg, skyProg, shadowProg, outProg, skyVAO, shadowTex, shadowFBO;
function makeMesh(name, geo, batch){
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, geo.v, gl.STATIC_DRAW);
  for(let i=0;i<3;i++){ gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i*12); }
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.idx, gl.STATIC_DRAW);
  const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, batch.data.byteLength, gl.DYNAMIC_DRAW);
  const bytes = STRIDE*4;
  for(let i=0;i<4;i++){ gl.enableVertexAttribArray(3+i); gl.vertexAttribPointer(3+i, 4, gl.FLOAT, false, bytes, i*16); gl.vertexAttribDivisor(3+i, 1); }
  gl.enableVertexAttribArray(7); gl.vertexAttribPointer(7, 4, gl.FLOAT, false, bytes, 64); gl.vertexAttribDivisor(7, 1);
  gl.enableVertexAttribArray(8); gl.vertexAttribPointer(8, 4, gl.FLOAT, false, bytes, 80); gl.vertexAttribDivisor(8, 1);
  gl.bindVertexArray(null);
  MESH[name] = {vao, inst, count:geo.idx.length, batch, taper: name === 'cyl' ? 1 : 0};
}
if(gl){
  mainProg = program(VS, FS); skyProg = program(SKY_VS, SKY_FS);
  shadowProg = program(SHADOW_VS, SHADOW_FS); outProg = program(OUT_VS, OUT_FS);
  makeMesh('cube', geoCube(), cubes);
  makeMesh('sph', geoSphere(32, 20, false), spheres);
  makeMesh('cyl', geoCyl(24), cyls);
  makeMesh('dome', geoSphere(32, 12, true), domes);
  skyVAO = gl.createVertexArray();
  shadowTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shadowTex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  shadowFBO = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFBO);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) fail('shadow buffer is incomplete');
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.enable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST);
}
function clearBatches(){ cubes.n = 0; spheres.n = 0; cyls.n = 0; domes.n = 0; }
function upload(){
  for(const k in MESH){ const m = MESH[k]; if(!m.batch.n) continue;
    gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.batch.data.subarray(0, m.batch.n*STRIDE)); }
}
function drawPass(prog){
  for(const k in MESH){ const m = MESH[k]; if(!m.batch.n) continue;
    gl.uniform1f(prog.u.uTaper, m.taper); gl.bindVertexArray(m.vao);
    gl.drawElementsInstanced(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0, m.batch.n); }
}

