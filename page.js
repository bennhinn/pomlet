{
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, fine = matchMedia('(pointer:fine)').matches;
const icon = c => `<svg style="color:${c}" aria-hidden="true"><use href="#pom"/></svg>`;

// --- Content ---
const pets = [
  { n: 'Oat', c: '#f3e3cf', lit: '#fff3e2', sh: '#a3a5dc', wear: 'Glasses', m: 'Quiet observer', s: ['What was good today?', 'You can stop scrolling.'], b: 'I like porridge, clean lenses and long looks out of the window. I will notice your new haircut first.' },
  { n: 'Fig', c: '#dfcffa', lit: '#dcc2ff', sh: '#8068cf', wear: 'Headphones', m: 'Night thinker', s: ['Write down one odd idea.', 'Play that song again.'], b: 'I hum while you work and keep your half-finished thoughts warm until morning.' },
  { n: 'Fern', c: '#cdf0b8', lit: '#c4f0a6', sh: '#5fa27c', wear: 'Sprout', m: 'Slow grower', s: ['Drink some water.', 'Look at a leaf.'], b: 'I enjoy puddles, moss and doing things at half speed. Everything gets there in the end.' },
  { n: 'Apricot', c: '#ffd9b8', lit: '#ffc491', sh: '#d67c7c', wear: 'Nothing', m: 'Morning person', s: ['Open the curtains!', 'Stretch like a cat.'], b: 'I wake up before the birds and chase patches of sun across the carpet until lunch.' },
  { n: 'Rosie', c: '#ffced6', lit: '#ffb7c4', sh: '#cc6b9c', wear: 'Bow', m: 'Kind mischief', s: ['Text someone hello.', 'Take the last biscuit.'], b: 'I hide small surprises where you will find them later. Strawberry jam is my whole personality.' }];
const wears = ['Nothing', 'Glasses', 'Sprout', 'Headphones', 'Bow'];
const notes = ['You are allowed to be a bit slow today.', 'Unclench your jaw. There you go.', 'That email can wait nine minutes.', 'Name three sounds you can hear.', 'Your tea is getting cold, friend.', 'Good crumbs. Good snack. Good work.', 'Look far away for twenty seconds.', 'Nobody noticed but you. Let it go.', 'Put one thing back where it lives.', 'You did a hard thing earlier. Nice.'];
$$('.belt').forEach((b, i) => { const h = notes.slice(i * 5, i * 5 + 5).map((t, j) => `<p>${icon(pets[(j + i) % 5].c)}${t}</p>`).join(''); b.innerHTML = h + h; });
$('.floaters').innerHTML = [[62,4],[69,38],[76,72],[83,20],[88,55],[93,88],[97,30],[72,96],[56,64]].map(([x, y], i) => `<svg style="color:${['#fff', '#ffc6d0', '#cdf0b8', '#e2d2fb'][i % 4]};left:${x}%;top:${100 + i % 3 * 4}%;animation-duration:${22 + i * 3 % 13}s;animation-delay:-${y / 100 * 24}s" aria-hidden="true"><use href="#pom"/></svg>`).join('');

let saved; try { saved = JSON.parse(localStorage.getItem('pomlet')); } catch {}
const ok = saved && pets[saved.pet] && wears.includes(saved.wear) ? saved : null;
let mine = ok || { pet: 0, wear: 'Glasses' }, pick = ok ? { ...ok } : { pet: 4, wear: 'Bow' };

$('.swatches').innerHTML = pets.map((p, i) => `<button data-i="${i}" style="--c:${p.c}" aria-label="${p.n}"></button>`).join('');
$('#wear').insertAdjacentHTML('beforeend', wears.map(w => `<button type="button" data-w="${w}">${w}</button>`).join(''));
let views = [];
function show(pop) {
  const p = pets[pick.pet]; $('#makeover').style.setProperty('--c', p.c);
  $('#nm').textContent = p.n; $('#mood').textContent = p.m; $('#say1').textContent = p.s[0]; $('#say2').textContent = p.s[1]; $('#bio').textContent = p.b;
  $$('.swatches button').forEach((b, i) => b.setAttribute('aria-pressed', i === pick.pet)); $$('#wear button').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === pick.wear));
  $('#said').textContent = ''; if (pop) views.filter(v => v.k === 'make').forEach(v => v.vel = -3.2);
}
$('.swatches').onclick = e => { const b = e.target.closest('button'); if (b) { pick = { pet: +b.dataset.i, wear: pets[b.dataset.i].wear }; show(1); } };
$('#wear').onclick = e => { const b = e.target.closest('button'); if (b) { pick.wear = b.dataset.w; show(1); } };
$('#adopt').onclick = () => { mine = { ...pick }; try { localStorage.setItem('pomlet', JSON.stringify(mine)); } catch {} $('#said').textContent = `${pets[mine.pet].n} has moved in at the top and bottom of the page.`; views.forEach(v => v.vel = -3); };
$('form').onsubmit = e => { e.preventDefault(); $('#sent').textContent = 'Lovely! This is a demo, so nothing was sent or saved.'; e.target.reset(); };
show();

