/* Sistema de PCP · G3 · Vale Dourado Frutas
   - Histórico tratado (até 06/11) vem de data/g3.json (gerado por scripts/calculos.py).
   - Lançamentos feitos pelas telas vão para o Supabase (R2) ou, sem conexão, ficam no navegador.
   - Todas as fórmulas seguem o Anexo D do enunciado. */

let G = null;            // dados base
let EN = {};             // tradução PT → EN dos nomes e códigos exibidos (data/en.json)
const t = v => (v !== null && v !== undefined && EN[v]) || v;
let LANC = [];           // lançamentos [{id, tabela, dados, autor, criado_em}]
const charts = {};
const $ = s => document.querySelector(s);

/* ---------------- formatação ---------------- */
const nf = (v, d = 0) => isFinite(v) ? v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–';
const fR = v => isFinite(v) ? 'R$ ' + nf(v, 0) : '–';
const fM = v => isFinite(v) ? 'R$ ' + nf(v / 1e6, 2) + ' M' : '–';
const fP = v => isFinite(v) ? nf(v * 100, 1) + '%' : '–';
const fD = s => s ? s.split('-').reverse().join('/') : '–';
const num = v => v === '' || v === null || v === undefined ? NaN : +String(v).replace(',', '.');
// horas extras em branco no RDO contam como 0 (o formulário limpa os campos após cada lançamento)
const numOu0 = v => { const n = num(v); return isNaN(n) ? 0 : n; };

/* ---------------- acesso aos dados ---------------- */
const NUMCOLS = new Set();
function rows(t) {
  const base = G.tabelas[t] || [];
  const man = LANC.filter(l => l.tabela === t).map(l => {
    const r = { ...l.dados, _lanc: l.id, _autor: l.autor };
    for (const k in r) if (NUMCOLS.has(t + '.' + k) && r[k] !== '') r[k] = num(r[k]);
    return r;
  });
  return base.concat(man);
}
const D = () => $('#dataFiltro').value;
const ATIV = () => G.tabelas['03_atividades'];
const BASE = () => G.linha_de_base;
function duAte(data) { // nº de dias úteis do projeto até a data (inclusive)
  let n = 0;
  for (const c of G.tabelas['11_calendario']) if (c.data <= data && c.dia_util_projeto) n = Math.max(n, c.dia_util_projeto);
  return n;
}

/* ---------------- cálculos (Anexo D) ---------------- */
function calc(data) {
  const n = duAte(data);
  const prod = rows('16_rdo_producao').filter(r => r.data <= data);
  const cust = rows('20_custos_apropriados').filter(r => r.data <= data);
  const qExec = {}; prod.forEach(r => qExec[r.id_atividade] = (qExec[r.id_atividade] || 0) + num(r.quantidade_executada));
  const crAt = {}; let crSem = 0, crInd = 0;
  cust.forEach(r => {
    if (r.categoria === 'INDIRETO') { crInd += num(r.valor_rs); return; }
    if (r.id_atividade) crAt[r.id_atividade] = (crAt[r.id_atividade] || 0) + num(r.valor_rs); else crSem += num(r.valor_rs);
  });
  const at = ATIV().map(a => {
    const b = BASE().find(x => x.id_atividade === a.id_atividade);
    const pPlan = Math.min(1, Math.max(0, (n - b.es_du + 1) / b.duracao_du));
    const pReal = Math.min(1, (qExec[a.id_atividade] || 0) / a.quantidade_orcada);
    const O = b.custo_orcado_rs;
    return { ...a, b, pPlan, pReal, O, VP: O * pPlan, VA: O * pReal, CR: crAt[a.id_atividade] || 0 };
  });
  const tot = k => at.reduce((s, a) => s + a[k], 0);
  const BAC = tot('O'), VP = tot('VP'), VA = tot('VA'), CR = tot('CR') + crSem;
  return { data, n, at, BAC, VP, VA, CR, crInd, IDP: VA / VP, IDC: VA / CR, EAC: BAC / (VA / CR) };
}

function porFase(c) {
  const f = {};
  c.at.forEach(a => {
    const x = f[a.fase] = f[a.fase] || { fase: a.fase, eap: a.codigo_eap.split('.').slice(0, 2).join('.'), O: 0, VP: 0, VA: 0, CR: 0 };
    x.O += a.O; x.VP += a.VP; x.VA += a.VA; x.CR += a.CR;
  });
  return Object.values(f);
}

function ppc(data) {
  const ps = rows('21_plano_semanal').filter(r => r.data_inicio_semana <= data);
  const sem = {}, causas = {};
  ps.forEach(r => {
    const meta = num(r.meta_quantidade), real = num(r.quantidade_realizada);
    const ok = isFinite(meta) && isFinite(real) && meta > 0 ? real / meta >= 0.97   // Anexo D: concluído = ≥ 97% da meta
      : (+r.concluido === 1 || String(r.concluido).toLowerCase() === 'sim');
    const s = sem[r.semana] = sem[r.semana] || { p: 0, c: 0 };
    s.p++; if (ok) s.c++;
    if (!ok && r.causa_nao_cumprimento) causas[r.causa_nao_cumprimento] = (causas[r.causa_nao_cumprimento] || 0) + 1;
  });
  const ks = Object.keys(sem).sort();
  return { ks, sem, causas };
}

