// Real-time fur: thousands of tapered, camera-facing strands grown from a sculpted surface.
const Fur = (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // --- Shapes, as signed fields ---
  const ball = (p, x, y, z, r) => Math.hypot(p.x - x, p.y - y, p.z - z) - r;
  const body = p => {
    const y = p.y - .55, h = y > 0 ? y / 1.42 : y / .52, e = y > 0 ? 2.05 : 2.35;
    const r = Math.hypot(p.x / 1.32, p.z / 1.08);
    let d = (Math.pow(Math.pow(r, e) + Math.pow(Math.abs(h), e), 1 / e) - 1) * 1.15;
    for (const s of [-1, 1]) d = smin(d, ball(p, s * .74, 1.78, -.05, .2), .16);
    return d;
  };
  const star = p => {
    let d = 9;
    for (let i = 0; i < 5; i++) {
      const a = Math.PI / 2 + i * Math.PI * .4, c = Math.cos(a), s = Math.sin(a), t = clamp((p.x * c + p.y * s) / .92, 0, 1);
      d = smin(d, Math.hypot(p.x - c * t * .92, p.y - s * t * .92, p.z) - (.5 - .25 * t), .2);
    }
    return d;
  };
  // Push a sphere's vertices along rays from the centre until they meet the field.
  function sculpt(field, c, w = 110, h = 80) {
    const g = new T.SphereGeometry(1, w, h), P = g.attributes.position, N = g.attributes.normal, d = V(), q = V(), e = .004;
    for (let i = 0; i < P.count; i++) {
      d.fromBufferAttribute(P, i).normalize(); let a = 0, b = 3;
      for (let k = 0; k < 24; k++) { const m = (a + b) / 2; field(q.copy(c).addScaledVector(d, m)) < 0 ? a = m : b = m; }
      P.setXYZ(i, q.x, q.y, q.z);
      const f = (x, y, z) => field(V(q.x + x, q.y + y, q.z + z));
      const n = V(f(e, 0, 0) - f(-e, 0, 0), f(0, e, 0) - f(0, -e, 0), f(0, 0, e) - f(0, 0, -e)).normalize(); N.setXYZ(i, n.x, n.y, n.z);
    }
    return g;
  }
  const eyes = [-1, 1].map(s => {
    let a = 0, b = 2; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; body(V(s * .37, 1.2, m)) < 0 ? a = m : b = m; }
    return V(s * .37, 1.2, a - .06);
  });
  const EYE = .235, feet = [-1, 1].map(s => V(s * .46, .3, 1.02));

  // --- Materials: one soft light from the upper right, coloured shade on the left ---
  const LIGHT = `vec3 L=normalize(vec3(.55,.75,.6));`;
  const hairMat = () => new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { uT: { value: 0 }, uLit: { value: new T.Color() }, uShade: { value: new T.Color() }, uW: { value: .011 }, uPush: { value: V(9, 9, 9) }, uAmt: { value: 0 } },
    vertexShader: `attribute vec3 iP,iN;attribute vec4 iR;attribute vec2 iL;uniform float uT,uW,uAmt;uniform vec3 uLit,uShade,uPush;varying vec3 vC;
    void main(){float t=position.y;vec3 n=iN;
      vec3 flow=vec3(sin(iP.y*5.+iP.z*3.),sin(iP.x*4.+1.7)-.5,sin(iP.y*4.-iP.x*3.))*.24;
      vec3 clump=sin(iP.yzx*23.+iP.zxy*17.)*.2;
      vec3 dir=normalize(n+flow+clump+(iR.xyz-.5)*.6);
      float len=iL.x*(.65+.6*iR.w);
      vec3 wind=vec3(sin(uT*1.3+iP.x*2.+iP.y*3.),0.,cos(uT*1.1+iP.y*2.))*.1;
      vec3 d=iP-uPush;float f=exp(-dot(d,d)*9.)*uAmt;
      vec3 bend=vec3(0.,-.42,0.)+wind+(normalize(d+.001)-n*.9)*f*1.4;
      vec3 p=iP-n*.015+dir*len*t+bend*len*t*t;
      vec3 tan=normalize(dir+2.*bend*t);
      vec4 w=modelMatrix*vec4(p,1.);vec3 wt=normalize(mat3(modelMatrix)*tan),wn=normalize(mat3(modelMatrix)*n);
      vec3 view=normalize(cameraPosition-w.xyz);
      w.xyz+=normalize(cross(wt,view))*position.x*uW*(1.-pow(t,1.8)*.92);
      ${LIGHT}
      float lam=dot(normalize(wn+wt*.45),L);
      float k=smoothstep(-.55,.85,lam)*iL.y;
      vec3 c=mix(uShade,uLit,k);
      c*=mix(.74,1.04,smoothstep(0.,.75,t))*(.93+.12*iR.x);
      float s=dot(wt,normalize(L+view));c+=pow(max(0.,1.-s*s),14.)*.07*t*k;
      float rim=pow(1.-abs(dot(wn,view)),3.);c+=mix(uShade,vec3(1.),.6)*rim*t*.16;
      vC=c;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vC;void main(){gl_FragColor=vec4(min(vC,1.),1.);}`
  });
  const soft = (hex, shade = .62, gloss = .5) => new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: { c: { value: new T.Color(hex) }, s: { value: shade }, g: { value: gloss } },
    vertexShader: `varying vec3 n,v;void main(){vec4 w=modelMatrix*vec4(position,1.);n=mat3(modelMatrix)*normal;v=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 n,v;uniform vec3 c;uniform float s,g;void main(){vec3 N=normalize(n),W=normalize(v);if(!gl_FrontFacing)N=-N;${LIGHT}
      float k=smoothstep(-.6,.8,dot(N,L));vec3 q=c*mix(vec3(s,s,s+.12),vec3(1.03),k);q+=pow(max(dot(N,normalize(L+W)),0.),50.)*g;gl_FragColor=vec4(q,1.);}`
  });
  const eyeMat = lid => new T.ShaderMaterial({
    uniforms: { look: { value: V(0, 0, 1) }, blink: { value: 0 }, lid },
    vertexShader: `varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 p;uniform vec3 look,lid;uniform float blink;void main(){vec3 q=normalize(p);${LIGHT}
      vec3 c=mix(vec3(.74,.77,.95),vec3(1.),smoothstep(-.5,.6,dot(q,L)));
      float a=acos(clamp(dot(q,normalize(look)),-1.,1.));
      vec3 iris=mix(vec3(.05,.07,.22),vec3(.17,.23,.52),smoothstep(.2,.62,a)*smoothstep(.4,-.6,q.y));
      c=mix(iris,c,smoothstep(.6,.64,a));
      vec3 h=normalize(look+vec3(.3,.36,0.));c=mix(vec3(1.),c,smoothstep(.13,.16,acos(clamp(dot(q,h),-1.,1.))));
      h=normalize(look+vec3(-.24,-.26,0.));c=mix(vec3(.8,.87,1.),c,smoothstep(.05,.08,acos(clamp(dot(q,h),-1.,1.))));
      c=mix(c,lid*.93,smoothstep(-.01,.01,q.y-mix(1.1,-.75,blink)));
      gl_FragColor=vec4(c,1.);}`
  });

  // Scatter strands evenly by area. rule(pos, normal, part) returns [length, light] or null for bald spots.
  function grow(parts, count, rule, mat) {
    const tris = []; let sum = 0; const a = V(), b = V(), c = V();
    parts.forEach((g, part) => { const P = g.attributes.position, I = g.index; for (let i = 0; i < I.count; i += 3) {
      const ix = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; a.fromBufferAttribute(P, ix[0]); b.fromBufferAttribute(P, ix[1]).sub(a); c.fromBufferAttribute(P, ix[2]).sub(a);
      sum += b.cross(c).length(); tris.push([sum, g, ix, part]); } });
    const iP = [], iN = [], iR = [], iL = [], p = V(), n = V(), q = V();
    for (let k = 0; k < count; k++) {
      const x = rnd() * sum; let lo = 0, hi = tris.length - 1; while (lo < hi) { const m = lo + hi >> 1; tris[m][0] < x ? lo = m + 1 : hi = m; }
      const [, g, ix, part] = tris[lo]; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      p.set(0, 0, 0); n.set(0, 0, 0);
      [1 - u - v, u, v].forEach((w, j) => { p.addScaledVector(q.fromBufferAttribute(g.attributes.position, ix[j]), w); n.addScaledVector(q.fromBufferAttribute(g.attributes.normal, ix[j]), w); });
      n.normalize(); const r = rule(p, n, part); if (!r) continue;
      iP.push(p.x, p.y, p.z); iN.push(n.x, n.y, n.z); iR.push(rnd(), rnd(), rnd(), rnd()); iL.push(...r);
    }
    const g = new T.InstancedBufferGeometry(), v = [], ix = [], S = 4;
    for (let i = 0; i <= S; i++) v.push(-1, i / S, 0, 1, i / S, 0);
    for (let i = 0; i < S; i++) { const o = i * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    g.setIndex(ix); g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    const add = (k, d, s) => g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(d), s));
    add('iP', iP, 3); add('iN', iN, 3); add('iR', iR, 4); add('iL', iL, 2);
    g.instanceCount = iP.length / 3; const m = new T.Mesh(g, mat); m.frustumCulled = false; m.userData.full = g.instanceCount; return m;
  }
  const skin = mat => new T.ShaderMaterial({ uniforms: mat.uniforms, vertexShader: `varying vec3 n;void main(){n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 n;uniform vec3 uLit,uShade;void main(){${LIGHT}gl_FragColor=vec4(mix(uShade,uLit,smoothstep(-.55,.85,dot(normalize(n),L)))*.88,1.);}` });

  function creature(count) {
    const root = new T.Group(), mat = hairMat(), sk = skin(mat);
    const bodyG = sculpt(body, V(0, .75, 0)), footG = feet.map(f => { const g = new T.SphereGeometry(.33, 36, 24); g.scale(1.06, .95, 1); g.translate(f.x, f.y, f.z); return g; });
    const parts = [bodyG, ...footG]; parts.forEach(g => root.add(new T.Mesh(g, sk)));
    const hair = grow(parts, count, (p, n, part) => {
      if (p.y < .03) return null;
      let len = part ? .13 : .2, lit = 1;
      if (part) { if (body(p) < -.02) return null; lit = clamp(.45 + p.y * 1.1, 0, 1); }
      else {
        for (const f of feet) { const d = p.distanceTo(f); if (d < .33) return null; lit *= clamp((d - .3) / .34, .2, 1); }
        lit *= clamp(.42 + p.y * 1.1, 0, 1);
        if (p.z > 0) { for (const e of eyes) { const d = Math.hypot(p.x - e.x, p.y - e.y); if (d < EYE * .96) return null; len = Math.min(len, .07 + clamp(d - EYE, 0, 1) * .3); }
          const m = Math.hypot(p.x, p.y - .98); if (m < .06) return null; len = Math.min(len, .05 + m * .3); }
        if (p.y > 1.6 && Math.abs(p.x) > .5) len = .09;
      }
      return [len, lit];
    }, mat);
    root.add(hair);
    const eg = new T.SphereGeometry(EYE, 40, 30), em = eyeMat(mat.uniforms.uLit); eyes.forEach(e => { const m = new T.Mesh(eg, em); m.position.copy(e); root.add(m); });
    let mz = 0; while (body(V(0, .98, mz)) < 0) mz += .01;
    const mouth = new T.Mesh(new T.TorusGeometry(.075, .017, 10, 24, Math.PI), soft('#232b57', .9, .2)); mouth.rotation.z = Math.PI; mouth.position.set(0, 1.0, mz + .05); root.add(mouth);

    // Things to wear
    const wear = {}, group = k => { root.add(wear[k] = new T.Group()); return wear[k]; }, put = (g, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
    const blue = soft('#6f9cf0', .6, .8), G = group('Glasses'), gz = eyes[0].z + .25;
    eyes.forEach(e => { put(G, new T.TorusGeometry(.335, .026, 14, 56), blue, e.x, e.y, gz, -.06); });
    put(G, new T.TorusGeometry(.055, .022, 10, 20, Math.PI), blue, 0, 1.22, gz);
    const S = group('Sprout'), green = soft('#74bd57'); put(S, new T.CylinderGeometry(.022, .034, .42, 10), green, 0, 2.1, 0);
    for (const s of [-1, 1]) { const o = put(S, new T.SphereGeometry(.2, 24, 16), green, s * .19, 2.34, 0, 0, 0, s * .45); o.scale.set(1, .3, .55); }
    const H = group('Headphones'), coral = soft('#ff8f9d', .62, .7), white = soft('#ffffff', .75);
    const arc = put(H, new T.TorusGeometry(1.4, .06, 14, 70, Math.PI), white, 0, .95, .02); arc.scale.y = .93;
    for (const s of [-1, 1]) { put(H, new T.CylinderGeometry(.33, .33, .17, 40), coral, s * 1.5, .95, .02, 0, 0, Math.PI / 2); put(H, new T.TorusGeometry(.28, .085, 14, 40), white, s * 1.38, .95, .02, 0, Math.PI / 2); }
    const B = group('Bow'), pink = soft('#ff7d94', .62, .4);
    B.position.set(.66, 1.86, .3); B.rotation.set(-.25, .2, -.4); put(B, new T.SphereGeometry(.09, 20, 16), pink, 0, 0, .04);
    for (const s of [-1, 1]) { const o = put(B, new T.ConeGeometry(.19, .36, 28), pink, s * .2, 0, 0, 0, 0, s * Math.PI / 2); o.scale.z = .5; }
    const sh = new T.Mesh(new T.PlaneGeometry(3.9, 3.3), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new T.Color('#2f4497') } },
      vertexShader: `varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 u;uniform vec3 c;void main(){float d=length(vec2(u.x+.05,u.y)*vec2(1.,1.));float a=smoothstep(1.,.25,d);a*=a*.62;gl_FragColor=vec4(c*a,a);}` , premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }));
    sh.rotation.x = -Math.PI / 2; sh.position.set(-.12, .005, .35);
    const scene = new T.Scene(); scene.add(root, sh);
    return { scene, root, hair, mat, eye: em.uniforms, wear, shadow: sh };
  }
  function plushStar(count) {
    const root = new T.Group(), mat = hairMat(), g = sculpt(star, V(0, 0, 0), 150, 100);
    const hair = grow([g], count, () => [.095, 1], mat); root.add(new T.Mesh(g, skin(mat)), hair);
    const scene = new T.Scene(); scene.add(root); return { scene, root, hair, mat };
  }
  return { creature, plushStar };
})();
