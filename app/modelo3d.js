// R12 · Modelo 3D do empreendimento
// Zonas = tabela 13. Avanço da zona = média das atividades da zona ponderada pelo custo orçado (Anexo B).
// O galpão é montado peça por peça pelo avanço real de cada atividade: A08 fundações, A09 estrutura,
// A10 cobertura, A11 fechamento lateral, A12 piso.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

const el = document.getElementById('view3d'), info = document.getElementById('info3d');
const slider = document.getElementById('slider3d'), label = document.getElementById('label3d');
const glob = document.getElementById('global3d'), btnPlay = document.getElementById('play3d'), btnVista = document.getElementById('vista3d');
let renderer, labelRenderer, scene, camera, controls, group, meshes = [], ready = false, inited = false, datas = [], timer = null, vistaTopo = false;
let previsto = false; // false = avanço realizado (apontado); true = avanço previsto pela linha de base na mesma data

// 5 classes de avanço, cores bem distintas
const CLASSES = [[0.34, 0xff7043], [0.67, 0xffca28], [0.999, 0x9ccc65], [Infinity, 0x2e9d4f]];
const corClasse = p => (p === undefined || p <= 0) ? 0xdfe4ea : CLASSES.find(([lim]) => p < lim)[1];
const CURTO = { REC: 'Recepção', SEL: 'Seleção', HID: 'Hidrotérmico', EMB: 'Embalagem', EXP: 'Expedição', CAM: 'Câmaras frias',
  RES: 'Pré-resfriamento', APOIO: 'Apoio', UTIL: 'Utilidades', CANTEIRO: 'Canteiro', PATIO: 'Pátio', DOCAS: 'Docas' };
let EX = 3;   // escala vertical ×3 (botão alterna com a escala real ×1): os prédios têm 7–9 m num terreno de 205 m; sem exagero ficam achatados
const tipo = z => String(z.tipo_zona).toUpperCase();
const W = 205, L = 174.7, CX = W / 2, CZ = -L / 2;   // terreno (m); y da planta → −z do three.js
const mats = {};
const mat = (cor, op = 1) => mats[cor + '_' + op] = mats[cor + '_' + op] ||
  new THREE.MeshLambertMaterial({ color: cor, emissive: cor, emissiveIntensity: 0.28, transparent: op < 1, opacity: op, depthWrite: op === 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });

function camera3d() { camera.position.set(-22, 128, 56); controls.target.set(CX, 6, CZ + 2); controls.update(); }
function cameraTopo() { camera.position.set(CX, 290, CZ + 0.01); controls.target.set(CX, 0, CZ); controls.update(); }

function init() {
  if (inited) return; inited = true;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0xffffff);
  camera = new THREE.PerspectiveCamera(38, el.clientWidth / el.clientHeight, 1, 4000);
  renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true }); renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(el.clientWidth, el.clientHeight); el.appendChild(renderer.domElement);
  labelRenderer = new CSS2DRenderer(); labelRenderer.setSize(el.clientWidth, el.clientHeight);
  labelRenderer.domElement.className = 'labels3d'; el.appendChild(labelRenderer.domElement);
  controls = new OrbitControls(camera, renderer.domElement); controls.maxPolarAngle = Math.PI / 2.05;
  camera3d();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb0b6bf, 0.9)); scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const sol = new THREE.DirectionalLight(0xffffff, 1.0); sol.position.set(-90, 200, 140); scene.add(sol);
  const contra = new THREE.DirectionalLight(0xffffff, 0.35); contra.position.set(200, 120, -200); scene.add(contra);
  group = new THREE.Group(); scene.add(group);
  new ResizeObserver(() => {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); labelRenderer.setSize(w, h);
  }).observe(el);
  const ray = new THREE.Raycaster(), m = new THREE.Vector2();
  renderer.domElement.addEventListener('click', e => {
    const r = renderer.domElement.getBoundingClientRect();
    m.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(m, camera);
    const hit = ray.intersectObjects(meshes)[0];
    if (hit) mostrar(hit.object.userData);
  });
  (function loop() { requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); labelRenderer.render(scene, camera); })();
}