function histograma(data) {
  const cal = G.tabelas['11_calendario'].filter(c => c.dia_util_projeto);
  const real = {}, prev = {};
  rows('15_rdo_mao_de_obra').filter(r => r.data <= data).forEach(r => {
    real[r.data] = (real[r.data] || 0) + num(r.efetivo_presente);
  });
  const fim = Math.max(...BASE().map(b => b.ef_du));
  const sem = {};
  cal.filter(c => c.dia_util_projeto <= fim).forEach(c => {
    const p = BASE().filter(b => b.es_du <= c.dia_util_projeto && c.dia_util_projeto <= b.ef_du).reduce((s, b) => s + b.efetivo, 0);
    const w = sem[c.semana] = sem[c.semana] || { p: 0, r: 0, d: 0, dr: 0 };
    w.p += p; w.d++;
    if (c.data <= data) { w.r += real[c.data] || 0; w.dr++; }
  });
  const ks = Object.keys(sem).sort();
  return { ks, prev: ks.map(k => sem[k].p / sem[k].d), real: ks.map(k => sem[k].dr ? sem[k].r / sem[k].dr : null) };
}

function rup(data) {
  const hh = {}, q = {};
  rows('15_rdo_mao_de_obra').filter(r => r.data <= data).forEach(r => hh[r.id_atividade] = (hh[r.id_atividade] || 0) + num(r.horas_normais) + numOu0(r.horas_extras));
  rows('16_rdo_producao').filter(r => r.data <= data).forEach(r => q[r.id_atividade] = (q[r.id_atividade] || 0) + num(r.quantidade_executada));
  const L = ATIV().filter(a => a.rup_orcada_hh_un && hh[a.id_atividade] && q[a.id_atividade]).map(a => {
    const real = hh[a.id_atividade] / q[a.id_atividade];
    return { id: a.id_atividade, nome: a.nome_atividade, enc: a.encarregado, orc: a.rup_orcada_hh_un, real, desvio: real / a.rup_orcada_hh_un - 1, hh: hh[a.id_atividade], hhOrc: q[a.id_atividade] * a.rup_orcada_hh_un };
  }).sort((x, y) => y.desvio - x.desvio);
  const enc = {};
  L.forEach(r => { const e = enc[r.enc] = enc[r.enc] || { hh: 0, hhOrc: 0, n: 0 }; e.hh += r.hh; e.hhOrc += r.hhOrc; e.n++; });
  return { L, enc };
}

function hhTotal(data) { return rows('15_rdo_mao_de_obra').filter(r => r.data <= data).reduce((s, r) => s + num(r.horas_normais) + numOu0(r.horas_extras), 0); }

/* ---------------- dashboard ---------------- */
let REL = null; // números do relatório gerencial na data de status 13/11 (prazo previsto e cenários)
const fMil = v => 'R$ ' + nf(v / 1e3, 1) + 'k';
// faixa de decisão no topo: o que acontece sem ação × recomendação do comitê (cenário 2)
function faixaDecisao() {
  if (!REL?.prazo || !REL?.cenarios) return '';
  const P = REL.prazo, c2 = Object.entries(REL.cenarios).find(([k]) => k.startsWith('2'));
  return `<div class="decisao">
    <div class="sem"><span class="tag">No action</span> finish <b>${fD(P.fim_previsto)}</b> · <b>+${P.atraso_vs_contrato_du} working days</b> after the contract · penalty <b>${fMil(P.multa_rs)}</b></div>
    ${c2 ? `<div class="rec"><span class="tag">Recommendation</span> ${t(c2[0]).replace(/^2\.\s*/, 'scenario 2 · ')}: finish <b>${fD(c2[1].fim)}</b> · no penalty · extra cost <b>${fMil(c2[1].custo_adicional)}</b></div>` : ''}
    <div class="nota">management report forecast at the status date 13/11/2026</div>
  </div>`;
}
function kpi(l, v, cls = '', sub = '') { return `<div class="kpi ${cls}"><div class="v">${v}</div><div class="l">${l}${sub ? '<br>' + sub : ''}</div></div>`; }
const cl = (v, ok, w) => !isFinite(v) ? '' : v >= ok ? 'ok' : v >= w ? 'warn' : 'bad';

