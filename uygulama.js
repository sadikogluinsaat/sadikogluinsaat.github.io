{
const $ = (q, k = document) => k.querySelector(q), $$ = (q, k = document) => [...k.querySelectorAll(q)];
const sayi = p => p.map(a => a.join(',')).join(' ');
const m2 = a => a + ' m²';

/* ---------- 360 tur: noktalar metre, yön kuzeyden saat yönünde derece ---------- */
const icinde = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const HOL = { no: 15, f: 'Z', tip: '' }, DAIRE = n => n === 15 ? HOL : DAIRELER.find(d => d.no === n), KAT = n => KATLAR.find(k => k.id === DAIRE(n).f);
const adi = n => n === 15 ? 'Bina girişi' : (n > 12 ? 'Dükkân ' : 'Daire ') + n, ilkOda = n => n === 15 ? 'hol1' : TURLAR[n].salon ? 'salon' : 'dukkan1';
const odaAdi = (n, k) => ({ salon: 'Salon', mutfak: 'Mutfak', banyo: 'Banyo', dus: 'Duş', antre1: 'Antre', antre2: 'Antre', dukkan1: TURLAR[n].dukkan2 ? 'Ön bölüm' : 'Dükkân', dukkan2: 'Yan bölüm', dukkan3: 'Arka bölüm', hol1: 'Koridor', hol2: 'Asansör' })[k] || (TURLAR[n].yatak2 ? 'Yatak odası ' + k.slice(-1) : 'Yatak odası');
let daire = 0, TUR = {}, odalar = [];
const tuval = $('#tuval'), gl = tuval.getContext('webgl2', { antialias: false, alpha: false }) || tuval.getContext('webgl', { antialias: false, alpha: false });
const RAD = Math.PI / 180;
let prog, yer = {}, suan = null, oncekiR = null, karisim = 1, basla = 0, yaw = 0, pitch = 0, acilim = 0, hizY = 0, hizP = 0, tut = null, istenen = null, ilk = true;
const bellek = new Map(), az = matchMedia('(prefers-reduced-motion:reduce)').matches;
function kurGL() {
  const g = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); return h; };
  prog = gl.createProgram();
  gl.attachShader(prog, g(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(prog, g(gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 v;uniform samplerCube a,b;uniform vec2 t;uniform vec2 y;uniform vec2 q;uniform float k;void main(){float dy=v.y*t.y;vec3 d=vec3(v.x*t.x,q.y-dy*q.x,q.x+dy*q.y);d=vec3(d.x*y.x+d.y*0.,d.y,d.z);float f=q.y*0.+1.;vec3 o=vec3(v.x*t.x,1.*q.x-dy*q.y,1.*q.y+dy*q.x)*f;vec3 w=vec3(o.x*y.x+o.y*y.y,-o.x*y.y+o.y*y.x,o.z);vec3 c=vec3(w.x,w.z,-w.y);gl_FragColor=vec4(mix(textureCube(a,c).rgb,textureCube(b,c).rgb,k),1.);}'));
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  for (const n of ['a', 'b', 't', 'y', 'q', 'k']) yer[n] = gl.getUniformLocation(prog, n);
  gl.uniform1i(yer.a, 0); gl.uniform1i(yer.b, 1);
}
// Tek dosyalık yayında (oda.bin) resimler paketin içinden okunur, yoksa kendi adresinden.
// İnen resim saklanır, aynı resim ikinci kez istenmez.
const adresler = new Map(); let acele = 0;
const al = ad => { if (!adresler.has(ad)) adresler.set(ad, paketten(ad).catch(e => { adresler.delete(ad); throw e; })); return adresler.get(ad); };
function kaynak(ad) {
  acele++; const p = al(ad), son = () => acele--; p.then(son, son); return p;
}
// Sırada açılabilecek resimler boş zamanda önceden iner; ekrandaki işin önüne geçmez, veri tasarrufu açıksa hiç inmez.
let onSira = [], onCalisiyor = false;
async function onden(liste) {
  if (navigator.connection?.saveData) return;
  onSira = liste.filter(ad => (!ad.endsWith('.mp4') || FILM.includes(ad)) && !adresler.has(ad)); if (onCalisiyor) return; onCalisiyor = true;
  while (onSira.length) { if (acele) { await new Promise(ok => setTimeout(ok, 60)); continue; } const ad = onSira.shift(); if (!adresler.has(ad)) await al(ad).catch(() => 0); }
  onCalisiyor = false;
}
async function paketten(ad) {
  if (ad.endsWith('.mp4') && !FILM.includes(ad)) throw new Error(ad);
  if (!window.PAKET) { const y = await fetch(ad); if (!y.ok) throw new Error(ad); return URL.createObjectURL(await y.blob()); }
  const [bas, boy, tur, dosya] = PAKET.d[ad];
  const y = await fetch(`${dosya}.bin?${PAKET.v}`, { headers: { Range: `bytes=${bas}-${bas + boy - 1}` } });
  if (!y.ok) throw new Error(ad);
  let b = await y.arrayBuffer();
  if (b.byteLength !== boy) b = b.slice(bas, bas + boy);
  return URL.createObjectURL(new Blob([b], { type: tur }));
}
const resimler = new Map();
function indir(k) {
  if (!resimler.has(k)) resimler.set(k, new Promise((ok, hata) => { const r = new Image(); r.onload = () => ok(r); r.onerror = () => hata(new Error(k)); kaynak(`tur/${k}.webp`).then(u => r.src = u, hata); }).catch(e => { resimler.delete(k); throw e; }));
  return resimler.get(k);
}
const parca = document.createElement('canvas'), pk = parca.getContext('2d', { alpha: false });
async function doku(k) {
  if (bellek.has(k)) { const d = bellek.get(k); bellek.delete(k); bellek.set(k, d); return d; }
  const r = await indir(k); await r.decode?.().catch(() => {});
  if (bellek.has(k)) return bellek.get(k);
  const M = r.naturalHeight / 2, N = M - 16, d = gl.createTexture(); parca.width = parca.height = N;
  for (let n = 0; n < 6; n++) {
    pk.drawImage(r, n % 3 * M + 8, (n / 3 | 0) * M + 8, N, N, 0, 0, N, N);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_CUBE_MAP, d);
    gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + n, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, parca);
  }
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_CUBE_MAP, a, b);
  bellek.set(k, d); resimler.delete(k);
  for (const e of [...bellek.keys()]) { if (bellek.size <= 3) break; if (e !== TUR[suan]?.r && e !== oncekiR && e !== k) { gl.deleteTexture(bellek.get(e)); bellek.delete(e); } }
  return d;
}
const olagan = () => tuval.clientHeight > tuval.clientWidth ? 88 : 72;
async function gir(k, yonunKoru) {
  if (!gl) return;
  const o = TUR[k], d = daire; istenen = d + k; if (k === suan) { if (!yonunKoru) hizala(); return; }
  const bar = $('#bar'); if (!bellek.has(o.r)) bar.style.width = '35%';
  try { await doku(o.r); }
  catch { bar.style.width = 0; $('#uyari').textContent = 'Görüntü yüklenemedi. Oda adına yeniden dokunun.'; $('#uyari').hidden = false; return; }
  if (istenen !== d + k) return; bar.style.width = 0;
  $('#uyari').hidden = true;
  oncekiR = TUR[suan]?.r || null; suan = k; karisim = oncekiR && !az ? 0 : 1; basla = performance.now();
  if (!yonunKoru || ilk) { yaw = o.yon; pitch = egim(k); acilim = olagan() + (islak(k) ? 12 : 0); hizY = hizP = 0; } ilk = false;
  bilgiGez();
  $('#gecis').replaceChildren(...Object.entries(o.git).map(([h, [x, y]]) => {
    const b = document.createElement('button'); b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V5M6 11l6-6 6 6"/></svg>';
    b.append(odaAdi(daire, h)); b.onclick = () => gir(h, true); b.nokta = [x - o.x, y - o.y, -.35]; return b;
  }));
  $$('#mini [data-o]').forEach(p => p.setAttribute('fill', +p.dataset.o === odalar.indexOf(o.plan) ? '#e6b98a' : '#74777d'));
  ciz.gerek = true;
  for (const h of Object.keys(o.git)) if (!bellek.has(TUR[h].r)) indir(TUR[h].r).catch(() => {});
}
const islak = k => k === 'banyo' || k === 'dus', egim = k => k === 'salon' ? -10 : islak(k) ? -24 : -8;
function turKur(n) {
  if (daire === n) return; daire = n; suan = null; ilk = true; resimler.clear(); TUR = structuredClone(TURLAR[n]); odalar = KAT(n).oda.filter(o => o.d === n);
  for (const k in TUR) TUR[k].plan = odalar.find(o => icinde(o.p[0], TUR[k].x * 100, TUR[k].y * 100));
  const X = odalar.flatMap(o => o.p[0].map(p => p[0])), Y = odalar.flatMap(o => o.p[0].map(p => p[1])), a = Math.min(...X) - 10, b = Math.max(...Y) + 10;
  $('#mini').innerHTML = `<svg viewBox="${a} ${-b} ${Math.max(...X) + 10 - a} ${b - Math.min(...Y) + 10}">${odalar.map((o, i) => `<polygon data-o="${i}" points="${sayi(o.p[0].map(([x, y]) => [x, -y]))}" fill="#74777d"/>`).join('')}<g id="koni"><path d="M0 0L-130 -225A260 260 0 0 1 130 -225Z" fill="#fff" opacity=".6"/><circle r="32" fill="#fff" stroke="#2b2d31" stroke-width="12"/></g></svg>`;
}
const hizala = () => { yaw = TUR[suan].yon; pitch = egim(suan); acilim = olagan() + (islak(suan) ? 12 : 0); hizY = hizP = 0; ciz.gerek = true; };
function ciz(z) {
  requestAnimationFrame(ciz);
  if ($('#gez').hidden || !suan) return;
  if (!tut && (Math.abs(hizY) + Math.abs(hizP) > .01)) { yaw += hizY; pitch += hizP; hizY *= .93; hizP *= .93; ciz.gerek = true; }
  if (karisim < 1) { karisim = Math.min(1, (z - basla) / 550); if (karisim < 0) karisim = 0; ciz.gerek = true; }
  const o = Math.min(devicePixelRatio || 1, 2.5), W = Math.round(tuval.clientWidth * o), H = Math.round(tuval.clientHeight * o);
  if (tuval.width !== W || tuval.height !== H) { tuval.width = W; tuval.height = H; ciz.gerek = true; }
  if (!ciz.gerek || !W || !H) return; ciz.gerek = false;
  pitch = Math.max(-80, Math.min(80, pitch)); const ty = Math.tan(acilim * RAD / 2), tx = ty * W / H, cy = Math.cos(yaw * RAD), sy = Math.sin(yaw * RAD), cp = Math.cos(pitch * RAD), sp = Math.sin(pitch * RAD);
  gl.viewport(0, 0, W, H);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, bellek.get(oncekiR) || bellek.get(TUR[suan].r));
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_CUBE_MAP, bellek.get(TUR[suan].r));
  gl.uniform2f(yer.t, tx, ty); gl.uniform2f(yer.y, cy, sy); gl.uniform2f(yer.q, cp, sp); gl.uniform1f(yer.k, karisim * karisim * (3 - 2 * karisim));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const w = tuval.clientWidth, h = tuval.clientHeight;
  for (const b of $('#gecis').children) {
    const [x, y, zz] = b.nokta, sag = x * cy - y * sy, on = x * sy + y * cy, ileri = on * cp + zz * sp, yuk = -on * sp + zz * cp;
    const X = (sag / ileri / tx + 1) * w / 2, Y = (1 - yuk / ileri / ty) * h / 2, g = ileri > .1 && X > 20 && X < w - 20 && Y > 60 && Y < h - 50;
    b.style.visibility = g ? 'visible' : 'hidden'; if (g) { const bw = b.offsetWidth; b.style.transform = `translate(${Math.max(8, Math.min(w - bw - 8, X - bw / 2))}px,${Y - 22}px)`; }
  }
  const kn = $('#koni'); if (kn) kn.setAttribute('transform', `translate(${TUR[suan].x * 100} ${-TUR[suan].y * 100}) rotate(${yaw})`);
}
const parmak = new Map(); let aralik = 0;
tuval.addEventListener('pointerdown', e => { tuval.setPointerCapture(e.pointerId); parmak.set(e.pointerId, [e.clientX, e.clientY]); tut = [e.clientX, e.clientY]; hizY = hizP = 0; aralik = 0; });
tuval.addEventListener('pointermove', e => {
  if (!parmak.has(e.pointerId)) return; const es = parmak.get(e.pointerId); parmak.set(e.pointerId, [e.clientX, e.clientY]);
  if (parmak.size === 2) { const [a, b] = [...parmak.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (aralik) zum(aralik / d); aralik = d; return; }
  const k = acilim / tuval.clientHeight, dy = -(e.clientX - es[0]) * k, dp = (e.clientY - es[1]) * k; yaw += dy; pitch += dp; hizY = dy * .6; hizP = dp * .6; ciz.gerek = true;
});
for (const t of ['pointerup', 'pointercancel']) tuval.addEventListener(t, e => { parmak.delete(e.pointerId); aralik = 0; if (parmak.size) hizY = hizP = 0; else tut = null; if (az) hizY = hizP = 0; });
const zum = k => { acilim = Math.max(38, Math.min(100, acilim * k)); ciz.gerek = true; };
tuval.addEventListener('wheel', e => { e.preventDefault(); zum(Math.exp(e.deltaY * .001)); }, { passive: false });
addEventListener('keydown', e => { if ($('#gez').hidden || !suan) return; const a = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key]; if (a) { yaw += a[0]; pitch += a[1]; ciz.gerek = true; } });
tuval.addEventListener('webglcontextlost', e => { e.preventDefault(); bellek.clear(); });
tuval.addEventListener('webglcontextrestored', () => { kurGL(); const k = suan; suan = oncekiR = null; if (k) gir(k, true); });
addEventListener('resize', () => { if (acilim) acilim = olagan(); ciz.gerek = true; });
$$('#zum button').forEach((b, i) => b.onclick = [() => zum(.85), () => zum(1.18), hizala][i]);
$('#mini').onclick = $('#plana').onclick = () => git(daire === 15 ? 'giris' : 'd' + daire);