// ---------- primitivas (coordenadas da planta: x, y, base, largura, comprimento, altura) ----------
function caixa(x, y, base, w, l, h, cor, ud, op = 1, contorno = false) {
  const g = new THREE.BoxGeometry(w, h, l), m = new THREE.Mesh(g, mat(cor, op));
  m.position.set(x + w / 2, base + h / 2, -(y + l / 2)); group.add(m);
  if (contorno) {   // arestas escuras: deixam o volume legível
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0x37474f, transparent: true, opacity: 0.7 }));
    e.position.copy(m.position); group.add(e);
  }
  if (ud) { m.userData = ud; meshes.push(m); }
  return m;
}
const AZUL = 0x1565c0;
// nível que a zona deveria ter atingido na data: placa azul translúcida com contorno forte
function previstoNivel(x, y, alt, w, l) {
  caixa(x, y, alt - 0.1, w, l, 0.2, AZUL, null, 0.25);
  arame(x - 0.3, y - 0.3, alt - 0.15, w + 0.6, l + 0.6, 0.3, AZUL, 1);
}
// volume final previsto: caixa translúcida clara + arestas (mostra "quanto falta")
function fantasma(x, y, base, w, l, h, ud) {
  caixa(x, y, base, w, l, h, 0xb8c6d6, ud, 0.16);
  arame(x, y, base, w, l, h, 0x607d8b, 0.55);
}
function arame(x, y, base, w, l, h, cor = 0x7b8594, op = 0.55) {
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, l)), new THREE.LineBasicMaterial({ color: cor, transparent: true, opacity: op }));
  e.position.set(x + w / 2, base + h / 2, -(y + l / 2)); group.add(e);
}
function moldura(x, y, w, l, cor = 0xe53935, t = 1.4) {   // contorno no chão (crítica atrasada)
  caixa(x - t, y - t, 0, w + 2 * t, t, 0.8, cor); caixa(x - t, y + l, 0, w + 2 * t, t, 0.8, cor);
  caixa(x - t, y, 0, t, l, 0.8, cor); caixa(x + w, y, 0, t, l, 0.8, cor);
}
function etiqueta(texto, p, atraso, x, y, alt, extra = '') {
  const d = document.createElement('div');
  d.className = 'lbl3d' + (atraso ? ' atraso' : '') + (extra ? ' ' + extra : '');
  const cor = '#' + corClasse(p).toString(16).padStart(6, '0');
  d.innerHTML = `<i style="background:${cor}"></i><b>${texto}</b>${p === undefined ? '' : ' ' + Math.round(p * 100) + '%'}`;
  const o = new CSS2DObject(d); o.position.set(x, alt, -y); group.add(o);
}
const N = (p, n) => Math.round(Math.max(0, Math.min(1, p || 0)) * n);

// ---------- galpão montado pelas atividades ----------
function galpao(z, pa, ud) {
  const x0 = z.x_m, y0 = z.y_m, w = z.largura_x_m, l = z.comprimento_y_m, H = z.altura_m * EX;
  arame(x0, y0, 0, w, l, H, 0x546e7a, 0.6);                                   // volume previsto
  const nP = 24;                                                                // A12 piso: faixas ao longo de x
  for (let i = 0; i < N(pa.A12, nP); i++) caixa(x0 + i * w / nP, y0, 0, w / nP, l, 0.35, 0x8d969f, ud);
  const xs = Array.from({ length: 11 }, (_, i) => x0 + i * w / 10), ys = [y0, y0 + l / 2, y0 + l];
  const pilares = xs.flatMap(x => ys.map(y => [x, y]));
  pilares.slice(0, N(pa.A08, pilares.length)).forEach(([x, y]) => caixa(x - 1, y - 1, 0, 2, 2, 0.8, 0x9e9e9e, ud));   // A08
  const hC = H * Math.min(1, pa.A09 || 0);                                                                                 // A09
  if (hC > 0) pilares.forEach(([x, y]) => caixa(x - 0.4, y - 0.4, 0.8, 0.8, 0.8, hC, 0x78909c, ud));
  if ((pa.A09 || 0) >= 0.999) {                                                 // vigas de cobertura
    xs.forEach(x => caixa(x - 0.3, y0, H, 0.6, l, 0.6, 0x78909c, ud));
    caixa(x0, y0 - 0.3, H, w, 0.6, 0.6, 0x78909c, ud); caixa(x0, y0 + l - 0.3, H, w, 0.6, 0.6, 0x78909c, ud);
  }
  const nR = 20;                                                                // A10 cobertura: placas ao longo de x
  for (let i = 0; i < N(pa.A10, nR); i++) caixa(x0 + i * w / nR + 0.15, y0, H + 0.6, w / nR - 0.3, l, 0.25, 0x90caf9, ud, 0.22);
  const lados = [];                                                             // A11 fechamento: painéis no perímetro
  for (let x = x0; x < x0 + w - 0.1; x += 7.5) lados.push([x, y0 - 0.15, 7.4, 0.3]);
  for (let y = y0; y < y0 + l - 0.1; y += 7.5) lados.push([x0 + w - 0.15, y, 0.3, 7.4]);
  for (let x = x0 + w - 7.5; x > x0 - 0.1; x -= 7.5) lados.push([x, y0 + l - 0.15, 7.4, 0.3]);
  for (let y = y0 + l - 7.5; y > y0 - 0.1; y -= 7.5) lados.push([x0 - 0.15, y, 0.3, 7.4]);
  lados.slice(0, N(pa.A11, lados.length)).forEach(([x, y, a, b]) => caixa(x, y, 0.8, a, b, H - 0.8, 0xe3f2fd, ud, 0.2));
}