function renderDash() {
  const d = D(), c = calc(d), P = ppc(d);
  const ult = P.ks.at(-1), ppcUlt = ult ? P.sem[ult].c / P.sem[ult].p : NaN;
  const fimBase = G.du2data[G.fim_du];
  $('#kpis').innerHTML =
    kpi('Actual physical progress', fP(c.VA / c.BAC), '', 'planned ' + fP(c.VP / c.BAC)) +
    kpi('IDP = VA/VP', nf(c.IDP, 2), cl(c.IDP, .95, .85)) +
    kpi('IDC = VA/CR', nf(c.IDC, 2), cl(c.IDC, .95, .85)) +
    kpi('Actual cost (CR)', fM(c.CR), '', 'VA ' + fM(c.VA)) +
    kpi('Estimate at completion', fM(c.EAC), c.EAC > c.BAC ? 'bad' : 'ok', 'budget ' + fM(c.BAC)) +
    kpi('PPC ' + (ult || ''), fP(ppcUlt), cl(ppcUlt, .8, .6)) +
    kpi('Baseline finish', fD(fimBase), '', 'contract 23/03/2027') +
    (REL?.prazo ? kpi('Forecast finish with no action', fD(REL.prazo.fim_previsto), 'bad', `+${REL.prazo.atraso_vs_contrato_du} working days after the contract · penalty ${fMil(REL.prazo.multa_rs)}`) : '');
  $('#decisao').innerHTML = faixaDecisao();

  // curva S mensal
  const meses = [...new Set(G.tabelas['11_calendario'].map(x => x.mes))].filter(m => m <= '2027-03');
  const pts = meses.map(m => { const dd = G.tabelas['11_calendario'].filter(x => x.mes === m).at(-1).data; return { m, dd, c: calc(dd) }; });
  draw('chartS', 'line', {
    labels: pts.map(p => p.m),
    datasets: [
      { label: 'VP', data: pts.map(p => p.c.VP / 1e6), borderColor: '#6b7385', pointRadius: 0, tension: .2 },
      { label: 'VA', data: pts.map(p => p.dd <= d ? p.c.VA / 1e6 : null), borderColor: '#2e9e5b', pointRadius: 2, tension: .2 },
      { label: 'CR', data: pts.map(p => p.dd <= d ? p.c.CR / 1e6 : null), borderColor: '#c0392b', pointRadius: 2, tension: .2 }]
  });
  const ks = P.ks.slice(-16);
  draw('chartPPC', 'bar', {
    labels: ks.map(k => k.slice(5)),
    datasets: [{ label: 'PPC %', data: ks.map(k => P.sem[k].c / P.sem[k].p * 100), backgroundColor: ks.map(k => P.sem[k].c / P.sem[k].p >= .8 ? '#2e9e5b' : '#1f4d3a') },
      { type: 'line', label: 'target', data: ks.map(() => 80), borderColor: '#d4880f', pointRadius: 0 }]
  }, { scales: { y: { min: 0, max: 100 } } });
  const cs = Object.entries(P.causas).sort((a, b) => b[1] - a[1]), tot = cs.reduce((s, x) => s + x[1], 0); let acc = 0;
  draw('chartPareto', 'bar', {
    labels: cs.map(x => t(x[0])),
    datasets: [{ label: 'occurrences', data: cs.map(x => x[1]), backgroundColor: '#3b6ea5', yAxisID: 'y' },
      { type: 'line', label: 'cumulative %', data: cs.map(x => (acc += x[1]) / tot * 100), borderColor: '#c0392b', yAxisID: 'y2' }]
  }, { scales: { y: { beginAtZero: true, position: 'left' }, y2: { position: 'right', min: 0, max: 100, grid: { display: false } } } });
  const H = histograma(d);
  draw('chartHist', 'bar', {
    labels: H.ks.map(k => k.slice(2)),
    datasets: [{ label: 'actual', data: H.real, backgroundColor: '#2e9e5b' },
      { type: 'line', label: 'planned (baseline)', data: H.prev, borderColor: '#6b7385', pointRadius: 0, stepped: true },
      { type: 'line', label: 'site max. 130', data: H.ks.map(() => 130), borderColor: '#c0392b', borderDash: [4, 4], pointRadius: 0 }]
  });
  const F = porFase(c);
  draw('chartFases', 'bar', {
    labels: F.map(f => f.eap),
    datasets: [{ label: '% planned', data: F.map(f => f.VP / f.O * 100), backgroundColor: '#c9ced6' },
      { label: '% actual', data: F.map(f => f.VA / f.O * 100), backgroundColor: '#2e9e5b' }]
  }, { scales: { y: { min: 0, max: 100 } } });

  // alertas
  const al = [];
  c.at.filter(a => a.b.critica && a.pPlan - a.pReal > .05).forEach(a => al.push(`<b>Critical and late</b> ${a.id_atividade} ${a.nome_atividade}: actual ${fP(a.pReal)} × planned ${fP(a.pPlan)}`));
  if (c.IDP < .9) al.push(`<b>Schedule</b>: IDP ${nf(c.IDP, 2)} — ${fM(c.VP - c.VA)} of planned work not done`);
  if (c.IDC < 1) al.push(`<b>Cost</b>: IDC ${nf(c.IDC, 2)} — estimate at completion ${fM(c.EAC)} (${fM(c.EAC - c.BAC)} over)`);
  pedidos(d).filter(p => p.atrasado).slice(0, 5).forEach(p => al.push(`<b>Late order</b> ${p.id_pedido} ${p.id_material} (${p.id_fornecedor}) — promised ${fD(p.data_prometida)}`));
  limitesPedido(d).filter(x => x.alerta).slice(0, 5).forEach(x => al.push(`<b>Order deadline</b> ${x.mat} for ${x.ativ}: order by ${fD(x.limite)}`));
  $('#alertas').innerHTML = al.map(a => `<li>${a}</li>`).join('') || '<li>No alerts.</li>';
}
function draw(id, type, data, options = {}) {
  if (charts[id]) charts[id].destroy();
  charts[id] = new Chart(document.getElementById(id), { type, data, options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } }, ...options } });
}

/* ---------------- suprimentos e equipamentos ---------------- */
function pedidos(d) {
  return rows('18_compras_pedidos').filter(p => p.data_pedido <= d).map(p => {
    const entregue = p.data_entrega && p.data_entrega <= d;
    return { ...p, aberto: !entregue, atrasado: !entregue && p.data_prometida < d, atrasoEntrega: entregue ? diasUteis(p.data_prometida, p.data_entrega) : null };
  });
}
function diasUteis(a, b) { // dias úteis de a até b (negativo se adiantado)
  const cal = G.tabelas['11_calendario'];
  const s = a < b ? 1 : -1, [x, y] = a < b ? [a, b] : [b, a];
  return s * cal.filter(c => c.data > x && c.data <= y && +c.dia_util === 1).length;
}
function limitesPedido(d) { // itens A/B: data de uso − lead time − margem (5 du), sem pedido emitido
  const mats = Object.fromEntries(G.tabelas['08_materiais'].map(m => [m.id_material, m]));
  const ped = rows('18_compras_pedidos');
  const out = [];
  G.tabelas['09_atividade_materiais'].forEach(am => {
    const b = BASE().find(x => x.id_atividade === am.id_atividade), m = mats[am.id_material];
    if (!b || !m) return;
    const uso = b.es_du, lim = uso - m.lead_time_du - 5;
    const limite = G.du2data[Math.max(1, lim)];
    const temPedido = ped.some(p => p.id_material === am.id_material && p.id_atividade === am.id_atividade && p.data_pedido <= d);
    out.push({ mat: am.id_material, ativ: am.id_atividade, limite, alerta: !temPedido && limite <= addDias(d, 10) });
  });
  return out.sort((x, y) => x.limite < y.limite ? -1 : 1);
}
function addDias(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); }