/* ---------- kat planı ---------- */
const RENK = { 'Salon': '#ecd9b8', 'Yatak odası': '#dfe3d3', 'Mutfak': '#f0dccd', 'Banyo': '#d3e2e6', 'Duş': '#d3e2e6', 'Balkon': '#e4e6e2', 'Antre': '#efeae0' };
function esya(q) {
  const [a, b, c, d] = q.b, w = c - a, h = d - b, k = (x, y, W, H, f, r = 3) => `<rect x="${x}" y="${y}" width="${W}" height="${H}" rx="${r}" fill="${f}"/>`, t = q.t, el = (x, y, rx, ry, f) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
  if (t.startsWith('YATAK')) { const n = w > 120 ? 2 : 1, y = w / n; let s = k(a, b, w, h, '#fbf8f2', 6) + k(a, d - 8, w, 8, '#a5583a', 2) + k(a, b, w, h * .62, '#a9b795', 6) + k(a, b + h * .16, w, h * .24, '#c0694a', 0); for (let i = 0; i < n; i++) s += k(a + y * i + 8, d - 48, y - 16, 34, '#e6ddcd', 8); return s; }
  if (t.startsWith('Koltuk')) { const n = h > 120 ? 3 : 1, y = (h - 28) / n; let s = k(a, b, w, h, '#5b6b3d', 12); for (let i = 0; i < n; i++) s += k(a + 24, b + 14 + y * i + 1, w - 28, y - 2, '#7a8b57', 8); return s; }
  if (t === 'YEMEK MASASI') { let s = ''; for (const x of [a + w * .27, a + w * .73]) for (const y of [b - 14, d + 14]) s += k(x - 20, y - 18, 40, 36, '#d9c9ae', 9); return s + k(a, b, w, h, '#8a4b2a', 5); }
  if (t === 'SEHPA') return el(a + w * .32, (b + d) / 2, w * .32, h * .5, '#cdbfa8') + el(a + w * .8, (b + d) / 2, w * .2, h * .42, '#b8a88e');
  if (t === 'BİTKİ') return [0, 60, 120, 180, 240, 300].map(r => `<ellipse cx="0" cy="12" rx="6" ry="13" fill="#6f8f58" transform="rotate(${r})"/>`).join('') + el(0, 0, 6, 6, '#c9a27a');
  if (t.includes('KLOZET')) return el((a + c) / 2, 0, w / 2, h / 2, '#fff') + el((a + c) / 2, 0, w / 2 - 7, h / 2 - 7, '#e9eef0');
  if (t.includes('LAVABO')) return k(a, b, w, h, '#b98b62') + el((a + c) / 2, (b + d) / 2, Math.min(w * .36, 30), h * .34, '#fff');
  if (t === 'KÜVET') return k(a, b, w, h, '#fff', 6) + el((a + c) / 2, (b + d) / 2, 6, 6, '#9fb0b6');
  if (t === 'ÇAMAŞIR M.') return k(a, b, w, h, '#fff', 4) + el((a + c) / 2, 0, 17, 17, '#b9c6cc');
  if (t === 'OCAK') return k(a, b, w, h, '#2b2d33', 4) + [[.3, .3], [.7, .3], [.3, .7], [.7, .7]].map(([x, y]) => el(a + w * x, b + h * y, 8, 8, '#6d7078')).join('');
  if (/EVYE|eviye/.test(t)) return k(a, b, w, h, '#aeb4b8', 5) + k(a + 6, b + 6, w - 12, h - 12, '#dfe4e6', 4);
  if (t === 'BUZDOLABI') return k(a, b, w, h, '#b6bbbf', 4);
  if (t === 'TEZGAH') return k(a, b, w, h, '#faf7f0', 2);
  if (t === 'ÇALIŞMA KOLTUĞU') return el((a + c) / 2, (b + d) / 2, w / 2, h / 2, '#7a8b57');
  if (t === 'DUŞPANEL') return k(a, b, 3, h, '#c79a55', 0);
  if (t === 'dolap') return k(a, b, w, h, '#c49a70', 2) + `<path d="M${a} ${b + h / 2}H${c}" stroke="#96704a" stroke-width="2"/>`;
  return k(a, b, w, h, '#c49a70', 3);
}
const cevrik = q => { const r = q.a * RAD, c = Math.cos(r), s = Math.sin(r); return `matrix(${[q.s * c, q.s * s, -s, c, q.x, q.y].map(v => +v.toFixed(4)).join(' ')})`; };
function kapi(o) {
  const [r0, r1, , r3] = o.r, w = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]), d = Math.hypot(r3[0] - r0[0], r3[1] - r0[1]), u = [(r1[0] - r0[0]) / w, (r1[1] - r0[1]) / w], v = [(r3[0] - r0[0]) / d, (r3[1] - r0[1]) / d], p = (a, b) => [r0[0] + u[0] * a + v[0] * b, r0[1] + u[1] * a + v[1] * b].map(n => n.toFixed(1)).join(' ');
  if (['pen', 'bkapi', 'cam', 'vitrin'].includes(o.t)) return `<polygon points="${sayi(o.r)}" fill="#fff"/><path d="M${p(0, d / 2)}L${p(w, d / 2)}" stroke="#7fa9bd" stroke-width="7"/>`;
  let s = `<polygon points="${sayi(o.r)}" fill="${o.t === 'daire' ? '#8a4b2a' : '#fff'}"/>`;
  if (o.t === 'kapi' && o.k) { const [h, y] = o.k, x = h ? w : 0, b = y > 0 ? d : 0; s += `<path d="M${p(x, b)}L${p(x, b + y * w)}" stroke="#8a6b4a" stroke-width="5"/><path d="M${p(x, b + y * w)}A${w} ${w} 0 0 ${ (h ? 1 : 0) ^ (y > 0 ? 0 : 1) ^ (u[0] * v[1] - u[1] * v[0] > 0 ? 0 : 1) } ${p(w - x, b)}" fill="none" stroke="#8a6b4a88" stroke-width="2"/>`; }
  return s;
}
let secili = 0;
function planCiz() {
  const D = DAIRELER.find(d => d.no === secili), K = KATLAR.find(k => k.id === D.f), noktalar = K.oda.filter(o => o.d === secili).flatMap(o => o.p[0]), xs = noktalar.map(p => p[0]), ys = noktalar.map(p => p[1]);
  const x0 = Math.min(...xs) - 45, x1 = Math.max(...xs) + 75, y0 = Math.min(...ys) - 45, y1 = Math.max(...ys) + 45;
  let s = `<svg viewBox="${x0} ${-y1} ${x1 - x0} ${y1 - y0}" role="img" aria-label="${adi(secili)} planı"><g transform="scale(1 -1)">`;
  for (const o of K.oda) s += `<path d="${o.p.map(h => 'M' + h.map(p => p.join(' ')).join('L') + 'Z').join('')}" ${o.d && o.d !== secili ? `class="tik" data-d="${o.d}"` : ''} fill-rule="evenodd" fill="${o.d === secili ? RENK[o.n] || '#eee' : '#f3f1ed'}"/>`;
  for (const b of K.bas) s += `<polygon points="${sayi(b)}" fill="#e6e2da" stroke="#c9c3b8" stroke-width="2"/>`;
  const ait = q => { const [a, b, c, d] = q.b, r = q.a * RAD, X = (a + c) / 2 * q.s, Y = (b + d) / 2, x = q.x + X * Math.cos(r) - Y * Math.sin(r), y = q.y + X * Math.sin(r) + Y * Math.cos(r); let e = null, m = 1e9; for (const o of K.oda) { if (icinde(o.p[0], x, y)) return o.d; } return e; };
  for (const q of K.esya) if (ait(q) === secili) s += `<g transform="${cevrik(q)}">${esya(q)}</g>`;
  for (const w of K.duvar) s += `<polygon points="${sayi(w)}" fill="#35373c"/>`;
  for (const o of K.kapi) s += kapi(o);
  for (const L of K.kork) s += `<polyline points="${sayi(L)}" fill="none" stroke="#35373c" stroke-width="6"/>`;
  s += '</g>';
  const boy = Math.max(26, (x1 - x0) * .0265);
  for (const o of K.oda.filter(o => o.d === secili)) {
    const X = o.p[0].map(p => p[0]), Y = o.p[0].map(p => p[1]), a0 = Math.min(...X), a1 = Math.max(...X), b0 = Math.min(...Y), b1 = Math.max(...Y); let [cx, cy] = etiketYeri(o, K, a0, a1, b0, b1);
    const b = Math.min(boy, (a1 - a0) / (o.n.length * .56 + .6)), g = Math.max(o.n.length * b * .56, 7.6 * b * .52) + 14;
    s += `<g transform="translate(${cx} ${-cy})" text-anchor="middle" font-family="Figtree,sans-serif"><rect x="${-g / 2}" y="${-b * 1.12}" width="${g}" height="${b * 2.3}" rx="8" fill="#fffffff0"/><text font-size="${b}" font-weight="700" fill="#232528" y="${-b * .12}">${o.n}</text><text font-size="${b * .9}" font-weight="600" fill="#8f4f2a" y="${b * .92}">${m2(o.a)}</text></g>`;
  }
  $('#planCiz').innerHTML = s + '</svg>';
}
/* etiketi odanın eşyasız yerine koyar */
function etiketYeri(o, K, a0, a1, b0, b1) {
  const E = K.esya.map(q => { const r = q.a * RAD, P = [[q.b[0], q.b[1]], [q.b[2], q.b[3]]].map(([x, y]) => [q.x + x * q.s * Math.cos(r) - y * Math.sin(r), q.y + x * q.s * Math.sin(r) + y * Math.cos(r)]); return [Math.min(P[0][0], P[1][0]), Math.min(P[0][1], P[1][1]), Math.max(P[0][0], P[1][0]), Math.max(P[0][1], P[1][1])]; });
  const gw = Math.min(118, (a1 - a0) / 2 - 4), gh = 40, cx = (a0 + a1) / 2, cy = (b0 + b1) / 2; let en = [cx, cy], puan = 1e9;
  for (let x = a0 + gw; x <= a1 - gw + 1; x += 10) for (let y = b0 + gh; y <= b1 - gh; y += 10) {
    if (![[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([i, j]) => icinde(o.p[0], x + i * (gw - 3), y + j * (gh - 3)))) continue;
    let s = Math.hypot(x - cx, y - cy) * .25; for (const e of E) { const w = Math.min(e[2], x + gw) - Math.max(e[0], x - gw), h = Math.min(e[3], y + gh) - Math.max(e[1], y - gh); if (w > 0 && h > 0) s += w * h * .06; }
    if (s < puan) { puan = s; en = [x, y]; }
  }
  return en;
}

/* ---------- gece görünümü: ay düğmesi ---------- */
const GENIS = innerWidth >= 800 ? window.GENIS || [] : [], cepheAd = k => GENIS.includes(k) ? `genis/${k}.jpg` : `cephe_${k}.jpg`, donAd = g => (g ? 'don/n' : 'don/') + (GENIS.includes(g ? 'ndon' : 'don') ? 'w' : '');
let gece = false; const GECE = window.GECE || { cephe: [], don: [], kat: [] };
function ayYaz() {
  const d = $('#ay'), b = d.dataset.b; d.hidden = b === 'cephe' ? !GECE.cephe.length : b === 'model' ? !GECE.don.length : b === 'plan' ? !GECE.kat.includes(d.dataset.kat) : true;
  document.body.classList.toggle('gece', gece && !d.hidden); d.setAttribute('aria-pressed', gece);
}
$('#ay').onclick = () => { gece = !gece; ayYaz(); const b = $('#ay').dataset.b; if (b === 'cephe') goster(); else if (b === 'model') donKur(); else katGece(); };

// geniş ekranda dikey görüntünün iki yanı, aynı görüntünün koyu ve bulanık haliyle dolar
const fonKucuk = document.createElement('canvas'); fonKucuk.width = 12; fonKucuk.height = 8;
function fonCiz(r) {
  const w = r.naturalWidth, h = r.naturalHeight, y = Math.min(h, w / 1.6), k = fonKucuk.getContext('2d'), f = $('#fon').getContext('2d');
  k.imageSmoothingQuality = f.imageSmoothingQuality = 'high'; k.drawImage(r, 0, (h - y) / 2, w, y, 0, 0, 12, 8); f.drawImage(fonKucuk, 0, 0, 96, 60); f.fillStyle = '#17181ab8'; f.fillRect(0, 0, 96, 60);
}
/* ---------- 3D döndür: gerçekçi binanın çevresinde çekilmiş kareler ---------- */
const don = { g: { r: [] }, n: { r: [] }, get k() { return gece && GECE.don.length ? this.n : this.g; }, get r() { return this.k.r; }, aci: 0, hiz: 0, tut: null, cizili: null };
function donCiz() {
  const N = DON.length, i = ((Math.round(don.aci / 360 * N) % N) + N) % N; let en = -1, m = 1e9;
  for (let k = 0; k < N; k++) if (don.r[k]) { const f = Math.min((k - i + N) % N, (i - k + N) % N); if (f < m) { m = f; en = k; } }
  if (en < 0 || don.cizili === en) return; don.cizili = en;
  const t = $('#donTuval'), r = don.r[en]; if (t.width !== r.naturalWidth) { t.width = r.naturalWidth; t.height = r.naturalHeight; }
  t.getContext('2d').drawImage(r, 0, 0); if (!$('#model').hidden && innerWidth >= 800) $('#cephe').style.visibility = 'hidden';
}
async function donKur() {
  const T = don.k, on = donAd(T === don.n), N = DON.length; don.cizili = null; $('#donTuval').classList.toggle('gn', GENIS.includes(T === don.n ? 'ndon' : 'don')); $('#bekle').hidden = T.r.some(Boolean) || !!$('#cephe img.on'); donCiz(); $('#donBar').style.opacity = T.bitti ? 0 : 1; if (T.kuruldu) return; T.kuruldu = true;
  if (don.aci === 0) don.aci = 330;
  const ilk = ((Math.round(don.aci / 360 * N) % N) + N) % N, sira = [];
  for (const ad of [16, 8, 4, 2, 1]) for (let k = 0; k < N; k += ad) { const q = (ilk + k) % N; if (!sira.includes(q)) sira.push(q); }
  let s = 0, biten = 0;
  await isciBir(async () => { while (s < sira.length) { const k = sira[s++]; try { const u = await kaynak(`${on}${DON[k]}.webp`), r = new Image(); r.src = u; await r.decode(); T.r[k] = r; if (don.k === T) { $('#bekle').hidden = true; don.cizili = null; donCiz(); } } catch { } biten++; if (don.k === T) $('#donBar').style.width = biten / N * 100 + '%'; if (biten === N) { T.bitti = true; if (don.k === T) $('#donBar').style.opacity = 0; } } });
}
const isciBir = f => Promise.all([f(), f(), f(), f(), f()]);
const DAK = { kose: 332, sag: 29, kus: 36, arka: 152, giris: 320, bahce: 217, karsi: 0, cevre: 318 }, yakin = { s: 1, x: 0, y: 0 };
function zumYaz(yumusak) {
  const m = $('main'), W = m.clientWidth, H = m.clientHeight; yakin.s = Math.max(1, Math.min(4, yakin.s)); yakin.x = Math.min(0, Math.max(W * (1 - yakin.s), yakin.x)); yakin.y = Math.min(0, Math.max(H * (1 - yakin.s), yakin.y));
  for (const e of [$('#cephe'), $('#donTuval')]) { e.style.transition = yumusak && !az ? 'transform .3s' : 'none'; e.style.transformOrigin = `${-e.offsetLeft}px 0`; e.style.transform = yakin.s === 1 ? '' : `translate(${yakin.x}px,${yakin.y}px) scale(${yakin.s})`; }
}
const zumSifirla = y => { yakin.s = 1; yakin.x = yakin.y = 0; zumYaz(y); };
{
  const m = $('main'), P = new Map(); let ilk = null, son = 0, kaydi = false;
  const dis = () => !$('#model').hidden || (!$('#cephe').hidden && $('#plan').hidden && $('#gez').hidden), yer = e => { const k = m.getBoundingClientRect(); return [e.clientX - k.left, e.clientY - k.top]; };
  const kay = () => { if (P.size || Math.abs(don.hiz) < .02) return; don.aci += don.hiz; don.hiz *= .9; donCiz(); requestAnimationFrame(kay); };
  const basla = () => { const v = [...P.values()]; ilk = v.length === 2 ? { iki: 1, d: Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]) || 1, o: [(v[0][0] + v[1][0]) / 2, (v[0][1] + v[1][1]) / 2], ...yakin } : v.length === 1 ? { p: v[0], aci: don.aci, x: yakin.x, y: yakin.y } : null; };
  m.addEventListener('pointerdown', e => { if (!dis() || e.target.closest('button') || P.size > 1) return; m.setPointerCapture(e.pointerId); P.set(e.pointerId, yer(e)); don.hiz = 0; kaydi = false; basla(); });
  m.addEventListener('pointermove', e => {
    if (!P.has(e.pointerId)) return; P.set(e.pointerId, yer(e)); if (!ilk) return; const v = [...P.values()];
    if (ilk.iki && v.length === 2) { const o = [(v[0][0] + v[1][0]) / 2, (v[0][1] + v[1][1]) / 2]; yakin.s = Math.max(1, Math.min(4, ilk.s * Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]) / ilk.d)); yakin.x = o[0] - (ilk.o[0] - ilk.x) / ilk.s * yakin.s; yakin.y = o[1] - (ilk.o[1] - ilk.y) / ilk.s * yakin.s; kaydi = true; zumYaz(); return; }
    if (ilk.iki) return; const dx = v[0][0] - ilk.p[0], dy = v[0][1] - ilk.p[1]; if (!kaydi && Math.hypot(dx, dy) < 7) return;
    if (!kaydi) { kaydi = true; if (yakin.s === 1 && $('#model').hidden && DON.length && Math.abs(dx) > Math.abs(dy)) { don.aci = DAK[location.hash.slice(1) || 'kose'] ?? 330; ilk.aci = don.aci; git('model'); } $('#donIpucu').hidden = true; }
    if (!$('#model').hidden) { const y = ilk.aci - dx / Math.min(innerWidth, 700) * 200 / Math.sqrt(yakin.s); don.hiz = Math.max(-3, Math.min(3, (y - don.aci) * .3)); don.aci = y; donCiz(); }
    else { yakin.x = ilk.x + dx; }
    if (yakin.s > 1) { yakin.y = ilk.y + dy; zumYaz(); }
  });
  const bitir = e => { if (!P.delete(e.pointerId)) return; basla(); if (!P.size) { const t = performance.now(); if (!kaydi) { if (t - son < 350) { if (yakin.s > 1) zumSifirla(true); else { const [x, y] = yer(e); yakin.s = 2.2; yakin.x = x - x * 2.2; yakin.y = y - y * 2.2; zumYaz(true); } son = 0; } else son = t; } else if (!az && !$('#model').hidden) requestAnimationFrame(kay); } };
  m.addEventListener('pointerup', bitir); m.addEventListener('pointercancel', bitir);
  m.addEventListener('wheel', e => { if (!dis()) return; e.preventDefault(); const [x, y] = yer(e), s = Math.max(1, Math.min(4, yakin.s * Math.exp(-e.deltaY * .0015))); yakin.x = x - (x - yakin.x) / yakin.s * s; yakin.y = y - (y - yakin.y) / yakin.s * s; yakin.s = s; zumYaz(); }, { passive: false });
}

