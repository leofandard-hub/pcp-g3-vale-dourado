// Relatório gerencial (≤ 15 slides). Uso: node scripts/relatorio_gerencial.js
const path = require('path');
const fs = require('fs');
const pptxgen = require('pptxgenjs');
const { applyTheme } = require('/root/.claude/skills/synced/10559047-4394-4465-8af6-8e7b895dbe14_133e69e1-8d67-40df-b6b4-69ff0233ba50/pptx/scripts/apply_theme.js');

const ROOT = path.resolve(__dirname, '..');
const J = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/_relatorio.json'), 'utf8'));
const OUT = path.join(ROOT, 'docs/relatorio_gerencial.pptx');

const THEME = { name: 'Vale Dourado', headFontFace: 'Cambria', bodyFontFace: 'Calibri',
  colors: { dk1: '1B2A22', lt1: 'FFFFFF', dk2: '1F4D3A', lt2: 'EEF3EF', accent1: 'F2A541', accent2: '1F4D3A', accent3: 'C0392B', accent4: '6B7385', accent5: '2E9E5B', accent6: '3B6EA5', hlink: '3B6EA5', folHlink: '6B7385' } };
const HX = THEME.colors;
const br = (v, d = 0) => Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const mi = v => 'R$ ' + br(v / 1e6, 2) + ' M';
const mil = v => 'R$ ' + br(v / 1e3, 0) + 'k';
const dt = s => s.split('-').reverse().join('/');

const pres = new pptxgen();
pres.layout = 'LAYOUT_16x9';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = 'PPC Committee · Vale Dourado Frutas'; pres.author = 'Group 3';
const C = pres.SchemeColor;

pres.defineSlideMaster({ title: 'CAPA', background: { color: HX.dk2 },
  placeholders: [], objects: [] });
pres.defineSlideMaster({ title: 'CONTEUDO', background: { color: 'FFFFFF' },
  objects: [{ placeholder: { options: { name: 'title', type: 'title', x: 0.45, y: 0.22, w: 9.1, h: 0.75, fontFace: THEME.headFontFace, fontSize: 22, bold: true, color: C.text2, valign: 'top', align: 'left', margin: 0 }, text: '' } },
    { text: { text: 'ENG037 · PPC Committee · G3 Vale Dourado Frutas · status 13/11/2026', options: { x: 0.45, y: 5.3, w: 6, h: 0.25, fontSize: 9, color: C.accent4, margin: 0 } } }],
  slideNumber: { x: 9.2, y: 5.3, w: 0.4, h: 0.25, fontSize: 9, color: HX.accent4 } });

const fonte = (s, t) => s.addText('Source: ' + t, { x: 0.45, y: 5.02, w: 9.1, h: 0.25, fontSize: 10, italic: true, color: C.accent4, margin: 0, isTextBox: true });
const card = (s, x, y, w, h, rot, txt, cor) => {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: cor || C.background2 }, line: { type: 'none' }, rectRadius: 0.08, objectName: 'card ' + rot });
  s.addText([{ text: rot, options: { bold: true, color: C.text2, fontSize: 12, breakLine: true } }, { text: txt, options: { color: C.text1, fontSize: 12 } }],
    { x: x + 0.1, y: y + 0.05, w: w - 0.2, h: h - 0.1, valign: 'top', margin: 2, isTextBox: true, paraSpaceAfter: 2 });
};
const achado = (s, itens) => { // 4 cartões à direita, altura proporcional ao texto
  const linhas = itens.map(i => 1 + Math.ceil(i[1].length / 50));
  const tot = linhas.reduce((a, b) => a + b, 0), disp = 3.88 - 0.08 * (itens.length - 1);
  let y = 1.05; const hs = linhas.map(l => disp * l / tot);
  itens.forEach(([r, t], k) => { card(s, 5.6, y, 3.95, hs[k], r, t); y += hs[k] + 0.08; });
};
const chartBase = { catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt', dataLabelFontFace: '+mn-lt', catAxisLabelFontSize: 10, valAxisLabelFontSize: 10, dataLabelFontSize: 10,
  catAxisLabelColor: HX.dk1, valAxisLabelColor: HX.accent4, valGridLine: { color: 'E3E6EA', size: 0.5 }, catGridLine: { style: 'none' }, legendFontSize: 10, legendFontFace: '+mn-lt' };