function equipamentos(d) {
  const t = {};
  rows('17_equipamentos_apontamento').filter(r => r.data <= d).forEach(r => {
    const k = String(r.id_equipamento).split('-')[0];
    const x = t[k] = t[k] || { disp: 0, op: 0, cor: 0, prev: 0, oc: 0, f: 0, dias: 0, semAtiv: 0 };
    x.disp += num(r.horas_disponiveis); x.op += num(r.horas_operando); x.cor += num(r.horas_manutencao_corretiva);
    x.prev += num(r.horas_manutencao_preventiva); x.oc += num(r.horas_ociosas); x.f += num(r.numero_falhas) || 0; x.dias++;
    if (!r.id_atividade) x.semAtiv++;
  });
  return Object.entries(t).map(([k, x]) => ({ tipo: k, ...x, dispon: 1 - (x.cor + x.prev) / x.disp, util: x.op / x.disp, mtbf: x.f ? x.op / x.f : NaN, mttr: x.f ? x.cor / x.f : NaN }));
}

/* ---------------- tela Análises ---------------- */
function tabela(id, cab, linhas) {
  $(id).innerHTML = '<tr>' + cab.map(c => `<th>${c}</th>`).join('') + '</tr>' + linhas.join('');
}
function renderAnalises() {
  const d = D(), c = calc(d), F = porFase(c);
  const tr = (cells, cls = '') => `<tr class="${cls}">` + cells.map(x => `<td class="${typeof x === 'string' && !/^R\$|%$|^[\d.,–-]+$/.test(x) ? '' : 'num'}">${x}</td>`).join('') + '</tr>';
  const lf = F.map(f => tr([f.eap + ' ' + f.fase, fR(f.O), fP(f.VP / f.O), fP(f.VA / f.O), fR(f.VP), fR(f.VA), fR(f.CR), fR(f.VA - f.VP), fR(f.VA - f.CR), nf(f.VA / f.VP, 2), nf(f.VA / f.CR, 2)]));
  lf.push(tr(['<b>TOTAL</b>', fR(c.BAC), fP(c.VP / c.BAC), fP(c.VA / c.BAC), fR(c.VP), fR(c.VA), fR(c.CR), fR(c.VA - c.VP), fR(c.VA - c.CR), nf(c.IDP, 2), nf(c.IDC, 2)]));
  tabela('#tabFases', ['Phase', 'Budget', '% planned', '% actual', 'VP', 'VA', 'CR', 'VPr (VA−VP)', 'VC (VA−CR)', 'IDP', 'IDC'], lf);
  $('#tabFases').insertAdjacentHTML('afterend', '');
  tabela('#tabAtiv', ['Act.', 'Name', 'WBS', 'Dur. (wd)', 'Baseline start', 'Baseline finish', 'Float', '% planned', '% actual', 'VP', 'VA', 'CR'],
    c.at.map(a => tr([a.id_atividade, a.nome_atividade, a.codigo_eap, a.b.duracao_du, fD(a.b.inicio_cedo), fD(a.b.termino_cedo), a.b.folga_total_du, fP(a.pPlan), fP(a.pReal), fR(a.VP), fR(a.VA), fR(a.CR)], a.b.critica ? 'crit' : '')));

  const R = rup(d);
  const sel = R.L.length > 10 ? R.L.slice(0, 5).concat(R.L.slice(-5)) : R.L;
  tabela('#tabRup', ['Act.', 'Foreman', 'Budgeted RUP', 'Actual RUP', 'Deviation'],
    sel.map((r, i) => tr([r.id + ' ' + r.nome.slice(0, 28), r.enc, nf(r.orc, 3), nf(r.real, 3), fP(r.desvio)], r.desvio > 0 ? 'crit' : '')));
  if (R.L.length > 10) $('#tabRup').rows[6].insertAdjacentHTML('beforebegin', '<tr><td colspan="5" class="hint">… 5 worst above · 5 best below</td></tr>');
  tabela('#tabRupEnc', ['Foreman', 'Activities', 'Actual man-hours', 'Budgeted man-hours for work done', 'Actual ÷ budget'],
    Object.entries(R.enc).map(([e, x]) => tr([e, x.n, nf(x.hh, 0), nf(x.hhOrc, 0), fP(x.hh / x.hhOrc)], x.hh > x.hhOrc ? 'crit' : '')));
  const m = rows('15_rdo_mao_de_obra').filter(r => r.data <= d);
  const pv = m.reduce((s, r) => s + num(r.efetivo_previsto), 0), pr = m.reduce((s, r) => s + num(r.efetivo_presente), 0);
  $('#absent').innerHTML = `Cumulative absenteeism: <b>${fP(1 - pr / pv)}</b> (${nf(pv - pr)} absences out of ${nf(pv)} planned man-days) · Man-hours logged: <b>${nf(hhTotal(d), 1)}</b>`;

  const P = pedidos(d).filter(p => p.aberto);
  tabela('#tabPedidos', ['Order', 'Material', 'Act.', 'Supplier', 'Ordered on', 'Needed on site', 'Promised', 'Status'],
    P.map(p => tr([p.id_pedido, p.id_material, p.id_atividade, p.id_fornecedor, fD(p.data_pedido), fD(p.data_necessidade_obra), fD(p.data_prometida), p.atrasado ? 'LATE' : 'open'], p.atrasado ? 'crit' : '')));
  const fo = {};
  pedidos(d).forEach(p => { const x = fo[p.id_fornecedor] = fo[p.id_fornecedor] || { n: 0, ent: 0, atr: 0, soma: 0, abertoAtr: 0 }; x.n++; if (p.atrasoEntrega !== null) { x.ent++; x.soma += p.atrasoEntrega; if (p.atrasoEntrega > 0) x.atr++; } if (p.atrasado) x.abertoAtr++; });
  const nomes = Object.fromEntries(G.tabelas['10_fornecedores'].map(f => [f.id_fornecedor, f.nome_fornecedor]));
  tabela('#tabForn', ['Supplier', 'Orders', 'Delivered', 'Delivered late', 'Average delay (wd)', 'Late today'],
    Object.entries(fo).sort((a, b) => b[1].soma / b[1].ent - a[1].soma / a[1].ent).map(([f, x]) => tr([f + ' ' + (nomes[f] || ''), x.n, x.ent, x.atr, nf(x.soma / x.ent, 1), x.abertoAtr], x.soma / x.ent > 2 ? 'crit' : '')));
  tabela('#tabEquip', ['Type', 'Days logged', 'Available h', 'Operating h', 'Availability', 'Utilisation', 'Failures', 'MTBF (h)', 'MTTR (h)', 'Idle (h)', 'Days with no activity'],
    equipamentos(d).map(e => tr([e.tipo, e.dias, nf(e.disp, 0), nf(e.op, 0), fP(e.dispon), fP(e.util), e.f, nf(e.mtbf, 1), nf(e.mttr, 1), nf(e.oc, 0), e.semAtiv], e.util < .6 ? 'crit' : '')));
}