/* ---------- kat açılışı: bina o kattan kesilir, daireler üstten görünür ---------- */
const kesitHazir = k => window.KESIT && KESIT[k];
let sahneKat = null, hazirKat = null, sahneNo = 0;
const katAd = (k, s = '') => `kat/${gece && GECE.kat.includes(k) ? 'n' : ''}${k}${s}.webp`;
async function katGece() {
  const k = sahneKat, g = gece, ust = $('#ust3b'); if (!k) return;
  try { const r = await kareResim(katAd(k)); if (sahneKat !== k || g !== gece) return; if (ust.naturalWidth) $('#kare').getContext('2d').drawImage(ust, 0, 0, 640, 800); ust.classList.remove('on'); ust.src = r.src; fonCiz(r); await ust.decode().catch(() => 0); void ust.offsetWidth; ust.classList.add('on'); yanlar(); } catch { }
}
// bilgisayarda kat resminin iki yanı arsa ve çevreyle dolar; resim gelene kadar düz zemin kalır
function yanlar() {
  const y = $('#yanlar'), k = sahneKat, ad = k && (window.YANLAR || []).find(a => a === katAd(k).replace('kat/', 'kat/w')); if (!ad) { y.classList.remove('on'); y.dataset.ad = ''; return; }
  if (y.dataset.ad === ad) return; y.dataset.ad = ad; y.classList.remove('on'); kareResim(ad).then(async r => { if (y.dataset.ad !== ad) return; y.src = r.src; await y.decode().catch(() => 0); if (y.dataset.ad === ad) y.classList.add('on'); }).catch(() => 0);
}
const izdus = (M, x, y, z) => { const v = [x / 100, y / 100, z / 100, 1], s = r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2] + r[3], w = s(M[3]); return [(s(M[0]) / w + 1) / 2, (1 - s(M[1]) / w) / 2]; };
function sahneYerlestir(kat, no, hemen, film) {
  const S = $('#sahne'), bol = $('#plan').getBoundingClientRect(), genis = innerWidth >= 800, sol = genis ? 460 : 0, W = bol.width - sol, H = bol.height - (genis ? 0 : 18), M = KESIT[kat].M;
  const P = Object.entries(KESIT[kat].s).filter(([d]) => !no || +d === no).flatMap(([, g]) => g.flat()).flatMap(([x, y]) => [izdus(M, x, y, 0), izdus(M, x, y, 260)]);
  let x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1]));
  // görüntü 4:5; sahne genişliği w, yüksekliği 1.25w
  let w = Math.min((W - 20) / (x1 - x0), (H - 24) / ((y1 - y0) * 1.25)); if (!no && !film) w *= genis ? .84 : 1; else if (!genis) w = Math.max(w, bol.width, bol.height / 1.25); // kat bütünü biraz yüksekten, kesilmeden
  let X = sol + W / 2 - (x0 + x1) / 2 * w, Y = H / 2 - (y0 + y1) / 2 * w * 1.25;
  if (!genis && (no || film)) X = Math.min(0, Math.max(bol.width - w, X)); if (no || film) Y = w * 1.25 < bol.height ? (bol.height - w * 1.25) / 2 : Math.min(0, Math.max(bol.height - w * 1.25, Y));
  const T0 = 1000; S.style.transition = hemen || az ? 'none' : 'transform .8s cubic-bezier(.4,0,.2,1)'; S.style.transform = `translate(${X}px,${Y}px) scale(${w / T0})`;
  return (x, y, z = 0) => { const p = izdus(M, x, y, z); return [X + p[0] * w, Y + p[1] * w * 1.25]; };
}
function sahneYazi(kat, no, yer) {
  const E = $('#etiket'), K = KATLAR.find(k => k.id === kat), D = DAIRELER.filter(d => d.f === kat); E.replaceChildren(); E.classList.remove('on');
  $('#hayalet').innerHTML = Object.entries(KESIT[kat].s).map(([d, g]) => g.map(h => `<polygon data-d="${d}" class="${no && +d !== no ? 'soluk' : ''}" points="${h.map(([x, y]) => izdus(KESIT[kat].M, x, y, 260).map((v, i) => (v * [1000, 1250][i]).toFixed(1)).join(',')).join(' ')}"/>`).join('')).join('');
  if (!no) for (const d of D) { const [x, y] = yer(...K.et[d.no], 260), b = document.createElement('button'); b.className = 'no'; b.textContent = d.no; b.setAttribute('aria-label', adi(d.no)); b.style.left = x + 'px'; b.style.top = y + 'px'; b.onclick = () => git('d' + d.no); E.append(b); }
  else for (const o of K.oda.filter(o => o.d === no)) {
    const p = o.p[0].map(([x, y]) => yer(x, y, 260)), e = document.createElement('div'); e.innerHTML = `<b>${o.n}</b><span>${m2(o.a)}</span>`; E.append(e);
    const X = p.map(q => q[0]), Y = p.map(q => q[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), f = Math.max(...Y);
    let en = null, hx = (a + b) / 2, hy = (c + f) / 2;
    for (let boy = 11.5; boy >= 9.5 && !en; boy -= .5) {
      e.style.fontSize = boy + 'px'; const w = e.offsetWidth / 2 + 1, h = e.offsetHeight / 2 + 1, sig = (x, y) => [[-w, -h], [0, -h], [w, -h], [-w, h], [0, h], [w, h], [-w, 0], [w, 0]].every(([u, v]) => icinde(p, x + u, y + v)); let m = 1e9;
      for (let x = a + w; x <= b - w + .5; x += 2) for (let y = c + h; y <= f - h + .5; y += 2) if (sig(x, y)) { const s = Math.hypot(x - hx, y - hy); if (s < m) { m = s; en = [x, y]; } }
    }
    en ||= [hx - (o.n === 'Balkon' ? 4 : 0), hy]; e.style.left = en[0] + 'px'; e.style.top = en[1] + 'px';
  }
}
const yukle = async ad => { const u = await kaynak(ad); return new Promise((ok, red) => { const r = new Image(); r.onload = () => ok(r); r.onerror = red; r.src = u; }); };
const bekle = ms => new Promise(ok => setTimeout(ok, ms));
// bağlantı kesilirse yeniden dener
const kareResim = async ad => { for (let i = 0; ; i++) try { return await yukle(ad); } catch (e) { if (i > 2) throw e; await bekle(500 * (i + 1)); } };
const katFilm = k => `kat/${gece && GECE.kat.includes(k) ? 'n' : ''}${k}.mp4`;
const KATSIRA = ['Z', '1', '2', '3'];
// kat ekranında sıradakiler: bu katın dairelerinin salonları, komşu katlar, sonra diğer katların resimleri
const digerKatlar = (kat, no) => { const i = KATSIRA.indexOf(kat), D = no ? [no] : DAIRELER.filter(d => d.f === kat).map(d => d.no); onden([...D.map(n => `tur/${TURLAR[n][ilkOda(n)].r}.webp`), ...[i + 1, i - 1].flatMap(j => KATSIRA[j] ? [katAd(KATSIRA[j]), katFilm(KATSIRA[j])] : []), ...KATSIRA.map(k => katAd(k))]); };
// dışarıdayken sıradakiler: diğer görünüşler, sonra 3D döndürün aralıklı kareleri
const digerDislar = () => { const e = gece ? '_gece' : ''; onden([...GOR.slice(0, 8).map(([k]) => cepheAd(k + (gece && GECE.cephe.includes(k) ? '_gece' : ''))), ...DON.filter((_, i) => i % 6 === 1).map(k => `${donAd(gece && GECE.don.length)}${k}.webp`)]); };
async function sahneAc(kat, no) {
  const s = ++sahneNo, yeniKat = sahneKat !== kat, K = KESIT[kat], T = $('#kare'), ust = $('#ust3b');
  $('#etiket').classList.remove('on');
  if (yeniKat) {
    const onceki = sahneKat; sahneKat = kat; hazirKat = null; $('#hayalet').innerHTML = '';
    if (!onceki) { T.getContext('2d').clearRect(0, 0, 640, 800); $('#plan').classList.add('yuk'); }
    try {
      const net = kareResim(katAd(kat)); net.catch(() => 0);
      if (!az) {
        const f = $('#film'), u = await Promise.race([kaynak(katFilm(kat)).catch(() => ''), net.then(() => bekle(700)).then(() => '')]); if (s !== sahneNo) return;
        // film gecikirse beklenmez, kat resmi hemen açılır
        if (!u) sahneYerlestir(kat, 0, !onceki); else await new Promise((ok, red) => { const son = setTimeout(red, 3000); f.onerror = () => { clearTimeout(son); red(); }; f.oncanplay = () => { clearTimeout(son); ok(); }; f.src = u; f.load(); }).then(async () => {
          if (s !== sahneNo) return; const bitti = new Promise(ok => { f.onended = ok; setTimeout(ok, 4000); });
          await f.play(); $('#plan').classList.remove('yuk'); T.getContext('2d').clearRect(0, 0, 640, 800); ust.classList.toggle('sol', !!onceki); ust.classList.remove('on'); $('#yanlar').classList.remove('on'); $('#yanlar').dataset.ad = ''; sahneYerlestir(kat, 0, !onceki, true); await bitti; ust.classList.remove('sol');
        }).catch(() => 0); if (s !== sahneNo) return;
      }
      const r = await net; if (s !== sahneNo) return; $('#plan').classList.remove('yuk'); ust.src = r.src; fonCiz(r); await ust.decode().catch(() => 0); if (s !== sahneNo) return; ust.classList.add('on'); hazirKat = kat; yanlar();
    } catch { if (s === sahneNo) { sahneKat = null; $('#plan').classList.remove('yuk'); $('#plan').classList.remove('uc'); planCiz(); } return; }
    if (s !== sahneNo) return;
  } else if (hazirKat !== kat) {
    try { const r = await kareResim(katAd(kat)); if (s !== sahneNo) return; $('#film').pause(); ust.classList.remove('on'); $('#plan').classList.remove('yuk'); ust.src = r.src; fonCiz(r); await ust.decode().catch(() => 0); if (s !== sahneNo) return; ust.classList.add('on'); hazirKat = kat; yanlar(); } catch { return; }
  }
  const yer = sahneYerlestir(kat, no, false); sahneYazi(kat, no, yer); setTimeout(() => s === sahneNo && digerKatlar(kat, no), 600);
  setTimeout(() => s === sahneNo && $('#etiket').classList.add('on'), az ? 0 : no || !yeniKat ? 650 : 250);
}
$('#hayalet').onclick = e => { const d = e.target.dataset?.d; if (d) git('d' + d); };
addEventListener('resize', () => { if (sahneKat && !$('#plan').hidden && secili >= 0) { const no = $('#plan').dataset.no | 0; sahneYazi(sahneKat, no, sahneYerlestir(sahneKat, no, true)); $('#etiket').classList.add('on'); } });

/* ---------- görünüşler, katlar, daireler: adres #dis, #on, #k3, #d8, #g8 ---------- */
let cepheIst = '';
const GOR = [['kose', 'Sol köşe'], ['sag', 'Sağ köşe'], ['kus', 'Kuşbakışı'], ['arka', 'Arka cephe'], ['giris', 'Bina girişi'], ['bahce', 'Bahçe'], ['karsi', 'Karşı taraf'], ['cevre', 'Çevre'], ...(window.DON?.length ? [['model', '3D döndür']] : [])];
$('#cephe').innerHTML = GOR.slice(0, 8).map(([k, a]) => `<img data-k="${k}" alt="Bina, ${a}"><img data-k="${k}_gece" alt="Bina gece, ${a}">`).join('');
const KATAD = { B: 'Bodrum', Z: 'Zemin' }, dugme = (ad, basili, f) => { const b = document.createElement('button'); b.textContent = ad; b.setAttribute('aria-pressed', basili); b.onclick = f; return b; };
const git = k => { if (location.hash.slice(1) === k) goster(); else location.hash = k; };
function siraKoy(L) { const q = $('#secim'); q.replaceChildren(...L); const b = $('[aria-pressed=true]', q); if (b) q.scrollLeft = b.offsetLeft - q.clientWidth / 2 + b.offsetWidth / 2; }
const alan = n => { const d = DAIRE(n); return `Brüt <b>${m2(d.brut)}</b>, Net <b>${m2(d.net)}</b>`; };
function bilgiGez() {
  $('#bilgi h2').textContent = daire > 12 ? `${adi(daire)}${TUR.dukkan2 ? ', ' + odaAdi(daire, suan).toLowerCase() : ''}` : `${odaAdi(daire, suan)}, ${m2(TUR[suan].plan.a)}`; $('#bilgi p').innerHTML = (daire > 12 ? '' : adi(daire) + ': ') + alan(daire); $('#bilgi').hidden = false; $('#gir').hidden = true; $('#bilgi').className = 'tur'; if (daire === 15) iceriYaz('Bina girişi', 'Asansöre bin', 'asansor');
  siraKoy(Object.keys(TUR).filter(k => k !== 'antre2').map(k => dugme(odaAdi(daire, k), k === suan || (suan === 'antre2' && k === 'antre1'), () => gir(k))));
}
function goster() {
  let h = location.hash.slice(1), n = +h.slice(1), t = h[0]; if (!/^(k[Z1-3]|[dg]([1-9]|1[0-4])|g15|asansor)$/.test(h) && !GOR.some(g => g[0] === h)) { h = 'kose'; t = ''; }
  if (t === 'g' && !HAZIR.includes(n)) t = 'd';
  if (h === 'asansor') t = 'a';
  const dis = GOR.some(g => g[0] === h), kat = dis ? 'D' : t === 'k' ? h.slice(1) : t === 'a' ? 'Z' : DAIRE(n).f; const secimsiz = t === 'k' && !dis && kesitHazir(kat); if (t === 'k' && !dis) { n = DAIRELER.find(d => d.f === kat).no; t = 'd'; }
  const bolum = dis ? (h === 'model' ? 'model' : 'cephe') : t === 'a' ? 'asansor' : t === 'g' ? 'gez' : 'plan';
  if (bolum !== $('#ay').dataset.b || h !== $('#ay').dataset.h) { if (!(bolum === 'model' && $('#ay').dataset.b === 'cephe')) zumSifirla(); } $('#ay').dataset.h = h;
  $('#imza').hidden = bolum === 'gez' || bolum === 'asansor'; for (const s of ['cephe', 'model', 'plan', 'gez', 'asansor']) $('#' + s).hidden = s !== bolum && !(s === 'cephe' && bolum === 'model');
  $('#katlar').replaceChildren(dugme('Dış', kat === 'D', () => git('kose')), ...KATLAR.map(k => dugme(KATAD[k.id] || k.id + '. kat', k.id === kat, () => bolum === 'asansor' && k.id !== 'Z' ? asansorGit(k.id) : git('k' + k.id))));
  $('#not').hidden = !dis; $('#cephe').style.visibility = '';
  if (bolum !== 'plan') { sahneNo++; if (bolum !== 'gez') sahneKat = null; }
  $('#donus').hidden = !DON.length; if (bolum === 'model' && DON.length) donKur();
  const c = $('#model iframe');
  if (bolum === 'model' && !c && !DON.length) { const f = document.createElement('iframe'); f.title = '3D bina modeli'; f.src = 'model.html'; f.onload = () => $('#bekle').hidden = true; $('#model').append(f); }
  if (bolum !== 'model' && c && !DON.length) { c.remove(); $('#bekle').hidden = false; }
  $('#ay').dataset.b = bolum; $('#ay').dataset.kat = kat; ayYaz();
  $('#plana').textContent = t === 'g' && n === 15 ? 'Dışarı çık' : 'Plana dön';
  if (bolum === 'asansor') { asansorKur(); return; }
  if (dis) {
    $('#bilgi').hidden = h !== 'giris'; if (h === 'giris') iceriYaz('Bina girişi', 'İçeri gir', 'g15'); siraKoy(GOR.map(([k, a]) => dugme(a, k === h, () => git(k))));
    if (h !== 'model') {
      const ist = gece && GECE.cephe.includes(h) ? h + '_gece' : h, i = $(`#cephe img[data-k="${ist}"]`), ac = () => { if (cepheIst === ist) fonCiz(i), $$('#cephe img').forEach(q => q.classList.toggle('on', q === i)), setTimeout(() => cepheIst === ist && !$('#cephe').hidden && $('#model').hidden && digerDislar(), 500); }; cepheIst = ist;
      if (!i.dataset.y) { i.dataset.y = 1; i.onload = () => { i.dataset.y = 2; ac(); }; i.classList.toggle('gn', GENIS.includes(ist)), kaynak(cepheAd(ist)).then(u => i.src = u).catch(() => i.dataset.y = ''); } else if (i.dataset.y === '2') ac();
    }
    return;
  }
  if (bolum === 'plan') {
    secili = n; const uc = !!kesitHazir(kat); $('#plan').classList.toggle('uc', uc); $('#plan').dataset.no = secimsiz ? 0 : n;
    if (secimsiz) { $('#bilgi').hidden = true; siraKoy(DAIRELER.filter(d => d.f === kat).map(d => dugme(adi(d.no), false, () => git('d' + d.no)))); $('#secim').hidden = false; sahneAc(kat, 0); return; }
    uc ? setTimeout(() => sahneAc(kat, n)) : planCiz(); $('#bilgi').hidden = false; $('#gir').hidden = false; $('#bilgi').className = ''; $('#gir').onclick = () => git('g' + n); $('#gir').disabled = !HAZIR.includes(n); $('#gir').textContent = HAZIR.includes(n) ? 'İçeri gir' : 'Hazırlanıyor';
    $('#bilgi h2').textContent = n > 12 ? adi(n) : `${adi(n)}, ${DAIRE(n).tip}`; $('#bilgi p').innerHTML = alan(n);
    siraKoy(DAIRELER.filter(d => d.f === kat).map(d => dugme(adi(d.no), d.no === n, () => git('d' + d.no)))); $('#secim').hidden = false;
    return;
  }
  if (!gl) { $('#uyari').textContent = 'Bu telefonda 360° görüntü açılamadı.'; return; }
  turKur(n); acilim ||= olagan(); if (suan) bilgiGez(); else { $('#bilgi').hidden = true; siraKoy([]); gir(ilkOda(n)); } ciz.gerek = true;
}
function iceriYaz(b, y, k) { $('#bilgi').className = 'iceri'; $('#bilgi h2').textContent = b; $('#bilgi p').textContent = ''; $('#gir').hidden = $('#gir').disabled = false; $('#gir').textContent = y; $('#gir').onclick = () => git(k); }
/* asansör: #asansor. Kat seçilince kapı açılır, kabine girilir, katlar sayılır ve o kat açılır. */
let asIs = 0;
const bekleMs = ms => new Promise(r => setTimeout(r, ms));
function asansorKur() {
  const S = $('#asSahne'); asIs++; S.className = ''; $('#asNo').textContent = 'Z'; $$('#asSahne button').forEach(b => { b.classList.toggle('yan', false); b.onclick = () => asansorGit(b.dataset.k); });
  $('#asansor').classList.add('hazir'); $('#bilgi').hidden = false; $('#bilgi').className = 'iceri'; $('#bilgi h2').textContent = 'Asansör'; $('#bilgi p').textContent = 'Çıkmak istediğiniz kata dokunun'; $('#gir').hidden = true;
  siraKoy([dugme('Koridora dön', false, () => git('g15'))]);
  for (const k of ['1', '2', '3']) if (kesitHazir(k)) kaynak(katAd(k)).catch(() => 0);
}
async function asansorGit(k) {
  const S = $('#asSahne'); if (S.classList.contains('ac')) return;
  const is = ++asIs, dur = async ms => { await bekleMs(ms); return is === asIs && location.hash === '#asansor'; };
  $$('#asSahne button').forEach(b => b.classList.toggle('yan', b.dataset.k === k)); if (!await dur(350)) return;
  S.classList.add('ac'); if (!await dur(1150)) return;
  S.classList.add('gir'); if (!await dur(700)) return;
  for (let i = 1; i <= +k; i++) { $('#asNo').textContent = i; if (!await dur(520)) return; }
  S.classList.add('bit'); if (!await dur(380)) return; git('k' + k);
}
addEventListener('hashchange', goster);
// parmak ya da fare düğmeye değince o katın resmi inmeye başlar
$('#katlar').addEventListener(matchMedia('(hover:hover)').matches ? 'pointerover' : 'pointerdown', e => { const b = e.target.closest('button'), k = b && KATLAR[[...$('#katlar').children].indexOf(b) - 1]; if (k && kesitHazir(k.id)) { kaynak(katAd(k.id)).catch(() => 0); kaynak(katFilm(k.id)).catch(() => 0); } });
$('#planCiz').onclick = e => { const d = e.target.dataset?.d; if (d) git('d' + d); };
$('#ilAc').onclick = () => $('#iletisim').hidden = false; $('#iletisim').onclick = e => { if (e.target.id === 'iletisim' || e.target.tagName === 'BUTTON') $('#iletisim').hidden = true; };
if (gl) { kurGL(); requestAnimationFrame(ciz); }
goster();
window.__gez = { gir, durum: () => ({ daire, suan, yaw, pitch, karisim }) };
}