// --- 3D ---
const mouse = { x: innerWidth * .3, y: innerHeight * .35, seen: false };
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; }, { passive: true });
function start3d() {
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); gl.setPixelRatio(1); gl.setClearColor(0, 0);
  const small = innerWidth < 700 || !fine, N = small ? 34000 : 72000, W = .0078 * Math.sqrt(72000 / N);
  const pet = Fur.creature(N), star = Fur.plushStar(N * .6 | 0); let quality = 1;
  star.mat.uniforms.uLit.value.set('#fff3e2'); star.mat.uniforms.uShade.value.set('#8f9ce6');
  const cam = new THREE.PerspectiveCamera(26, 1, .1, 50), P = new THREE.Vector3();
  views = $$('canvas[data-view]').map(el => ({ el, k: el.dataset.view, ctx: el.getContext('2d'), on: false, sq: 0, vel: 0, lx: 0, ly: 0, amt: 0, lit: null, sh: null, blink: 2 + Math.random() * 3 }));
  const size = () => { const d = Math.min(devicePixelRatio || 1, small ? 2 : 1.6); let w = 1, h = 1;
    views.forEach(v => { const a = Math.max(2, v.el.clientWidth * d | 0), b = Math.max(2, v.el.clientHeight * d | 0); if (v.el.width !== a || v.el.height !== b) { v.el.width = a; v.el.height = b; } w = Math.max(w, a); h = Math.max(h, b); });
    const c = gl.domElement; if (c.width !== w || c.height !== h) gl.setSize(w, h, false); };
  const sizeObs = new ResizeObserver(size); views.forEach(v => sizeObs.observe(v.el)); size();
  const seenObs = new IntersectionObserver(es => es.forEach(e => views.find(v => v.el === e.target).on = e.isIntersecting), { rootMargin: '60px' }); views.forEach(v => seenObs.observe(v.el));
  views.forEach(v => v.el.addEventListener('pointerdown', () => { v.vel = -4.5; }));

  function draw(v, t, dt) {
    const w = v.el.width, h = v.el.height, r = v.el.getBoundingClientRect(), ease = 1 - Math.exp(-dt * 8);
    // Cursor relative to the creature's face, in canvas heights
    let mx = (mouse.x - r.left - r.width / 2) / r.height, my = (mouse.y - r.top - r.height * .45) / r.height;
    if (!mouse.seen && v.k !== 'hero') { mx = -.3; my = -.2; }
    v.lx += (Math.max(-1, Math.min(1, mx * 1.6)) - v.lx) * ease; v.ly += (Math.max(-1, Math.min(1, my * 1.6)) - v.ly) * ease;
    for (let i = 0; i < 4; i++) { v.vel += (-150 * v.sq - 9 * v.vel) * dt / 4; v.sq += v.vel * dt / 4; }
    cam.aspect = w / h; const a = Math.min(1, cam.aspect / 1.1);
    let o;
    if (v.k === 'star') {
      o = star; cam.position.set(0, 0, 6.1 / a); cam.lookAt(0, 0, 0);
      o.root.rotation.set(v.ly * .3, calm ? -.25 : Math.sin(t * .6) * .4 + v.lx * .3, .12 + (calm ? 0 : Math.sin(t * .8) * .06)); o.root.position.y = calm ? 0 : Math.sin(t * 1.1) * .05; o.root.scale.setScalar(1 + v.sq * .4);
    } else {
      o = pet; const s = v.k === 'make' ? pick : mine, p = pets[s.pet], u = o.mat.uniforms;
      cam.position.set(0, 1.5, 7.1 / a); cam.lookAt(0, 1.02, 0);
      const L = new THREE.Color(p.lit), S = new THREE.Color(p.sh); if (!v.lit) { v.lit = L; v.sh = S; } else { v.lit.lerp(L, ease * .7); v.sh.lerp(S, ease * .7); }
      u.uLit.value.copy(v.lit); u.uShade.value.copy(v.sh);
      const br = calm ? 0 : Math.sin(t * 1.9) * .012, y = 1 + v.sq * .55 + br; o.root.scale.set(1 / Math.sqrt(y), y, 1 / Math.sqrt(y)); o.root.rotation.y = v.lx * .2; o.root.rotation.z = -v.lx * .025;
      o.eye.look.value.set(v.lx * .62, -v.ly * .55, 1).normalize();
      v.blink -= dt; if (v.blink < -.18) v.blink = 2 + Math.random() * 4; o.eye.blink.value = v.blink < 0 ? Math.sin(-v.blink / .18 * Math.PI) : 0;
      for (const k in o.wear) o.wear[k].visible = k === s.wear;
      o.shadow.material.uniforms.c.value.set(v.k === 'make' ? p.sh : '#2f4497');
    }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); o.scene.updateMatrixWorld();
    const u = o.mat.uniforms; u.uT.value = calm ? 0 : t;
    // Where the cursor touches the fur
    const inside = mouse.seen && mouse.x > r.left && mouse.x < r.right && mouse.y > r.top && mouse.y < r.bottom; v.amt += ((inside ? 1 : 0) - v.amt) * ease;
    P.set((mouse.x - r.left) / r.width * 2 - 1, 1 - (mouse.y - r.top) / r.height * 2, .5).unproject(cam).sub(cam.position).normalize();
    const z = v.k === 'star' ? .45 : .95; P.multiplyScalar((z - cam.position.z) / P.z).add(cam.position); o.root.worldToLocal(P); u.uPush.value.copy(P); u.uAmt.value = v.amt;
    u.uW.value = W / Math.sqrt(quality); o.hair.geometry.instanceCount = o.hair.userData.full * quality | 0;
    gl.setViewport(0, gl.domElement.height - h, w, h); gl.render(o.scene, cam);
    v.ctx.clearRect(0, 0, w, h); v.ctx.drawImage(gl.domElement, 0, 0, w, h, 0, 0, w, h);
  }
  let last = 0, slow = 0, n = 0;
  const frame = ms => { requestAnimationFrame(frame); const gap = (ms - last) / 1000, dt = Math.min(.05, gap); last = ms;
    if (gap < .25) { slow += gap; if (++n === 40) { if (slow / n > .026 && quality > .35) quality *= .8; slow = n = 0; } } // thin the fur on slower devices
    for (const v of views) if (v.on && v.el.width > 4) draw(v, ms / 1000, dt); };
  requestAnimationFrame(frame);
}
try { start3d(); } catch (e) { // No WebGL: show the flat Pomlet instead
  $$('canvas[data-view]').forEach(c => { if (c.dataset.view === 'star') return; const s = document.createElement('div'); s.className = c.className; s.style.cssText = 'display:grid;place-items:end center;color:#fff3e2'; s.innerHTML = '<svg style="width:70%;aspect-ratio:1.25"><use href="#pom"/></svg>'; c.replaceWith(s); }); }