/* ---------------- R3 · telas de lançamento ---------------- */
const TELAS = {
  '15_rdo_mao_de_obra': 'Daily log (RDO) · labour', '16_rdo_producao': 'Daily log (RDO) · output and events',
  '17_equipamentos_apontamento': 'Equipment (daily log)', '18_compras_pedidos': 'Purchase order',
  '19_estoque_movimentos': 'Material receipt / issue', '21_plano_semanal': 'Weekly plan and close-out',
  '22_restricoes': 'Constraints (lookahead)', '23_inspecoes_qualidade': 'Quality inspection (FVS)',
  '24_ocorrencias_seguranca': 'Safety incidents', '20_custos_apropriados': 'Costs (allocation)'
};
// rótulos legíveis dos campos (o nome técnico continua o mesmo nos dados)
const ROTULO = { data: 'Date', id_atividade: 'Activity', funcao: 'Trade', efetivo_previsto: 'Planned headcount', efetivo_presente: 'Headcount present',
  horas_normais: 'Normal hours', horas_extras: 'Overtime hours', id_equipamento: 'Equipment', id_material: 'Material', id_fornecedor: 'Supplier',
  quantidade_executada: 'Quantity done', hh_retrabalho: 'Rework man-hours', observacao: 'Notes', id_pedido: 'Order', id_zona: 'Zone',
  numero_falhas: 'No. of failures', valor_rs: 'Amount (R$)', codigo_eap: 'WBS code', tipo_movimento: 'Movement type', id_pacote: 'Work package',
  meta_quantidade: 'Target', quantidade_realizada: 'Achieved', concluido: 'Completed?', causa_nao_cumprimento: 'Reason not completed',
  id_restricao: 'Constraint', tipo_restricao: 'Constraint type', id_inspecao: 'Inspection (FVS)', itens_verificados: 'Items checked',
  itens_reprovados: 'Items rejected', id_ocorrencia: 'Incident', id_lancamento: 'Entry',
  ocorrencia: 'Event', horas_perdidas_chuva: 'Hours lost to rain', horas_perdidas_equipamento: 'Hours lost to equipment', horas_paradas_material: 'Hours stopped for material',
  horas_disponiveis: 'Available hours', horas_operando: 'Operating hours', horas_manutencao_corretiva: 'Corrective maintenance hours', horas_manutencao_preventiva: 'Preventive maintenance hours',
  horas_ociosas: 'Idle hours', horimetro: 'Hour meter', data_pedido: 'Order date', data_necessidade_obra: 'Needed on site', data_prometida: 'Promised date', data_entrega: 'Delivery date',
  quantidade_pedida: 'Quantity ordered', preco_unitario_rs: 'Unit price (R$)', frete_expresso: 'Express freight?', frete_rs: 'Freight (R$)', comprador: 'Buyer', tipo_pedido: 'Order type',
  quantidade: 'Quantity', quantidade_rejeitada_fvm: 'Quantity rejected (FVM)', documento: 'Document', data_requisicao: 'Request date', data_inicio_semana: 'Week start',
  semana: 'Week', encarregado: 'Foreman', unidade: 'Unit', data_identificacao: 'Identified on', data_necessaria: 'Needed by', data_remocao: 'Removed on',
  responsavel: 'Owner', status: 'Status', descricao: 'Description', lote: 'Lot', resultado: 'Result', hh_retrabalho_estimado: 'Estimated rework man-hours',
  tipo: 'Type', funcao_envolvida: 'Trade involved', dias_perdidos: 'Days lost', categoria: 'Category', fornecedor: 'Supplier / payee',
  chuva_no_dia: 'Rain that day?', houve_hora_extra_no_dia: 'Overtime that day?' };