function avancoZonas(c) {
  const z = {};
  c.at.forEach(a => {
    if (!a.id_zona) return;
    const x = z[a.id_zona] = z[a.id_zona] || { s: 0, w: 0, ativ: [], atraso: false };
    x.s += a.O * (previsto ? a.pPlan : a.pReal); x.sp = (x.sp || 0) + a.O * a.pPlan; x.w += a.O; x.ativ.push(a);
    if (!previsto && a.b.critica && a.pPlan - a.pReal > 0.05) x.atraso = true;
  });
  for (const k in z) { z[k].p = z[k].s / z[k].w; z[k].pp = z[k].sp / z[k].w; }
  return z;
}

function mostrar(u) {
  const P = window.PCP, pc = v => Math.round(Math.max(0, Math.min(1, v || 0)) * 100);
  info.classList.remove('hidden');
  const linhas = (u.ativ || []).map(a => {
    const gap = pc(a.pPlan) - pc(a.pReal), late = gap > 5, crit = a.b.critica;
    return `<div class="atv${late && crit ? ' critAtr' : ''}">
      <div class="t"><b>${a.id_atividade}</b>${crit ? ' ★' : ''} ${a.nome_atividade.slice(0, 34)}</div>
      <div class="bar"><i class="r" style="width:${pc(a.pReal)}%;background:#${corClasse(a.pReal).toString(16).padStart(6, '0')}"></i><i class="p" style="left:${pc(a.pPlan)}%"></i></div>
      <div class="n">real <b>${P.fP(a.pReal)}</b> · previsto ${P.fP(a.pPlan)}${gap > 0 ? ` · <span class="${late ? 'neg' : ''}">−${gap} pts</span>` : ''}${a.encarregado ? ` · ${a.encarregado}` : ''}</div>
    </div>`;
  }).join('');
  info.innerHTML = `<button class="fechar" title="fechar">×</button><b>${u.id} · ${u.nome}</b>
    <div class="resumoZona">${previsto ? 'Previsto' : 'Realizado'}: <b>${u.p === undefined ? 'sem atividades' : P.fP(u.p)}</b>${u.atraso ? ' <span class="tag">crítica atrasada</span>' : ''}</div>
    ${linhas}${u.ativ?.length ? '<span class="hint">barra = realizado · traço azul = previsto na data · ★ caminho crítico</span>' : ''}`;
  info.querySelector('.fechar').onclick = () => info.classList.add('hidden');
}