const stat = (s, x, y, w, num, lab, cor) => {
  s.addText(num, { x, y, w, h: 0.6, fontFace: THEME.headFontFace, fontSize: 26, bold: true, color: cor || C.text2, margin: 0, isTextBox: true });
  s.addText(lab, { x, y: y + 0.6, w, h: 0.45, fontSize: 12, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
};

const at = i => J.atrasos[i];
const FASES = ['1.1 Design', '1.2 Site setup', '1.3 Structure', '1.4 Services', '1.5 Process equip.', '1.6 Systems', '1.7 Commission.'];
const E = J.evm, P = J.prazo, CE = J.cen, c1 = CE['1. Seguir como está'], c2 = CE['2. Recuperar o prazo'], c3 = CE['3. Replanejar (recuperação parcial)'];

// ---------- novo padrão dos slides de achado: um número de destaque + 3 linhas curtas; o detalhe vai para as notas ----------
const destaque = (s, num, lab, cor) => {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 5.6, y: 1.05, w: 3.95, h: 1.3, fill: { color: C.background2 }, line: { type: 'none' }, rectRadius: 0.08, objectName: 'destaque' });
  s.addText(num, { x: 5.75, y: 1.1, w: 3.7, h: 0.72, fontFace: THEME.headFontFace, fontSize: 38, bold: true, color: cor || C.accent3, margin: 0, valign: 'middle', isTextBox: true });
  s.addText(lab, { x: 5.75, y: 1.8, w: 3.7, h: 0.5, fontSize: 12, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
};
const linhas3 = (s, itens) => {   // [rótulo, texto] × 3, abaixo do destaque
  itens.forEach(([r, t], k) => {
    const y = 2.5 + k * 0.82;
    s.addShape(pres.shapes.RECTANGLE, { x: 5.6, y, w: 0.06, h: 0.7, fill: { color: k === 2 ? HX.accent5 : HX.dk2 }, line: { type: 'none' }, objectName: 'marca ' + r });
    s.addText([{ text: r.toUpperCase(), options: { bold: true, fontSize: 10, color: k === 2 ? HX.accent5 : HX.dk2, breakLine: true } }, { text: t, options: { fontSize: 13, color: HX.dk1 } }],
      { x: 5.75, y, w: 3.8, h: 0.72, valign: 'top', margin: 0, isTextBox: true });
  });
};
const notas = (s, quem, seg, fala, detalhe) => s.addNotes(`${quem} · ~${seg} s\n\nWHAT TO SAY\n${fala}\n\nIF ASKED (detail)\n${detalhe}`);
Object.assign(chartBase, { catAxisLabelFontSize: 12, valAxisLabelFontSize: 11, dataLabelFontSize: 12, legendFontSize: 11 });

// 1 · cover
pres.addSection({ title: 'Conclusion' });
let s = pres.addSlide({ masterName: 'CAPA', sectionTitle: 'Conclusion' });
// opening spot (5 s: the mango spins, is cut and opens) full screen; the left side of the video is dark for the text
const VID = path.join(ROOT, 'docs/img/manga_abertura.mp4'), POSTER = path.join(ROOT, 'docs/img/manga_abertura_capa.png');
if (fs.existsSync(VID)) s.addMedia({ type: 'video', path: VID, cover: 'image/png;base64,' + fs.readFileSync(POSTER).toString('base64'), x: 0, y: 0, w: 10, h: 5.625, objectName: 'opening video' });
s.addText('PPC Committee', { x: 0.55, y: 0.55, w: 4.6, h: 0.4, fontSize: 16, color: C.accent1, bold: true, margin: 0, isTextBox: true });
s.addText('The mango packing house will finish on 07/05/2027 if nothing changes. We recommend recovering the schedule.', { x: 0.55, y: 1.05, w: 4.3, h: 2.3, fontFace: THEME.headFontFace, fontSize: 22, bold: true, color: C.background1, margin: 0, valign: 'top', isTextBox: true });
s.addText('Vale Dourado Frutas · Juazeiro (BA) · status date 13/11/2026', { x: 0.55, y: 3.5, w: 4.4, h: 0.5, fontSize: 13, color: 'CFE0D6', margin: 0, isTextBox: true });
s.addText('ENG037 · Production Planning and Control · UFBA · Group 3: Léo Fandard and Raphaël Lafite · Prof. Lucas Magalhães', { x: 0.55, y: 4.6, w: 4.6, h: 0.55, fontSize: 11, color: 'CFE0D6', margin: 0, valign: 'top', isTextBox: true });
notas(s, 'LÉO', 20, 'Good evening. We are the PPC committee for the Vale Dourado packing house project in Juazeiro. The conclusion is already here: if nothing changes, the project finishes on 07/05/2027, and we recommend recovering the schedule.', 'Status date 13/11/2026; figures from the published system and the repository scripts.');

// 2 · conclusion
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Conclusion' });
s.addText('Recovering the schedule costs R$ 266k and cuts the impact from R$ 1.81 M to R$ 260k', { placeholder: 'title' });
stat(s, 0.45, 1.15, 2.9, dt(c1.fim), `finish if nothing changes: ${c1.atraso_contrato_du} working days after the contract (23/03/2027)`, C.accent3);
stat(s, 3.55, 1.15, 2.9, dt(c2.fim), 'finish with scenario 2, 2 working days before the contract', C.accent5);
stat(s, 6.65, 1.15, 2.9, mil(c2.custo_adicional), 'extra cost of scenario 2 (night shift, support, supplier follow-up)', C.text2);
s.addText([
  { text: 'What we ask the board', options: { bold: true, color: C.text2, breakLine: true } },
  { text: 'Night shift on the industrial floor (A12) and the refrigeration piping (A26), the two critical-path bottlenecks.', options: { bullet: true, breakLine: true } },
  { text: 'Pour the cold-room area first so the panel installation (A23) can start earlier.', options: { bullet: true, breakLine: true } },
  { text: 'Weekly follow-up of Vale do Aço, the process-equipment supplier (tanks, sorting line, doors, sensors).', options: { bullet: true, breakLine: true } },
  { text: 'Approve R$ 1.23 M for 2 hot-water tanks and 1 palletiser: without them the plant cannot meet peak demand.', options: { bullet: true } }],
  { x: 0.45, y: 2.45, w: 9.1, h: 2.4, fontSize: 14, color: C.text1, valign: 'top', margin: 0, paraSpaceAfter: 4, isTextBox: true });
fonte(s, 'scripts analise.py and cenarios_custos.py (tables 01, 03, 04, 07, 11, 15–21 + field reports 09–13/11).');
notas(s, 'LÉO', 60, 'We start with the decision. If nothing changes, we deliver 31 working days late. With scenario 2, a night shift on the floor and the refrigeration piping, we finish within the contract for R$ 266 thousand, against more than R$ 1.5 million in penalty and lost operating gain. And we ask for R$ 1.23 million so the plant can meet peak demand.', 'Scenario 2: finish 19/03/2027 (working day 269), 2 working days before the contract. Penalty avoided R$ 567.3k + operating gain. Cost assumptions in D12.');

// 3 · diagnosis
pres.addSection({ title: 'Diagnosis' });
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Diagnosis' });
s.addText('The project has done 39% where it should have done 67%; cost is still close to budget', { placeholder: 'title' });
const k = [[br(E.VA / E.O * 100, 1) + '%', 'actual physical progress\n(planned ' + br(E.VP / E.O * 100, 1) + '%)', C.text2], [br(E.IDP, 2), 'IDP = VA ÷ VP\nschedule', C.accent3],
  [br(E.IDC, 2), 'IDC = VA ÷ CR\ncost', C.accent1], [br(E.EAC / 1e6, 1) + ' M', 'estimate at completion, R$\n(budget ' + br(E.O / 1e6, 1) + ' M)', C.accent3], [br(J.ppc.media_ult8 * 100, 0) + '%', 'average PPC of the\nlast 8 weeks (target 80%)', C.accent3]];
k.forEach(([n, l, c], i) => stat(s, 0.45 + i * 1.84, 1.1, 1.75, n, l, c));
s.addChart(pres.charts.BAR, [
  { name: '% planned', labels: FASES, values: J.fase.map(f => +(f.VP / f.O * 100).toFixed(1)) },
  { name: '% actual', labels: FASES, values: J.fase.map(f => +(f.VA / f.O * 100).toFixed(1)) }],
  { x: 0.45, y: 2.4, w: 9.1, h: 2.55, barDir: 'col', barGrouping: 'clustered', chartColors: [HX.accent4, HX.accent5], showLegend: true, legendPos: 't', showValue: true, dataLabelPosition: 'outEnd',
    dataLabelFormatCode: '0', valAxisMaxVal: 110, valAxisHidden: true, ...chartBase });
fonte(s, 'system › Dashboard (Progress by phase, Weekly PPC) · earned value at 13/11 (Annex D): tables 12, 16, 20 + field reports; PPC: table 21 + B10.');
notas(s, 'RAPHAEL', 45, 'On 13/11 the project has done 39% where it should have done 67%: the IDP is 0.59. Cost is still close to budget, IDC 0.95. PPC over the last weeks is well below the 80% target. By phase, the delay comes from the structure and the building services.', 'Acronyms kept in Portuguese: VP = planned value, VA = earned value, CR = actual cost, IDP = schedule performance index (VA ÷ VP), IDC = cost performance index (VA ÷ CR). VP linear over working days; VA = progress × budgeted cost; CR excludes INDIRECT (Annex D). The 6 dossier control numbers match in the system.');

// 4 · schedule: 3D model actual × planned
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Diagnosis' });
s.addText(`The critical path has lost ${P.atraso_vs_base_du} working days: the structure ran late and the floor has not started`, { placeholder: 'title' });
const IMG = f => path.join(ROOT, 'docs/img', f);
s.addImage({ path: IMG('3d_realizado.png'), x: 0.7, y: 1.12, w: 4.48, h: 1.9, altText: 'System 3D model: work done on 13/11', objectName: '3D actual' });
s.addImage({ path: IMG('3d_previsto.png'), x: 0.7, y: 3.08, w: 4.48, h: 1.9, altText: 'System 3D model: work planned by the baseline on 13/11', objectName: '3D planned' });
s.addText('ACTUAL on 13/11', { x: 0.5, y: 1.08, w: 2.5, h: 0.25, fontSize: 10, bold: true, color: HX.accent3, margin: 0, isTextBox: true });
s.addText('PLANNED by the baseline on 13/11', { x: 0.5, y: 3.04, w: 3.2, h: 0.25, fontSize: 10, bold: true, color: HX.accent5, margin: 0, isTextBox: true });
destaque(s, `+${P.atraso_vs_base_du} wd`, `working days over the baseline · finish ${dt(P.fim_previsto)} (+${P.atraso_vs_contrato_du} after the contract)`);
linhas3(s, [['Today', 'Floor A12 at 0% against 97.5% planned; cold rooms and shipping still empty.'],
  ['Critical path', 'A10 → A12 → A23 → A26 → A35 → A37 → A38'],
  ['Impact', `Penalty of ${mil(P.multa_rs)} + ${mil(P.atraso_vs_contrato_du * 30900)} of lost operating gain.`]]);
notas(s, 'RAPHAEL', 60, 'At the top, what is built today in our system; at the bottom, what the baseline planned for the same day. The building is standing, but the floor has not started, and without the floor the cold-room panels and the piping cannot go in. If nothing changes, we finish on 07/05/2027, 31 working days after the contract.',
  `Delays (working days, start / finish): ${['A07', 'A08', 'A09', 'A10', 'A11'].map(i => `${i} ${at(i).ini_atraso}/${at(i).dias ?? '—'}`).join(' · ')}. A09 finished on 14/10, 26 working days after the baseline; A10 at 97.6% and A11 at 83%. Forecast: working day ${P.fim_previsto_du} (scripts/analise.py).`);
fonte(s, 'system 3D model (3D model tab, Show planned button); baseline D2; forecast: scripts/analise.py.');

// 5 · cost
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Diagnosis' });
s.addText('A IDC of 0.95 hides equipment and labour well over budget, and R$ 14 M still to be spent', { placeholder: 'title' });
const cs = J.curvaS, mes = x => ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+x[0].slice(5) - 1];
s.addChart(pres.charts.LINE, [{ name: 'VP (planned)', labels: cs.map(mes), values: cs.map(x => x[1]) },
  { name: 'VA (earned)', labels: cs.map(mes), values: cs.map(x => x[2]) }, { name: 'CR (actual)', labels: cs.map(mes), values: cs.map(x => x[3]) }],
  { x: 0.45, y: 1.05, w: 5.0, h: 3.85, chartColors: [HX.accent4, HX.accent5, HX.accent3], lineSize: 3, lineDataSymbol: 'none', showLegend: true, legendPos: 'b',
    valAxisTitle: 'R$ M', showValAxisTitle: true, valAxisTitleFontSize: 11, catAxisTitle: 'Feb 2026 → Mar 2027', showCatAxisTitle: true, catAxisTitleFontSize: 10, ...chartBase });
const N = J.nat;
destaque(s, mi(E.EAC), `estimate at completion: +${mi(E.EAC - E.O)} (+${br((E.EAC / E.O - 1) * 100, 1)}%) over budget`);
linhas3(s, [['Where it overruns', `Equipment IDC ${br(N.EQUIPAMENTO.IDC, 2)} (+${mil(N.EQUIPAMENTO.desvio)}) · labour ${br(N.MAO_DE_OBRA.IDC, 2)} (+${mil(N.MAO_DE_OBRA.desvio)})`],
  ['What the total hides', 'R$ 14 M of building services and equipment not yet costed: the IDC only measures work done.'],
  ['By phase', 'Site setup and infrastructure at IDC 0.86 (+R$ 179k); structure 0.95.']]);
notas(s, 'RAPHAEL', 45, 'On total cost we are almost on budget, IDC 0.95. But broken down by cost type, equipment and labour are well over, and most of the budget, the building services and the process equipment, has not started to be spent yet. We forecast R$ 29.6 million at completion.',
  `IDC by cost type: material ${br(N.MATERIAL.IDC, 2)}, subcontract ${br(N.SUBCONTRATO.IDC, 2)}. CR excludes INDIRECT; MISCELLANEOUS reallocated (Annex D). EAC = BAC ÷ IDC.`);
fonte(s, 'system › Dashboard (S-curve) and Analysis R5 · table 20 (excl. INDIRECT, MISC. reallocated) + B9; VA: table 12 × progress.');

// 6–12 · findings
pres.addSection({ title: 'Findings' });
const rupL = J.rup.filter(r => r.enc === 'Lúcia Farias');
const piorRup = Math.max(...J.rup.map(r => r.real / r.orc));
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Findings' });
s.addText(`Finding 1 · The structure, roofing and cladding subcontracts are up to ${br((piorRup - 1) * 100, 0)}% less productive than budgeted`, { placeholder: 'title' });
s.addChart(pres.charts.BAR, [{ name: 'Actual ÷ budgeted RUP', labels: J.rup.map(r => r.id + ' ' + r.enc.split(' ')[0]), values: J.rup.map(r => +(r.real / r.orc).toFixed(2)) }],
  { x: 0.45, y: 1.05, w: 5.0, h: 3.85, barDir: 'bar', chartColors: J.rup.map(r => r.desvio > 0.3 ? HX.accent3 : HX.accent5), showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.00',
    showLegend: false, valAxisHidden: true, catAxisOrientation: 'maxMin', invertedColors: J.rup.map(r => r.desvio > 0.3 ? HX.accent3 : HX.accent5), ...chartBase });
destaque(s, `+${br((piorRup - 1) * 100, 0)}%`, 'man-hours per unit over budget on the worst front (A10, roofing)');
linhas3(s, [['Cause', 'Subcontractor crew undersized and stopped by equipment.'],
  ['Impact', `${br(rupL.reduce((a, r) => a + r.du_perdidos, 0), 0)} crew working days lost; A09 slipped 26 working days on the critical path.`],
  ['Action · owner', 'Productivity clause in the next subcontracts (A23). Procurement / Contracts.']]);
notas(s, 'RAPHAEL', 45, 'RUP measures how many man-hours we spend per unit of work. On the structure and roofing subcontractor fronts, we spend up to 81% more than budgeted. That explains the structure delay.',
  `A09 ${br(J.rup.find(r => r.id === 'A09').real, 1)} man-hours/t against 35.2 budgeted; ${br(rupL.reduce((a, r) => a + r.hh_excedente, 0))} excess man-hours on Lúcia Farias's fronts; 8 of the 22 non-completion causes on those fronts are equipment. Actual RUP = (normal + overtime hours) ÷ quantity (tables 15 and 16).`);
fonte(s, 'system › Analysis R7 (RUP) · actual RUP = (normal + overtime man-hours) ÷ quantity done: tables 15, 16 + B2–B6; budget: table 03.');

const heRel = J.he.rup_rel_com_HE / J.he.rup_rel_sem_HE - 1;
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Findings' });
s.addText(`Finding 2 · Overtime does not speed up the work: productivity drops ${br(heRel * 100, 0)}% on overtime days`, { placeholder: 'title' });
s.addChart(pres.charts.BAR, [{ name: 'Actual ÷ budgeted RUP (median)', labels: ['Days without overtime', 'Days with overtime'], values: [+J.he.rup_rel_sem_HE.toFixed(2), +J.he.rup_rel_com_HE.toFixed(2)] }],
  { x: 0.45, y: 1.05, w: 5.0, h: 3.85, barDir: 'col', chartColors: [HX.accent5, HX.accent3], invertedColors: [HX.accent5, HX.accent3], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.00', showLegend: false, valAxisHidden: true, valAxisMinVal: 0, ...chartBase });
destaque(s, `+${br(heRel * 100, 0)}%`, 'more man-hours per unit on overtime days');
linhas3(s, [['Cause', 'Overtime used to make up for stoppages, with no work front ready.'],
  ['Impact', `${mil(J.he.custo_adicional_HE)} of 60% overtime premium paid with no schedule gain.`],
  ['Action · owner', 'Replace overtime with a night shift on critical fronts. Production eng. + HR.']]);
notas(s, 'RAPHAEL', 40, 'The natural reaction to the delay was to pay overtime. The data shows that on those days the crew produces less: fatigue and long hours with no work front ready. We paid the premium without gaining time.',
  `${br(J.he.hh_extras_total)} overtime man-hours (13% of the total). Median RUP ${br(J.he.rup_rel_com_HE, 2)}× budget with overtime and ${br(J.he.rup_rel_sem_HE, 2)}× without (tables 15, 16 and 05).`);
fonte(s, 'tables 15 (overtime by day and activity), 16 (output) and 05 (hourly cost, 60% premium).');

const eq = J.equip.slice(0, 6);
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Findings' });
s.addText(`Finding 3 · We paid ${mil(J.equip_ocioso_total)} in rental for idle equipment`, { placeholder: 'title' });
s.addChart(pres.charts.BAR, [{ name: 'Rental for idle hours (R$ k)', labels: eq.map(e => e.id_equipamento), values: eq.map(e => +(e.custo_ocioso / 1000).toFixed(1)) }],
  { x: 0.45, y: 1.05, w: 5.0, h: 3.85, barDir: 'bar', chartColors: [HX.accent1], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.0', showLegend: false, valAxisHidden: true, catAxisOrientation: 'maxMin', ...chartBase });
destaque(s, mil(J.equip_ocioso_total), 'of daily rates paid for idle equipment', HX.accent1);
linhas3(s, [['Cause', 'Equipment brought in before the work front was ready and kept with no work.'],
  ['Impact', `Equipment IDC ${br(N.EQUIPAMENTO.IDC, 2)}: +${mil(N.EQUIPAMENTO.desvio)} over budget.`],
  ['Action · owner', 'Mobilise only with a front ready; return idle aerial platforms; replace MUN-01. Equipment eng.']]);
notas(s, 'RAPHAEL', 45, 'Equipment stands idle much of the time, but the rate is paid per day. The clearest case: the aerial work platforms waiting for the roof panels to arrive. That is money going out with nothing produced.',
  'Average utilisation 50% to 70%. MUN-01: 8 failures and 18 days not operating. PTA-01 and PTA-02 (aerial work platforms): 19 days not operating, 4 of them in the field week waiting for roof panels. Idle cost = idle hours ÷ 8 × daily rate (tables 17 and 06). See D5.');
fonte(s, 'system › Analysis R10 (Equipment) · tables 17 and 06 + B2–B6; idle cost = idle hours ÷ 8 × daily rate.');

const NOMEF = { F10: 'Vale do Aço', F05: 'Coberturas Nordeste', F04: 'Metalúrgica Paraguaçu', F03: 'Britas Santa Luz', F02: 'Aços Bahia', F12: 'Preço Bom', F01: 'Concreteira Recôncavo', F06: 'Elétrica Dois de Julho', F07: 'Hidrotec', F08: 'Acabamentos Itapuã' };
const fr = J.forn.slice().sort((a, b) => b.atraso_medio - a.atraso_medio).slice(0, 6);
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Findings' });
s.addText('Finding 4 · The process equipment supplier is 11 working days late on average', { placeholder: 'title' });
s.addChart(pres.charts.BAR, [{ name: 'Average delivery delay (working days)', labels: fr.map(f => NOMEF[f.id_fornecedor] || f.id_fornecedor), values: fr.map(f => +(+f.atraso_medio).toFixed(1)) }],
  { x: 0.45, y: 1.05, w: 5.0, h: 3.85, barDir: 'bar', chartColors: [HX.accent3], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.0', showLegend: false, valAxisHidden: true, catAxisOrientation: 'maxMin', ...chartBase });
destaque(s, `${br(fr[0].atraso_medio, 1)} wd`, `average delay of ${NOMEF[fr[0].id_fornecedor]} · ${fr[0].atrasados_hoje} orders overdue on 13/11`);
linhas3(s, [['Cause', `${J.ped_tardios} orders placed later than the lead time; no expediting.`],
  ['Impact', '5 overdue orders block A24 and A28–A31; each critical-path day costs R$ 49.2k.'],
  ['Action · owner', 'Weekly follow-up and factory inspection at Vale do Aço. Procurement.']]);
notas(s, 'RAPHAEL', 45, 'Vale do Aço is our process-equipment supplier. It has more than 10 million reais in orders, and it delivers 11 working days late on average. Today it has overdue orders for the tanks, the sorting line, the doors and the sensors. They will become critical as soon as the floor is done.',
  'Vale do Aço = supplier code F10 in the system (R$ 10.3 M in orders). The A10 roof panels (F05) arrived 16 days after they were needed. Delay = delivery × promised date in working days (tables 18 and 11); lead time: table 08. See D6.');
fonte(s, 'system › Analysis R9 (Delay by supplier) · table 18 (promised × delivered, working days from table 11), table 08 (lead time); B7.');

const pp = J.ppc_sem.slice(-17);   // mesmas semanas e cores do gráfico "Weekly PPC" do sistema
const lbl = pp.map(x => x[0].slice(6)), pct = pp.map(x => +(x[1] * 100).toFixed(0));
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Findings' });
s.addText(`Finding 5 · The weekly plan is no longer reliable: PPC fell from ${br(J.ppc.media_prim8 * 100, 0)}% to ${br(J.ppc.media_ult8 * 100, 0)}%`, { placeholder: 'title' });
s.addChart([{ type: pres.charts.BAR, data: [{ name: 'PPC ≥ 80%', labels: lbl, values: pct.map(v => v >= 80 ? v : 0) }, { name: 'PPC < 80%', labels: lbl, values: pct.map(v => v < 80 ? v : 0) }],
    options: { barGrouping: 'stacked', chartColors: ['2E9E5B', '1F4D3A'], barGapWidthPct: 45 } },
  { type: pres.charts.LINE, data: [{ name: 'Target 80%', labels: lbl, values: pct.map(() => 80) }], options: { chartColors: ['D4880F'], lineSize: 2.5, lineDataSymbol: 'none' } }],
  { x: 0.45, y: 1.05, w: 5.0, h: 3.85, showLegend: true, legendPos: 'b', valAxisMaxVal: 100, valAxisMinVal: 0, showValue: false, catAxisTitle: 'Week (2026) · same chart as the system Dashboard', showCatAxisTitle: true, catAxisTitleFontSize: 10, ...chartBase });
const cz = J.ppc.causas;
destaque(s, `${br(J.ppc.media_prim8 * 100, 0)}% → ${br(J.ppc.media_ult8 * 100, 0)}%`, 'average PPC: first 8 × last 8 weeks (target 80%)');
linhas3(s, [['Cause', `Work packages planned with open constraints (${J.restr_abertas} open constraints).`],
  ['Impact', 'In W46, 226 m² of roofing were not done: ≈ 1 critical-path day (≈ R$ 49k).'],
  ['Action · owner', '6-week lookahead: only constraint-free packages enter the plan. PPC team.']]);
notas(s, 'RAPHAEL', 45, 'PPC, Percent Plan Complete, measures how much of what we planned each week was done. At the start it was 91%, today it is below 40%. The reason is that packages still carrying a constraint, such as an unfinished preceding task or missing equipment, are put into the plan.',
  `226 m² ÷ 250 m² per working day (average A10 output) ≈ 0.9 working days; 1 critical-path day = R$ 18.3k penalty + R$ 30.9k gain. Non-completion causes: equipment ${cz.EQUIPAMENTO}, preceding task ${cz.SERVICO_ANTERIOR}, productivity ${cz.PRODUTIVIDADE}. Package complete = actual ≥ 97% of target (Annex D). PPC W46 = 60% (B10). A25 entered the W46 plan without its preceding task released.`);
fonte(s, 'system › Dashboard (Weekly PPC, Pareto of causes) · table 21 + B10 (complete ≥ 97% of target); table 22 + B8.');

const q = J.qual;
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Findings' });
s.addText('Finding 6 · One inspection in five fails, with rework concentrated in the foundations', { placeholder: 'title' });
const qa = Object.entries(q.por_atividade).sort((a, b) => b[1] - a[1]);
s.addChart(pres.charts.BAR, [{ name: 'Estimated rework man-hours', labels: qa.map(x => x[0]), values: qa.map(x => +x[1].toFixed(0)) }],
  { x: 0.45, y: 1.05, w: 5.0, h: 3.85, barDir: 'bar', chartColors: [HX.accent3], showValue: true, dataLabelPosition: 'outEnd', showLegend: false, valAxisHidden: true, catAxisOrientation: 'maxMin', ...chartBase });
destaque(s, '1 in 5', `inspections (FVS) failed (${q.reprovadas} of ${q.fvs}) · ${br(q.hh_retrab_fvs)} rework man-hours`);
linhas3(s, [['Cause', 'Inspection done only after the work is finished.'],
  ['Impact', `${br(q.hh_retrab_rdo)} rework man-hours in the daily logs (≈ ${mil(q.custo_retrab_rs)}); 420 in the foundations alone.`],
  ['Action · owner', 'Batch inspection on the floor (A12) and the piping (A26) before releasing the next task. Quality.']]);
notas(s, 'RAPHAEL', 40, 'One inspection in five fails, and the rework is concentrated in the foundations. The problem is inspecting only at the end of the job. For the floor and the piping, which come next, we propose batch inspections, as set out in the control plan.',
  `24% failure rate on Jair Bispo's and Lúcia Farias's fronts. Rework cost at the average hourly cost (table 05). See D11.`);
fonte(s, 'table 23 (quality inspections) and table 16 (hh_retrabalho); cost at the average hourly cost of table 05.');

const cap = J.cap, pt03 = cap.find(c => c.posto === 'PT03');
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Findings' });
s.addText(`Finding 7 · Once built, the plant cannot meet peak demand: hot-water treatment covers only ${br(pt03.cap / 42000 * 100, 0)}%`, { placeholder: 'title' });
s.addChart([{ type: pres.charts.BAR, data: [{ name: 'Capacity (thousand boxes/day)', labels: cap.map(c => c.posto), values: cap.map(c => +(c.cap / 1000).toFixed(1)) }], options: { chartColors: [HX.accent5], barGapWidthPct: 50 } },
  { type: pres.charts.LINE, data: [{ name: 'Demand 42 thousand', labels: cap.map(c => c.posto), values: cap.map(() => 42) }], options: { chartColors: [HX.accent3], lineSize: 3, lineDataSymbol: 'none' } }],
  { x: 0.45, y: 1.05, w: 5.0, h: 3.85, showLegend: true, legendPos: 'b', valAxisMinVal: 0, ...chartBase });
destaque(s, `${br(pt03.cap / 42000 * 100, 0)}%`, `of demand at hot-water treatment PT03 (${br(pt03.cap / 1000, 1)}k of 42k boxes/day)`);
linhas3(s, [['Cause', 'The design kept the 4 tanks of the current site.'],
  ['Impact', 'At peak, 10k boxes/day untreated: ≈ R$ 7.4k of lost gain per working day (24% of R$ 30.9k).'],
  ['Action · owner', 'Order 2 tanks + 1 palletiser now (R$ 1.23 M; 80 working days lead time). Process eng.']]);
notas(s, 'LÉO', 50, 'We also looked at the operation the project will deliver. With the real OEE of the current site, hot-water treatment only handles three quarters of peak demand. Without two more tanks and a palletiser, the plant starts life with a bottleneck.',
  'Lost gain at peak ≈ 24% × R$ 30.9k per working day (in proportion to the missing capacity). PT05 (palletising) 39.1k boxes/day. Packing oversized: 28 stations for 19 needed. Capacity = units × available time ÷ cycle × planned OEE; takt 1.234 s (Annex D). See D9 and D10.');
fonte(s, 'table 26 and Annex D (takt 1.234 s; capacity = units × available time ÷ cycle × planned OEE); D9.');

// 13 · scenarios
pres.addSection({ title: 'Decision' });
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Decision' });
s.addText('Recovering the schedule has the lowest total impact; the main risk is the process-equipment supplier', { placeholder: 'title' });
const H = { fill: { color: HX.dk2 }, color: 'FFFFFF', bold: true, fontSize: 12, align: 'center', valign: 'middle' };
const cel = (t, o = {}) => ({ text: String(t), options: { fontSize: 12, color: HX.dk1, align: 'center', valign: 'middle', ...o } });
const rows = [[{ text: '', options: H }, { text: '1. Carry on as is', options: H }, { text: '2. Recover the schedule', options: { ...H, fill: { color: HX.accent5 } } }, { text: '3. Replan', options: H }],
  [cel('What changes', { align: 'left', bold: true }), cel('nothing'), cel('night shift A12 and A26 + cold rooms first'), cel('night shift on A12 only')],
  [cel('Finish', { align: 'left', bold: true }), cel(dt(c1.fim)), cel(dt(c2.fim), { bold: true }), cel(dt(c3.fim))],
  [cel('Delay vs contract', { align: 'left', bold: true }), cel(c1.atraso_contrato_du + ' wd'), cel('0 wd', { bold: true }), cel(c3.atraso_contrato_du + ' wd')],
  [cel('Extra cost', { align: 'left', bold: true }), cel('R$ 0'), cel(mil(c2.custo_adicional)), cel(mil(c3.custo_adicional))],
  [cel('Penalty avoided', { align: 'left', bold: true }), cel('R$ 0'), cel(mil(c1.multa)), cel(mil(c1.multa - c3.multa))],
  [cel('Operating gain (vs contract)', { align: 'left', bold: true }), cel('−' + mil(c1.ganho_perdido_vs_contrato)), cel('+' + mil(-c2.ganho_perdido_vs_contrato)), cel('−' + mil(c3.ganho_perdido_vs_contrato))],
  [cel('Total impact', { align: 'left', bold: true }), cel(mi(c1.impacto_total), { bold: true, color: HX.accent3 }), cel(mil(c2.impacto_total), { bold: true, color: HX.accent5 }), cel(mi(c3.impacto_total), { bold: true })]];
s.addTable(rows, { x: 0.45, y: 1.05, w: 9.1, colW: [2.5, 2.2, 2.2, 2.2], rowH: 0.4, border: { type: 'solid', pt: 0.5, color: 'C9CED6' }, fontFace: THEME.bodyFontFace });
s.addText('Total impact = extra cost + penalty + lost operating gain + site management beyond the baseline. Each working day recovered is worth R$ 49.2k; scenario 2 costs ≈ R$ 8k per day. wd = working days.',
  { x: 0.45, y: 4.45, w: 9.1, h: 0.5, fontSize: 12, color: C.text1, margin: 0, isTextBox: true });
fonte(s, 'scripts/cenarios_custos.py (D2 network + progress at 13/11); cost assumptions detailed in D12.');
notas(s, 'LÉO', 70, 'We compared three scenarios. Carrying on as is costs nothing now, but brings the penalty and the lost operating gain: R$ 1.81 million. Recovering the schedule costs R$ 266 thousand and has the lowest total impact. The risk lies with the process-equipment supplier: if it delays the tanks, we switch to scenario 3.', 'Total impact = extra cost + penalty + lost operating gain + site management beyond the baseline. Each working day is worth R$ 49.2k; scenario 2 costs ≈ R$ 8k per day. Workforce peak levelled at 161 with temporary facilities (D4).');

// 14 · plan
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Decision' });
s.addText('Plan for the next four weeks', { placeholder: 'title' });
// três prioridades, sem códigos de atividade, na ordem em que se fala
const prio = [
  ['1', 'Recover the critical path', 'Weeks 47–49', ['Finish the roof and start the night shift on the floor', 'Pour the cold-room area first, then the panels and the refrigeration piping'], 'Owners: Jair Bispo, Hélio Prado'],
  ['2', 'Secure supplies and equipment', 'Weeks 47–48', ['Follow the process-equipment supplier every week and order 2 extra tanks', 'Return idle platforms and replace the crane that keeps breaking down'], 'Owners: Procurement, Equipment eng.'],
  ['3', 'Make the weekly plan reliable', 'Every week', ['Plan 6 weeks ahead: only tasks that are ready enter the plan', 'Inspect the floor during the work; check PPC, IDP and IDC every Friday'], 'Owners: PPC team, Quality']];
prio.forEach(([n, tit, quando, itens, dono], i) => {
  const x = 0.45 + i * 3.07, w = 2.9, y = 1.1;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 3.15, rectRadius: 0.08, fill: { color: HX.lt2 }, line: { color: 'D5DBD7', width: 0.75 }, objectName: 'priority ' + n });
  s.addShape(pres.shapes.OVAL, { x: x + 0.2, y: y + 0.2, w: 0.5, h: 0.5, fill: { color: HX.accent5 }, line: { color: HX.accent5 } });
  s.addText(n, { x: x + 0.2, y: y + 0.2, w: 0.5, h: 0.5, fontSize: 18, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0, isTextBox: true });
  s.addText(quando, { x: x + 0.82, y: y + 0.22, w: w - 0.95, h: 0.46, fontSize: 11, color: HX.accent5, bold: true, valign: 'middle', margin: 0, isTextBox: true });
  s.addText(tit, { x: x + 0.2, y: y + 0.82, w: w - 0.4, h: 0.62, fontFace: THEME.headFontFace, fontSize: 15, bold: true, color: HX.dk2, valign: 'top', margin: 0, isTextBox: true });
  s.addText(itens.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < itens.length - 1 } })),
    { x: x + 0.2, y: y + 1.48, w: w - 0.35, h: 1.25, fontSize: 12, color: HX.dk1, valign: 'top', margin: 0, paraSpaceAfter: 4, isTextBox: true });
  s.addText(dono, { x: x + 0.2, y: y + 2.75, w: w - 0.35, h: 0.3, fontSize: 10.5, italic: true, color: '5F6B66', margin: 0, isTextBox: true });
});
s.addText('Review point in mid-December: if the tank supplier is still more than 10 working days late, we switch to scenario 3.',
  { x: 0.45, y: 4.42, w: 9.1, h: 0.45, fontSize: 12.5, bold: true, color: C.accent3, margin: 0, isTextBox: true });
fonte(s, 'group decision based on findings 1 to 7 and scenario 2.');
notas(s, 'LÉO', 35, 'Our plan for the next four weeks has three priorities. First, we recover the critical path: we finish the roof and start the night shift on the floor. Second, we secure the supplies and the equipment: we follow the process-equipment supplier every week and we order the extra tanks. Third, we make the weekly plan reliable again, and we check the results every Friday. And if the tank supplier is still late in mid-December, we switch to scenario 3.', 'Detail by week: W47 finish the roof (A10), release the floor in the cold-room area, start the A12 night shift (Jair Bispo); follow the process-equipment supplier (tanks, sorting line, doors, sensors) and order 2 tanks (Procurement). W48 6-week lookahead, remove constraints on A24, A28–A31 (PPC coordination); return idle aerial platforms, replace crane MUN-01 (Equipment eng.). W49 start cold-room panels A23 10 working days after the floor, hire the A26 night crew (Hélio Prado). Weekly: batch inspections on the floor, PPC/IDP/IDC at the Friday committee (Quality + PPC). Night crew: D7; weekly control: D11.');

// 15 · closing
s = pres.addSlide({ masterName: 'CAPA', sectionTitle: 'Decision' });
s.addText('Decision requested', { x: 0.6, y: 0.7, w: 8.8, h: 0.4, fontSize: 16, color: C.accent1, bold: true, margin: 0, isTextBox: true });
s.addText(`Approve ${mil(c2.custo_adicional)} to recover the schedule and R$ 1.23 M for the tanks and the palletiser.`, { x: 0.6, y: 1.2, w: 8.6, h: 1.5, fontFace: THEME.headFontFace, fontSize: 28, bold: true, color: C.background1, margin: 0, valign: 'top', isTextBox: true });
s.addText(`Without a decision: finish on ${dt(c1.fim)}, ${mil(c1.multa)} penalty and a plant limited to 31.9 thousand boxes per day at peak.`, { x: 0.6, y: 3.0, w: 8.6, h: 0.8, fontSize: 16, color: 'CFE0D6', margin: 0, valign: 'top', isTextBox: true });
s.addText('Figures: the group\'s PPC system and the repository scripts (table and filter given on each slide).', { x: 0.6, y: 4.7, w: 8.6, h: 0.3, fontSize: 11, color: 'CFE0D6', margin: 0, isTextBox: true });
notas(s, 'LÉO', 20, 'So this is the decision we are asking for. Now I will show you the system live.', 'Transition to the demo: Dashboard → Analysis → Data entry → 3D model (Present, click Cold rooms, Show planned) → AI copilot.');

pres.writeFile({ fileName: OUT }).then(async () => {
  await applyTheme(OUT, THEME);
  require('child_process').execFileSync('python3', [path.join(__dirname, 'video_autoplay.py'), OUT], { stdio: 'inherit' });
  console.log('ok', OUT);
});