const rotulo = c => ROTULO[c] || (c.charAt(0).toUpperCase() + c.slice(1)).replace(/_rs$/, ' (R$)').replace(/_du$/, ' (du)').replace(/_pct$/, ' (%)').replace(/_/g, ' ');
// listas com código + nome (a pessoa escolhe pelo nome, o sistema grava o código)
const NOMES = {
  id_atividade: () => ATIV().map(a => [a.id_atividade, a.nome_atividade]),
  funcao: () => G.tabelas['05_funcoes_mao_de_obra'].map(f => [f.funcao, f.nome_funcao]),
  id_equipamento: () => G.tabelas['06_equipamentos'].map(e => [e.id_equipamento, e.descricao]),
  id_material: () => G.tabelas['08_materiais'].map(m => [m.id_material, m.descricao]),
  id_fornecedor: () => G.tabelas['10_fornecedores'].map(f => [f.id_fornecedor, f.nome_fornecedor]),
  funcao_envolvida: () => G.tabelas['05_funcoes_mao_de_obra'].map(f => [f.funcao, f.nome_funcao])
};
function renderForm() {
  const tb = $('#formTabela').value, base = G.tabelas[tb];
  const cols = Object.keys(base[0]);
  $('#form').innerHTML = cols.map(c => {
    const vals = [...new Set(base.map(r => r[c]).filter(v => v !== null && v !== ''))];
    const isNum = NUMCOLS.has(tb + '.' + c), r = rotulo(c);
    if (c.startsWith('data')) return `<label>${r}<input type="date" name="${c}" value="${c === 'data' ? localStorage.getItem('pcp_ultima_data') || '' : ''}"></label>`;
    if (NOMES[c]) return `<label>${r}<input name="${c}" list="dl_${c}" placeholder="type the code or the name"><datalist id="dl_${c}">${NOMES[c]().map(([v, n]) => `<option value="${v}">${v} · ${n}</option>`).join('')}</datalist></label>`;
    if (!isNum && vals.length && vals.length <= 40)
      return `<label>${r}<input name="${c}" list="dl_${c}"><datalist id="dl_${c}">${vals.sort().map(o => `<option value="${o}">${t(o) !== o ? t(o) : ''}</option>`).join('')}</datalist></label>`;
    return `<label>${r}<input name="${c}" ${isNum ? 'type="number" step="any"' : ''}${c === 'horas_extras' ? ' value="0"' : ''}></label>`;
  }).join('');
  renderLancTab();
}
function renderLancTab() {
  const tb = $('#formTabela').value, L = LANC.filter(l => l.tabela === tb);
  const cols = Object.keys(G.tabelas[tb][0]);
  $('#lancInfo').textContent = `(${L.length} entered · ${G.tabelas[tb].length} from history)`;
  $('#tabLanc').innerHTML = L.length ? '<tr><th></th><th>by</th>' + cols.map(c => `<th>${rotulo(c)}</th>`).join('') + '</tr>' +
    L.map(l => `<tr><td><button class="danger mini" data-id="${l.id}">x</button></td><td>${l.autor || ''}</td>` + cols.map(c => `<td>${l.dados[c] ?? ''}</td>`).join('') + '</tr>').join('')
    : '<tr><td>No entries on this form yet.</td></tr>';
  // apagar em dois cliques (sem janela de confirmação, que alguns navegadores bloqueiam)
  document.querySelectorAll('#tabLanc button').forEach(b => b.onclick = () => {
    if (b.dataset.ok) return apagar(b.dataset.id);
    b.dataset.ok = '1'; b.textContent = 'delete?'; setTimeout(() => { delete b.dataset.ok; b.textContent = 'x'; }, 4000);
  });
}
$('#btnLancar').onclick = async e => {
  e.preventDefault();
  const autor = $('#autor').value.trim();
  if (!autor) { $('#formMsg').textContent = ' enter who is submitting'; return; }
  localStorage.setItem('pcp_autor', autor);
  const dados = {}; new FormData($('#form')).forEach((v, k) => dados[k] = v);
  if ('data' in dados && !dados.data) { $('#formMsg').textContent = ' enter the date'; return; }
  if (dados.data) localStorage.setItem('pcp_ultima_data', dados.data);
  await salvar({ tabela: $('#formTabela').value, dados, autor });
  $('#formMsg').innerHTML = ` <span class="okMsg">✓ submitted by ${autor} · ${TELAS[$('#formTabela').value]}</span>`;
  $('#form').querySelectorAll('input:not([type=date])').forEach(i => i.value = i.name === 'horas_extras' ? '0' : '');
};

/* ---------------- R2 · persistência (Supabase REST) ---------------- */
const SB = { url: localStorage.getItem('sb_url') || '', key: localStorage.getItem('sb_key') || '' };
const sbOn = () => SB.url && SB.key;
// chave legada (JWT "eyJ...") vai também no Authorization; a chave nova "sb_publishable_..." só no header apikey
const sbH = () => ({ apikey: SB.key, ...(SB.key.startsWith('eyJ') ? { Authorization: 'Bearer ' + SB.key } : {}), 'Content-Type': 'application/json', Prefer: 'return=representation' });
async function carregarLanc() {
  if (sbOn()) {
    try {
      const r = await fetch(`${SB.url}/rest/v1/lancamentos?select=*&order=id`, { headers: sbH() });
      if (!r.ok) throw new Error(r.status + ' ' + await r.text());
      LANC = await r.json(); setSync('cloud ✓', true); return;
    } catch (e) { setSync('cloud ✗ (local)', false); console.error(e); }
  } else setSync('local mode', false);
  try { LANC = JSON.parse(localStorage.getItem('pcp_lanc') || '[]'); } catch { LANC = []; }
}
async function salvar(l) {
  if (sbOn()) {
    const r = await fetch(`${SB.url}/rest/v1/lancamentos`, { method: 'POST', headers: sbH(), body: JSON.stringify(l) });
    if (r.ok) { await carregarLanc(); return refresh(); }
    alert('Error saving to Supabase: ' + await r.text());
  }
  LANC.push({ ...l, id: 'L' + Date.now(), criado_em: new Date().toISOString() });
  localStorage.setItem('pcp_lanc', JSON.stringify(LANC.filter(x => String(x.id).startsWith('L'))));
  refresh();
}
async function apagar(id) {
  if (sbOn() && !String(id).startsWith('L')) {
    const r = await fetch(`${SB.url}/rest/v1/lancamentos?id=eq.${id}`, { method: 'DELETE', headers: sbH() });
    if (!r.ok) alert('Error deleting in Supabase: ' + await r.text());
  }
  else { LANC = LANC.filter(l => l.id !== id); localStorage.setItem('pcp_lanc', JSON.stringify(LANC)); }
  await carregarLanc(); refresh();
}
function setSync(t, ok) { $('#syncStatus').textContent = t; $('#syncStatus').style.background = ok ? '#2e9e5b' : 'rgba(255,255,255,.15)'; }
$('#btnSb').onclick = async () => {
  SB.url = $('#sbUrl').value.trim().replace(/\/$/, ''); SB.key = $('#sbKey').value.trim();
  localStorage.setItem('sb_url', SB.url); localStorage.setItem('sb_key', SB.key);
  await carregarLanc(); $('#sbMsg').textContent = $('#syncStatus').textContent; refresh();
};