function build() {
  if (!ready) return;
  init();
  const P = window.PCP, data = datas[Math.round(slider.value / 1000 * (datas.length - 1))];
  label.textContent = P.fD(data);
  const c = P.calc(data), Z = avancoZonas(c);
  const pa = Object.fromEntries(c.at.map(a => [a.id_atividade, previsto ? a.pPlan : a.pReal]));
  glob.textContent = previsto ? 'PREVISTO pela linha de base · avanço global ' + P.fP(c.VP / c.BAC) + ' (realizado ' + P.fP(c.VA / c.BAC) + ')'
                             : 'REALIZADO · avanço global ' + P.fP(c.VA / c.BAC) + ' · previsto ' + P.fP(c.VP / c.BAC);
  glob.classList.toggle('prev', previsto); el.classList.toggle('modoPrev', previsto);
  group.clear(); meshes = [];
  for (const z of P.zonas()) {
    const zz = Z[z.id_zona], p = zz?.p, pp = zz?.pp, atraso = !!(zz?.atraso && p < 0.999);
    const marca = !previsto && pp !== undefined && pp - (p || 0) > 0.02;   // mostrar onde a zona deveria estar
    const x = z.x_m, y = z.y_m, w = z.largura_x_m, l = z.comprimento_y_m, H = z.altura_m, t = tipo(z);
    const ud = { id: z.id_zona, nome: z.nome_zona, p, ativ: zz?.ativ, atraso };
    if (t === 'TERRENO') {
      caixa(x, y, -0.4, w, l, 0.4, (p ?? 0) >= 0.999 ? 0xf1f3ee : 0xeadfc6, ud);   // terraplenagem
      etiqueta('Terreno', p, atraso, x + w - 22, y + 6, 1);   // canto da frente, sempre visível
      continue;
    }
    if (t === 'EDIFICACAO') {
      galpao(z, pa, ud);
      if (atraso) moldura(x, y, w, l);
      etiqueta('Galpão', p, atraso, x + 10, y + l, H * EX + 10, 'grande');   // acima do canto de trás, longe das zonas internas
      continue;
    }
    const plano = H < 1.5;
    const base = String(z.id_zona_pai || '').toUpperCase() === 'GALPAO' ? 0.16 : 0;
    const m = 0.6;   // folga entre zonas vizinhas
    const Hz = H * EX;
    if (plano) {     // pátio, docas: fração executada ocupa parte da área
      caixa(x + m, y + m, base, w - 2 * m, l - 2 * m, 0.1, 0xe4e7eb, ud);
      const f = Math.max(0, Math.min(1, p || 0));
      if (f > 0) caixa(x + m, y + m, base + 0.1, (w - 2 * m) * f, l - 2 * m, Math.max(Hz, 0.6), corClasse(p), ud, 1, true);
      if (marca) {   // área que já deveria estar pronta: faixa azul translúcida do realizado até o previsto
        const x1 = x + m + (w - 2 * m) * f, wp = (w - 2 * m) * (Math.min(1, pp) - f), hp = Math.max(Hz, 0.6);
        caixa(x1, y + m, base + 0.1, wp, l - 2 * m, hp, AZUL, null, 0.22);
        arame(x1, y + m, base + 0.1, wp, l - 2 * m, hp, AZUL, 1);
      }
    } else {         // edificações e zonas de processo: bloco cheio até a altura proporcional ao avanço
      fantasma(x + m, y + m, base, w - 2 * m, l - 2 * m, Hz, ud);   // volume final (o que falta)
      caixa(x + m, y + m, base, w - 2 * m, l - 2 * m, 0.15, corClasse(p), ud);
      const h = Hz * Math.max(0, Math.min(1, p || 0));
      if (h > 0.05) caixa(x + m, y + m, base + 0.15, w - 2 * m, l - 2 * m, h, corClasse(p), ud, 1, true);
      if (marca) previstoNivel(x + m, y + m, base + 0.15 + Hz * Math.min(1, pp), w - 2 * m, l - 2 * m);   // nível previsto
    }
    if (atraso) moldura(x + m, y + m, w - 2 * m, l - 2 * m);
    etiqueta(CURTO[z.id_zona] || z.id_zona, p, atraso, x + w / 2, y + l / 2, (plano ? 1.5 : H * EX) + base + 2, base ? 'mini' : '');
  }
}

// slider vai só até a data de status: depois dela não há avanço real apontado
function calcDatas() { const d = window.PCP.D(); datas = window.PCP.datas().filter(x => x <= d); }
function setData(data) { const i = datas.indexOf(data); if (i >= 0) slider.value = Math.round(i / (datas.length - 1) * 1000); }
function onReady() {
  if (ready) return; calcDatas(); ready = true; setData(window.PCP.D());
  if (document.getElementById('modelo').classList.contains('active')) build();
}
window.addEventListener('pcp:ready', onReady);
if (window.PCP?.ready) onReady();
window.addEventListener('pcp:data', () => { calcDatas(); setData(window.PCP.D()); if (inited) build(); });
window.addEventListener('pcp:show3d', () => requestAnimationFrame(build));
slider.oninput = () => { stop(); build(); };

function stop() { clearInterval(timer); timer = null; btnPlay.textContent = '▶ animar'; }
btnPlay.onclick = () => {
  if (timer) return stop();
  if (+slider.value >= 1000) slider.value = 0;
  btnPlay.textContent = '❚❚ pausar';
  timer = setInterval(() => { slider.value = Math.min(1000, +slider.value + 8); build(); if (+slider.value >= 1000) stop(); }, 120);
};
document.getElementById('modo3d').onclick = e => {
  previsto = !previsto; e.target.textContent = previsto ? 'Ver realizado' : 'Ver previsto'; e.target.classList.toggle('on', previsto); build();
};
document.getElementById('escala3d').onclick = e => {
  EX = EX === 3 ? 1 : 3; e.target.textContent = EX === 3 ? 'Escala real' : 'Altura ×3'; build();
};
// modo apresentação: câmera gira devagar; para no primeiro clique/arraste
const btnApr = document.getElementById('apresentar3d');
btnApr.onclick = () => { init(); controls.autoRotate = !controls.autoRotate; controls.autoRotateSpeed = 0.7; btnApr.classList.toggle('on', controls.autoRotate); };
el.addEventListener('pointerdown', () => { if (controls?.autoRotate) { controls.autoRotate = false; btnApr.classList.remove('on'); } });
btnVista.onclick = () => { init(); vistaTopo = !vistaTopo; vistaTopo ? cameraTopo() : camera3d(); btnVista.textContent = vistaTopo ? 'Vista 3D' : 'Vista de cima'; };
document.getElementById('hoje3d').onclick = () => { stop(); setData(window.PCP.D()); build(); };
window.PCP3D_mostrar = id => { const m = meshes.find(x => x.userData.id === id); if (m) mostrar(m.userData); };   // usado nos testes