// --- Gliding scroll (mouse wheels and in-page links; touch keeps its native feel) ---
if (window.Lenis && !calm) {
  document.documentElement.style.scrollBehavior = 'auto';
  const glide = new Lenis({ lerp: .09, wheelMultiplier: .95 }), step = t => { glide.raf(t); requestAnimationFrame(step); }; requestAnimationFrame(step);
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return; const to = $(a.getAttribute('href')); if (!to) return;
    e.preventDefault(); to.tabIndex = -1; to.focus({ preventScroll: true }); glide.scrollTo(to, { offset: -24, duration: 1.3, easing: x => 1 - Math.pow(1 - x, 4) }); });
}

// --- Cursor ribbon ---
if (fine && !calm) {
  const c = $('#trail'), x = c.getContext('2d'), pts = []; const fit = () => { c.width = innerWidth; c.height = innerHeight; }; fit(); addEventListener('resize', fit);
  addEventListener('pointermove', e => pts.push([e.clientX, e.clientY, performance.now()]), { passive: true }); let dirty = false;
  const tick = now => { requestAnimationFrame(tick); while (pts.length && now - pts[0][2] > 380) pts.shift(); if (!pts.length && !dirty) return;
    x.clearRect(0, 0, c.width, c.height); dirty = pts.length > 0; x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round'; x.shadowColor = '#4a70cf'; x.shadowBlur = 5;
    for (let i = 1; i < pts.length; i++) { x.lineWidth = i / pts.length * 5; x.beginPath(); x.moveTo(pts[i - 1][0], pts[i - 1][1]); x.lineTo(pts[i][0], pts[i][1]); x.stroke(); }
    if (pts.length) { const [a, b] = pts[pts.length - 1], q = 11; x.beginPath(); x.moveTo(a, b - q); x.quadraticCurveTo(a, b, a + q, b); x.quadraticCurveTo(a, b, a, b + q); x.quadraticCurveTo(a, b, a - q, b); x.quadraticCurveTo(a, b, a, b - q); x.fill(); } };
  requestAnimationFrame(tick);
}
}