/* ---------------- números de controle ---------------- */
function renderControle() {
  const linhas = [
    ['Rows in table 15 (no duplicates) — history', 691, G.tabelas['15_rdo_mao_de_obra'].length, 0],
    ['Man-hours logged up to 06/11/2026', 53222.4, hhTotal('2026-11-06'), 1],
    ['Direct cost allocated up to 06/11/2026', 11419304.12, calc('2026-11-06').CR, 2],
    ['Purchase orders issued up to 06/11/2026', 124, rows('18_compras_pedidos').filter(p => p.data_pedido <= '2026-11-06').length, 0],
    ['Man-hours logged up to 13/11/2026 (after field week)', 55086.8, hhTotal('2026-11-13'), 1],
    ['Direct cost allocated up to 13/11/2026 (after field week)', 11689047.31, calc('2026-11-13').CR, 2]];
  tabela('#tabControle', ['Check', 'Dossier', 'System', 'Match?'],
    linhas.map(([l, e, s, d]) => `<tr><td>${l}</td><td class="num">${nf(e, d)}</td><td class="num">${nf(s, d)}</td><td>${Math.abs(e - s) < 0.05 ? '✔' : '✘'}</td></tr>`));
}

/* ---------------- contexto para o copiloto de IA ---------------- */
// Só números já calculados pelo sistema na data selecionada: a IA lê, não calcula.
function contextoIA() {
  const data = D(), c = calc(data), r2 = v => Math.round(v * 100) / 100, pc = v => Math.round(v * 1000) / 10;
  const p = ppc(data);
  return {
    data, dia_util_projeto: c.n,
    evm: { BAC: r2(c.BAC), VP: r2(c.VP), VA: r2(c.VA), CR: r2(c.CR), IDP: r2(c.IDP), IDC: r2(c.IDC), EAC: r2(c.EAC),
      avanco_real_pct: pc(c.VA / c.BAC), avanco_previsto_pct: pc(c.VP / c.BAC) },
    atividades: c.at.map(a => ({ id: a.id_atividade, nome: a.nome_atividade, fase: a.fase, zona: a.id_zona,
      critica: !!a.b.critica, folga_du: a.b.folga_total_du, inicio_base: a.b.inicio_cedo, fim_base: a.b.termino_cedo,
      real_pct: pc(a.pReal), previsto_pct: pc(a.pPlan), orcado_rs: r2(a.O), custo_real_rs: r2(a.CR), encarregado: a.encarregado })),
    fases: porFase(c).map(f => ({ fase: f.fase, IDP: r2(f.VA / f.VP), IDC: r2(f.VA / f.CR), orcado_rs: r2(f.O) })),
    ppc_semanas: Object.fromEntries(p.ks.slice(-8).map(k => [k, pc(p.sem[k].c / p.sem[k].p)])),
    causas_nao_cumprimento: Object.fromEntries(Object.entries(p.causas).map(([k, v]) => [t(k), v])),
    // resumo pronto para "por que está atrasada?": críticas mais atrasadas + principais causas do PPC
    resumo_atraso: {
      criticas_mais_atrasadas: c.at.filter(a => a.b.critica && a.pPlan - a.pReal > 0.05).sort((a, b) => (b.pPlan - b.pReal) - (a.pPlan - a.pReal)).slice(0, 3)
        .map(a => ({ id: a.id_atividade, nome: a.nome_atividade, real_pct: pc(a.pReal), previsto_pct: pc(a.pPlan) })),
      principais_causas_ppc: Object.entries(p.causas || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([causa, n]) => ({ causa: t(causa), ocorrencias: n })),
      IDP: r2(c.IDP)
    },
    rup: rup(data).L.map(x => ({ id: x.id, encarregado: x.enc, orcada: r2(x.orc), real: r2(x.real), desvio_pct: pc(x.desvio) })),
    hh_apontadas: r2(hhTotal(data)),
    lancamentos_semana_de_campo: LANC.length,
    ...contextoRecursos(data)
  };
}

// Recursos na data selecionada (R8, R9, R10, FVS, restrições, segurança): mesmas contas da tela Análises.
function contextoRecursos(d) {
  const r2 = v => isFinite(v) ? Math.round(v * 100) / 100 : null, pc = v => isFinite(v) ? Math.round(v * 1000) / 10 : null;
  const nomes = Object.fromEntries(G.tabelas['10_fornecedores'].map(f => [f.id_fornecedor, f.nome_fornecedor]));
  // mão de obra
  const m = rows('15_rdo_mao_de_obra').filter(r => r.data <= d);
  const pv = m.reduce((s, r) => s + num(r.efetivo_previsto), 0), pr = m.reduce((s, r) => s + num(r.efetivo_presente), 0);
  const H = histograma(d), ult = H.ks.map((k, i) => [k, H.real[i], H.prev[i]]).filter(x => x[1] !== null).slice(-4);
  // suprimentos
  const P = pedidos(d), fo = {};
  P.forEach(p => { const x = fo[p.id_fornecedor] = fo[p.id_fornecedor] || { pedidos: 0, entregues: 0, entregues_com_atraso: 0, soma: 0, em_atraso_hoje: 0 };
    x.pedidos++; if (p.atrasoEntrega !== null) { x.entregues++; x.soma += p.atrasoEntrega; if (p.atrasoEntrega > 0) x.entregues_com_atraso++; } if (p.atrasado) x.em_atraso_hoje++; });
  // qualidade, restrições, segurança
  const fvs = rows('23_inspecoes_qualidade').filter(r => r.data <= d), rep = fvs.filter(r => r.resultado !== 'APROVADO');
  const restr = rows('22_restricoes').filter(r => r.data_identificacao <= d && !(r.data_remocao && r.data_remocao <= d));
  const seg = rows('24_ocorrencias_seguranca').filter(r => r.data <= d);
  return {
    mao_de_obra: { absenteismo_pct: pc(1 - pr / pv), faltas_homens_dia: r2(pv - pr), homens_dia_previstos: r2(pv),
      efetivo_medio_ultimas_semanas: ult.map(([k, real, prev]) => ({ semana: k, real: r2(real), previsto_linha_de_base: r2(prev) })), limite_canteiro: 130 },
    equipamentos: equipamentos(d).map(e => ({ tipo: e.tipo, diarias: e.dias, disponibilidade_pct: pc(e.dispon), utilizacao_pct: pc(e.util),
      falhas: e.f, mtbf_h: r2(e.mtbf), mttr_h: r2(e.mttr), horas_ociosas: r2(e.oc), dias_sem_atividade: e.semAtiv })),
    pedidos_em_aberto: P.filter(p => p.aberto).sort((a, b) => b.atrasado - a.atrasado).slice(0, 30).map(p => ({ pedido: p.id_pedido, material: p.id_material,
      atividade: p.id_atividade, fornecedor: p.id_fornecedor, necessidade_obra: p.data_necessidade_obra, prometida: p.data_prometida, atrasado: !!p.atrasado })),
    fornecedores: Object.entries(fo).map(([f, x]) => ({ fornecedor: f, nome: nomes[f] || '', pedidos: x.pedidos, entregues: x.entregues,
      entregues_com_atraso: x.entregues_com_atraso, atraso_medio_du: x.entregues ? r2(x.soma / x.entregues) : null, em_atraso_hoje: x.em_atraso_hoje })),
    pedidos_a_emitir_com_alerta: limitesPedido(d).filter(x => x.alerta).map(x => ({ material: x.mat, atividade: x.ativ, pedir_ate: x.limite })),
    qualidade_fvs: { inspecoes: fvs.length, reprovadas: rep.length, hh_retrabalho: r2(fvs.reduce((s, r) => s + (num(r.hh_retrabalho_estimado) || 0), 0)),
      reprovadas_por_atividade: rep.reduce((o, r) => (o[r.id_atividade] = (o[r.id_atividade] || 0) + 1, o), {}) },
    restricoes_abertas: restr.map(r => ({ id: r.id_restricao, atividade: r.id_atividade, tipo: r.tipo_restricao, responsavel: r.responsavel, necessaria_em: r.data_necessaria })),
    seguranca: { ocorrencias: seg.length, por_tipo: seg.reduce((o, r) => (o[r.tipo] = (o[r.tipo] || 0) + 1, o), {}), dias_perdidos: seg.reduce((s, r) => s + (num(r.dias_perdidos) || 0), 0) }
  };
}

/* ---------------- API p/ o modelo 3D e o copiloto ---------------- */
window.PCP = {
  zonas: () => G.tabelas['13_layout_zonas'],
  calc, D, fP, fD, contextoIA, t,
  datas: () => G.tabelas['11_calendario'].filter(c => c.dia_util_projeto && c.data <= '2027-03-31').map(c => c.data)
};

/* ---------------- navegação e inicialização ---------------- */
document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  document.querySelectorAll('nav button, .tab').forEach(x => x.classList.remove('active'));
  b.classList.add('active'); $('#' + b.dataset.tab).classList.add('active');
  refresh();
});
$('#dataFiltro').onchange = () => { window.dispatchEvent(new Event('pcp:data')); refresh(); };
$('#formTabela').onchange = renderForm;

function refresh() {
  const tab = document.querySelector('.tab.active').id;
  if (tab === 'dashboard') renderDash();
  if (tab === 'analises') renderAnalises();
  if (tab === 'lancamentos') renderLancTab();
  if (tab === 'config') renderControle();
  if (tab === 'modelo') window.dispatchEvent(new Event('pcp:show3d'));
}

if (window.Chart) Chart.defaults.font.size = 13; // leitura no projetor
(async function init() {
  G = await (await fetch('data/g3.json')).json();
  try { EN = await (await fetch('data/en.json')).json(); } catch { EN = {}; }
  // nomes exibidos em inglês (os códigos e as categorias usadas nos cálculos não mudam)
  [['02_eap', 'descricao'], ['03_atividades', 'nome_atividade'], ['03_atividades', 'fase'], ['05_funcoes_mao_de_obra', 'nome_funcao'], ['06_equipamentos', 'descricao'],
   ['08_materiais', 'descricao'], ['13_layout_zonas', 'nome_zona'], ['26_processo_postos', 'nome_posto'], ['21_plano_semanal', 'encarregado'], ['21_plano_semanal', 'unidade'],
   ['22_restricoes', 'responsavel'], ['20_custos_apropriados', 'fornecedor'], ['16_rdo_producao', 'observacao']]
    .forEach(([tb, col]) => (G.tabelas[tb] || []).forEach(r => { if (r[col] != null) r[col] = t(r[col]); }));
  try { REL = await (await fetch('data/copiloto.json')).json(); } catch { REL = null; }
  for (const [t, rs] of Object.entries(G.tabelas)) if (rs[0]) for (const k in rs[0]) if (rs.every(r => r[k] === null || typeof r[k] === 'number')) NUMCOLS.add(t + '.' + k);
  $('#formTabela').innerHTML = Object.entries(TELAS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  $('#autor').value = localStorage.getItem('pcp_autor') || '';
  $('#sbUrl').value = SB.url; $('#sbKey').value = SB.key;
  await carregarLanc();
  renderForm(); refresh();
  window.PCP.ready = true; window.dispatchEvent(new Event('pcp:ready'));
})();
