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
const br = (v, d = 0) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const mi = v => 'R$ ' + br(v / 1e6, 2) + ' mi';
const mil = v => 'R$ ' + br(v / 1e3, 0) + ' mil';
const dt = s => s.split('-').reverse().join('/');

const pres = new pptxgen();
pres.layout = 'LAYOUT_16x9';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = 'Comitê de PCP · Vale Dourado Frutas'; pres.author = 'Grupo 3';
const C = pres.SchemeColor;

pres.defineSlideMaster({ title: 'CAPA', background: { color: HX.dk2 },
  placeholders: [], objects: [] });
pres.defineSlideMaster({ title: 'CONTEUDO', background: { color: 'FFFFFF' },
  objects: [{ placeholder: { options: { name: 'title', type: 'title', x: 0.45, y: 0.22, w: 9.1, h: 0.75, fontFace: THEME.headFontFace, fontSize: 22, bold: true, color: C.text2, valign: 'top', align: 'left', margin: 0 }, text: '' } },
    { text: { text: 'ENG037 · Comitê de PCP · G3 Vale Dourado Frutas · status 13/11/2026', options: { x: 0.45, y: 5.3, w: 6, h: 0.25, fontSize: 9, color: C.accent4, margin: 0 } } }],
  slideNumber: { x: 9.2, y: 5.3, w: 0.4, h: 0.25, fontSize: 9, color: HX.accent4 } });

const fonte = (s, t) => s.addText('Fonte: ' + t, { x: 0.45, y: 5.02, w: 9.1, h: 0.25, fontSize: 10, italic: true, color: C.accent4, margin: 0, isTextBox: true });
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
const FASES = ['1.1 Projetos', '1.2 Canteiro', '1.3 Estrutura', '1.4 Instalações', '1.5 Equip. processo', '1.6 Sistemas', '1.7 Comission.'];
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
const notas = (s, quem, seg, fala, detalhe) => s.addNotes(`${quem} · ~${seg} s\n\nO QUE DIZER\n${fala}\n\nSE PERGUNTAREM (detalhe)\n${detalhe}`);
Object.assign(chartBase, { catAxisLabelFontSize: 12, valAxisLabelFontSize: 11, dataLabelFontSize: 12, legendFontSize: 11 });

// 1 · capa
pres.addSection({ title: 'Conclusão' });
let s = pres.addSlide({ masterName: 'CAPA', sectionTitle: 'Conclusão' });
// spot de abertura (5 s: a manga gira, é cortada e se abre) em tela cheia; o lado esquerdo do vídeo é escuro para o texto
const VID = path.join(ROOT, 'docs/img/manga_abertura.mp4'), POSTER = path.join(ROOT, 'docs/img/manga_abertura_capa.png');
if (fs.existsSync(VID)) s.addMedia({ type: 'video', path: VID, cover: 'image/png;base64,' + fs.readFileSync(POSTER).toString('base64'), x: 0, y: 0, w: 10, h: 5.625, objectName: 'video abertura' });
s.addText('Comitê de PCP', { x: 0.55, y: 0.55, w: 4.6, h: 0.4, fontSize: 16, color: C.accent1, bold: true, margin: 0, isTextBox: true });
s.addText('Packing house de manga sai em 07/05/2027 se nada mudar. Recomendamos recuperar o prazo.', { x: 0.55, y: 1.0, w: 4.4, h: 1.95, fontFace: THEME.headFontFace, fontSize: 22, bold: true, color: C.background1, margin: 0, valign: 'top', isTextBox: true });
s.addText('A obra: nova packing house da Vale Dourado Frutas em Juazeiro (BA), para lavar, tratar e embalar até 42 mil caixas de manga por dia no pico da safra de exportação. Status em 13/11/2026.', { x: 0.55, y: 2.75, w: 4.3, h: 1.2, fontSize: 12.5, valign: 'top', color: 'CFE0D6', margin: 0, isTextBox: true });
s.addText('ENG037 · Planejamento e Controle da Produção · UFBA · Grupo 3: Léo Fandard e Raphael · Prof. Lucas Magalhães', { x: 0.55, y: 4.6, w: 4.6, h: 0.55, fontSize: 11, color: 'CFE0D6', margin: 0, valign: 'top', isTextBox: true });
notas(s, 'LÉO', 25, 'Boa noite. A Vale Dourado Frutas, exportadora de manga de Juazeiro, está construindo uma nova packing house: o galpão onde a manga que chega do campo é lavada, tratada, embalada e resfriada para exportação, até 42 mil caixas por dia no pico da safra. O comitê de PCP controla essa obra: prazo, custo e recursos. E a conclusão já vem aqui: se nada mudar, a obra termina em 07/05/2027, 31 dias úteis depois do contrato. Recomendamos recuperar o prazo.', 'Data de status 13/11/2026; números do sistema publicado e dos scripts do repositório.');

// 2 · conclusão
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Conclusão' });
s.addText('Recuperar o prazo custa R$ 266 mil e reduz o impacto de R$ 1,81 mi para R$ 260 mil', { placeholder: 'title' });
stat(s, 0.45, 1.15, 2.9, dt(c1.fim), `término se nada mudar: ${c1.atraso_contrato_du} du após o contrato (23/03/2027)`, C.accent3);
stat(s, 3.55, 1.15, 2.9, dt(c2.fim), 'término com o cenário 2, 2 du antes do contrato', C.accent5);
stat(s, 6.65, 1.15, 2.9, mil(c2.custo_adicional), 'custo adicional do cenário 2 (2º turno, apoio, F10)', C.text2);
s.addText([
  { text: 'O que pedimos à diretoria', options: { bold: true, color: C.text2, breakLine: true } },
  { text: '2º turno no piso industrial (A12) e na tubulação frigorífica (A26), os dois gargalos do caminho crítico.', options: { bullet: true, breakLine: true } },
  { text: 'Concretar primeiro a área das câmaras para antecipar a montagem dos painéis (A23).', options: { bullet: true, breakLine: true } },
  { text: 'Diligenciamento semanal do fornecedor F10 (tanques, linha de seleção, portas, sensores).', options: { bullet: true, breakLine: true } },
  { text: 'Aprovar R$ 1,23 mi para 2 tanques hidrotérmicos e 1 paletizadora: sem isso a unidade não atende o pico.', options: { bullet: true } }],
  { x: 0.45, y: 2.45, w: 9.1, h: 2.4, fontSize: 14, color: C.text1, valign: 'top', margin: 0, paraSpaceAfter: 4, isTextBox: true });
fonte(s, 'scripts analise.py e cenarios_custos.py (tabelas 01, 03, 04, 07, 11, 15–21 + boletins 09–13/11).');
notas(s, 'LÉO', 60, 'Começamos pela decisão. Se nada mudar, entregamos com 31 dias úteis de atraso. Com o cenário 2, segundo turno no piso e na tubulação frigorífica, terminamos dentro do contrato por R$ 266 mil, contra mais de R$ 1,5 milhão de multa e de ganho perdido. E pedimos R$ 1,23 milhão para a unidade atender o pico.', 'Cenário 2: término 19/03/2027 (du 269), 2 du antes do contrato. Multa evitada R$ 567,3 mil + ganho operacional. Premissas de custo no D12.');

// 3 · diagnóstico
pres.addSection({ title: 'Diagnóstico' });
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Diagnóstico' });
s.addText('A obra fez 39% do que deveria ter feito 67%; o custo ainda está perto do orçado', { placeholder: 'title' });
const k = [[br(E.VA / E.O * 100, 1) + '%', 'avanço físico real\n(previsto ' + br(E.VP / E.O * 100, 1) + '%)', C.text2], [br(E.IDP, 2), 'IDP = VA ÷ VP\nprazo', C.accent3],
  [br(E.IDC, 2), 'IDC = VA ÷ CR\ncusto', C.accent1], [br(E.EAC / 1e6, 1) + ' mi', 'estimativa no término, R$\n(orçado ' + br(E.O / 1e6, 1) + ' mi)', C.accent3], [br(J.ppc.media_ult8 * 100, 0) + '%', 'PPC médio das\núltimas 8 semanas (meta 80%)', C.accent3]];
k.forEach(([n, l, c], i) => stat(s, 0.45 + i * 1.84, 1.1, 1.75, n, l, c));
s.addChart(pres.charts.BAR, J.fase.map(f => ({ name: f.fase, labels: [], values: [] })).length ? [
  { name: '% previsto', labels: FASES, values: J.fase.map(f => +(f.VP / f.O * 100).toFixed(1)) },
  { name: '% real', labels: FASES, values: J.fase.map(f => +(f.VA / f.O * 100).toFixed(1)) }] : [],
  { x: 0.45, y: 2.4, w: 9.1, h: 2.55, barDir: 'col', barGrouping: 'clustered', chartColors: [HX.accent4, HX.accent5], showLegend: true, legendPos: 't', showValue: true, dataLabelPosition: 'outEnd',
    dataLabelFormatCode: '0', valAxisMaxVal: 110, valAxisHidden: true, ...chartBase });
fonte(s, 'sistema › Dashboard (Avanço por fase, PPC semanal) · valor agregado em 13/11 (Anexo D): tabelas 12, 16, 20 + boletins; PPC: tabela 21 + B10.');
notas(s, 'LÉO', 45, 'Em 13/11 a obra fez 39% do que deveria ter feito 67%: o IDP é 0,59. O custo ainda está perto do orçado, IDC 0,95. O PPC das últimas semanas está bem abaixo da meta de 80%. Por fase, quem puxa o atraso é a estrutura e as instalações.', 'IDP = VA ÷ VP; IDC = VA ÷ CR; VP linear nos dias úteis; VA = avanço × custo orçado; CR sem INDIRETO (Anexo D). Os 6 números de controle do dossiê conferem no sistema.');


// 4 · prazo: modelo 3D realizado × previsto
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Diagnóstico' });
s.addText(`O caminho crítico perdeu ${P.atraso_vs_base_du} dias úteis: a estrutura atrasou e o piso ainda não começou`, { placeholder: 'title' });
const IMG = f => path.join(ROOT, 'docs/img', f);
s.addImage({ path: IMG('3d_realizado.png'), x: 0.7, y: 1.12, w: 4.48, h: 1.9, altText: 'Modelo 3D do sistema: obra realizada em 13/11', objectName: '3D realizado' });
s.addImage({ path: IMG('3d_previsto.png'), x: 0.7, y: 3.08, w: 4.48, h: 1.9, altText: 'Modelo 3D do sistema: obra prevista pela linha de base em 13/11', objectName: '3D previsto' });
s.addText('REALIZADO em 13/11', { x: 0.5, y: 1.08, w: 2.5, h: 0.25, fontSize: 10, bold: true, color: HX.accent3, margin: 0, isTextBox: true });
s.addText('PREVISTO pela linha de base em 13/11', { x: 0.5, y: 3.04, w: 3.2, h: 0.25, fontSize: 10, bold: true, color: HX.accent5, margin: 0, isTextBox: true });
destaque(s, `+${P.atraso_vs_base_du} du`, `sobre a linha de base · término ${dt(P.fim_previsto)} (+${P.atraso_vs_contrato_du} du após o contrato)`);
linhas3(s, [['Hoje', 'Piso A12 em 0% contra 97,5% previsto; câmaras e expedição ainda vazias.'],
  ['Caminho crítico', 'A10 → A12 → A23 → A26 → A35 → A37 → A38'],
  ['Impacto', `Multa de ${mil(P.multa_rs)} + ${mil(P.atraso_vs_contrato_du * 30900)} de ganho operacional perdido.`]]);
notas(s, 'LÉO', 60, 'Em cima, o que está construído hoje no nosso sistema; embaixo, o que a linha de base previa para o mesmo dia. O galpão está de pé, mas o piso não começou, e sem piso não entram os painéis das câmaras nem a tubulação. Se nada mudar, terminamos em 07/05/2027, 31 dias úteis depois do contrato.',
  `Atrasos (du, início / término): ${['A07', 'A08', 'A09', 'A10', 'A11'].map(i => `${i} ${at(i).ini_atraso}/${at(i).dias ?? '—'}`).join(' · ')}. A09 terminou em 14/10, 26 du depois da linha de base; A10 a 97,6% e A11 a 83%. Previsão: du ${P.fim_previsto_du} (scripts/analise.py).`);
fonte(s, 'modelo 3D do sistema (aba Modelo 3D, botão Ver previsto); linha de base D2; previsão: scripts/analise.py.');

// 5 · custo
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Diagnóstico' });
s.addText('O IDC de 0,95 esconde equipamento e mão de obra muito acima e R$ 14 mi ainda por gastar', { placeholder: 'title' });
const cs = J.curvaS, mes = x => ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'][+x[0].slice(5) - 1] ;
s.addChart(pres.charts.LINE, [{ name: 'VP (planejado)', labels: cs.map(mes), values: cs.map(x => x[1]) },
  { name: 'VA (agregado)', labels: cs.map(mes), values: cs.map(x => x[2]) }, { name: 'CR (real)', labels: cs.map(mes), values: cs.map(x => x[3]) }],
  { x: 0.45, y: 1.05, w: 5.0, h: 3.85, chartColors: [HX.accent4, HX.accent5, HX.accent3], lineSize: 3, lineDataSymbol: 'none', showLegend: true, legendPos: 'b',
    valAxisTitle: 'R$ mi', showValAxisTitle: true, valAxisTitleFontSize: 11, catAxisTitle: 'fev/2026 → mar/2027', showCatAxisTitle: true, catAxisTitleFontSize: 10, ...chartBase });
const N = J.nat;
destaque(s, mi(E.EAC), `estimativa no término: +${mi(E.EAC - E.O)} (+${br((E.EAC / E.O - 1) * 100, 1)}%) sobre o orçado`);
linhas3(s, [['Onde estoura', `Equipamento IDC ${br(N.EQUIPAMENTO.IDC, 2)} (+${mil(N.EQUIPAMENTO.desvio)}) · mão de obra ${br(N.MAO_DE_OBRA.IDC, 2)} (+${mil(N.MAO_DE_OBRA.desvio)})`],
  ['O que o total esconde', 'R$ 14 mi de instalações e equipamentos ainda sem custo: o IDC só mede o que foi feito.'],
  ['Por fase', 'Canteiro e infraestrutura com IDC 0,86 (+R$ 179 mil); estrutura 0,95.']]);
notas(s, 'LÉO', 45, 'No custo total estamos quase no orçado, IDC 0,95. Mas abrindo por natureza, equipamento e mão de obra estão bem acima, e o grosso do orçamento, as instalações e os equipamentos de processo, ainda nem começou a ser gasto. Projetamos R$ 29,6 milhões no término.',
  `IDC por natureza: material ${br(N.MATERIAL.IDC, 2)}, subcontrato ${br(N.SUBCONTRATO.IDC, 2)}. CR exclui INDIRETO; DIVERSOS reapropriados (Anexo D). EAC = BAC ÷ IDC.`);
fonte(s, 'sistema › Dashboard (Curva S) e Análises R5 · tabela 20 (sem INDIRETO, DIVERSOS reapropriados) + B9; VA: tabela 12 × avanço.');

// 6–12 · achados
pres.addSection({ title: 'Achados' });
const rupL = J.rup.filter(r => r.enc === 'Lúcia Farias');
const piorRup = Math.max(...J.rup.map(r => r.real / r.orc));
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Achados' });
s.addText(`Achado 1 · As empreitadas de estrutura, cobertura e fechamento rendem até ${br((piorRup - 1) * 100, 0)}% abaixo do orçado`, { placeholder: 'title' });
s.addChart(pres.charts.BAR, [{ name: 'RUP real ÷ orçada', labels: J.rup.map(r => r.id + ' ' + r.enc.split(' ')[0]), values: J.rup.map(r => +(r.real / r.orc).toFixed(2)) }],
  { x: 0.45, y: 1.05, w: 5.0, h: 3.85, barDir: 'bar', chartColors: J.rup.map(r => r.desvio > 0.3 ? HX.accent3 : HX.accent5), showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.00',
    showLegend: false, valAxisHidden: true, catAxisOrientation: 'maxMin', invertedColors: J.rup.map(r => r.desvio > 0.3 ? HX.accent3 : HX.accent5), ...chartBase });
destaque(s, `+${br((piorRup - 1) * 100, 0)}%`, 'Hh por unidade acima do orçado na pior frente (A10, cobertura)');
linhas3(s, [['Causa', 'Equipe da empreiteira subdimensionada e parada por equipamento.'],
  ['Impacto', `${br(rupL.reduce((a, r) => a + r.du_perdidos, 0), 0)} du de equipe perdidos; a A09 atrasou 26 du no caminho crítico.`],
  ['Ação · dono', 'Cláusula de produtividade nas próximas empreitadas (A23). Suprimentos/Contratos.']]);
notas(s, 'LÉO', 45, 'A RUP mede quantas horas-homem gastamos por unidade de serviço. Nas frentes da empreiteira de estrutura e cobertura, gastamos até 81% a mais do que o orçado. É isso que explica o atraso da estrutura.',
  `A09 ${br(J.rup.find(r => r.id === 'A09').real, 1)} Hh/t contra 35,2 orçados; ${br(rupL.reduce((a, r) => a + r.hh_excedente, 0))} Hh excedentes nas frentes de Lúcia Farias; 8 das 22 causas de não cumprimento dessas frentes são equipamento. RUP real = (Hh normais + extras) ÷ quantidade (tabelas 15 e 16).`);
fonte(s, 'sistema › Análises R7 (RUP) · RUP real = (Hh normais + extras) ÷ qtd executada: tabelas 15, 16 + B2–B6; orçada: tabela 03.');

const heRel = J.he.rup_rel_com_HE / J.he.rup_rel_sem_HE - 1;
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Achados' });
s.addText(`Achado 2 · A hora extra não acelera a obra: a produtividade cai ${br(heRel * 100, 0)}% nos dias com hora extra`, { placeholder: 'title' });
s.addChart(pres.charts.BAR, [{ name: 'RUP real ÷ orçada (mediana)', labels: ['Dias sem hora extra', 'Dias com hora extra'], values: [+J.he.rup_rel_sem_HE.toFixed(2), +J.he.rup_rel_com_HE.toFixed(2)] }],
  { x: 0.45, y: 1.05, w: 5.0, h: 3.85, barDir: 'col', chartColors: [HX.accent5, HX.accent3], invertedColors: [HX.accent5, HX.accent3], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.00', showLegend: false, valAxisHidden: true, valAxisMinVal: 0, ...chartBase });
destaque(s, `+${br(heRel * 100, 0)}%`, 'de Hh por unidade nos dias com hora extra');
linhas3(s, [['Causa', 'Hora extra usada para compensar paradas, sem frente liberada.'],
  ['Impacto', `${mil(J.he.custo_adicional_HE)} de adicional de 60% pagos sem ganho de prazo.`],
  ['Ação · dono', 'Trocar hora extra por 2º turno nas frentes críticas. Eng. de produção + RH.']]);
notas(s, 'LÉO', 40, 'A reação natural ao atraso foi pagar hora extra. Os dados mostram que nesses dias a equipe rende menos: cansaço e jornada longa sem frente liberada. Pagamos o adicional sem ganhar prazo.',
  `${br(J.he.hh_extras_total)} Hh extras (13% do total). RUP mediana ${br(J.he.rup_rel_com_HE, 2)}× a orçada com hora extra e ${br(J.he.rup_rel_sem_HE, 2)}× sem (tabelas 15, 16 e 05).`);
fonte(s, 'tabelas 15 (horas extras por dia e atividade), 16 (produção) e 05 (custo hora, adicional 60%).');

const eq = J.equip.slice(0, 6);
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Achados' });
s.addText(`Achado 3 · Pagamos ${mil(J.equip_ocioso_total)} de locação por equipamento parado`, { placeholder: 'title' });
s.addChart(pres.charts.BAR, [{ name: 'Locação em horas ociosas (R$ mil)', labels: eq.map(e => e.id_equipamento), values: eq.map(e => +(e.custo_ocioso / 1000).toFixed(1)) }],
  { x: 0.45, y: 1.05, w: 5.0, h: 3.85, barDir: 'bar', chartColors: [HX.accent1], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.0', showLegend: false, valAxisHidden: true, catAxisOrientation: 'maxMin', ...chartBase });
destaque(s, mil(J.equip_ocioso_total), 'de diárias pagas por equipamento parado', HX.accent1);
linhas3(s, [['Causa', 'Equipamento mobilizado antes da frente liberada e mantido sem frente.'],
  ['Impacto', `IDC de equipamento ${br(N.EQUIPAMENTO.IDC, 2)}: +${mil(N.EQUIPAMENTO.desvio)} sobre o orçado.`],
  ['Ação · dono', 'Mobilizar só com frente liberada; devolver PTAs; trocar o MUN-01. Eng. de equipamentos.']]);
notas(s, 'RAPHAEL', 45, 'Os equipamentos ficam parados boa parte do tempo, mas a diária é paga por dia. O caso mais claro: as plataformas elevatórias esperando a telha da cobertura chegar. É dinheiro que sai sem produzir nada.',
  'Utilização média de 50% a 70%. MUN-01: 8 falhas e 18 dias sem operar. PTA-01 e PTA-02: 19 dias sem operar, 4 deles na semana de campo à espera de telha. Custo ocioso = horas ociosas ÷ 8 × diária (tabelas 17 e 06). Ver D5.');
fonte(s, 'sistema › Análises R10 (Equipamentos) · tabelas 17 e 06 + B2–B6; custo ocioso = horas ociosas ÷ 8 × diária.');

const fr = J.forn.slice().sort((a, b) => b.atraso_medio - a.atraso_medio).slice(0, 6);
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Achados' });
s.addText('Achado 4 · O fornecedor dos equipamentos de processo atrasa 11 dias úteis em média', { placeholder: 'title' });
s.addChart(pres.charts.BAR, [{ name: 'Atraso médio de entrega (du)', labels: fr.map(f => f.id_fornecedor), values: fr.map(f => +(+f.atraso_medio).toFixed(1)) }],
  { x: 0.45, y: 1.05, w: 5.0, h: 3.85, barDir: 'bar', chartColors: [HX.accent3], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.0', showLegend: false, valAxisHidden: true, catAxisOrientation: 'maxMin', ...chartBase });
destaque(s, `${br(fr[0].atraso_medio, 1)} du`, `atraso médio do ${fr[0].id_fornecedor} · ${fr[0].atrasados_hoje} pedidos vencidos em 13/11`);
linhas3(s, [['Causa', `${J.ped_tardios} pedidos emitidos depois do lead time; sem diligenciamento.`],
  ['Impacto', '5 pedidos vencidos travam A24 e A28–A31; cada du no caminho crítico custa R$ 49,2 mil.'],
  ['Ação · dono', 'Diligenciamento semanal e inspeção em fábrica do F10. Suprimentos.']]);
notas(s, 'RAPHAEL', 45, 'O F10 fornece os equipamentos de processo, mais de 10 milhões em pedidos, e atrasa em média 11 dias úteis. Hoje ele tem pedidos vencidos de tanques, linha de seleção, portas e sensores, que vão virar críticos assim que o piso sair.',
  'F10 (R$ 10,3 mi em pedidos). A telha da A10 (F05) chegou 16 dias após a necessidade. Atraso = entrega × data prometida em dias úteis (tabelas 18 e 11); lead time: tabela 08. Ver D6.');
fonte(s, 'sistema › Análises R9 (Atraso por fornecedor) · tabela 18 (prometida × entrega, du da tabela 11), tabela 08 (lead time); B7.');

const pp = J.ppc_sem.slice(-14);
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Achados' });
s.addText(`Achado 5 · O planejamento semanal deixou de ser confiável: PPC caiu de ${br(J.ppc.media_prim8 * 100, 0)}% para ${br(J.ppc.media_ult8 * 100, 0)}%`, { placeholder: 'title' });
s.addChart([{ type: pres.charts.BAR, data: [{ name: 'PPC', labels: pp.map(x => x[0].slice(5)), values: pp.map(x => +(x[1] * 100).toFixed(0)) }], options: { chartColors: [HX.accent2], barGapWidthPct: 60 } },
  { type: pres.charts.LINE, data: [{ name: 'Meta 80%', labels: pp.map(x => x[0].slice(5)), values: pp.map(() => 80) }], options: { chartColors: [HX.accent1], lineSize: 3, lineDataSymbol: 'none' } }],
  { x: 0.45, y: 1.05, w: 5.0, h: 3.85, showLegend: true, legendPos: 'b', valAxisMaxVal: 100, valAxisMinVal: 0, showValue: false, ...chartBase });
const cz = J.ppc.causas;
destaque(s, `${br(J.ppc.media_prim8 * 100, 0)}% → ${br(J.ppc.media_ult8 * 100, 0)}%`, 'PPC médio: 8 primeiras × 8 últimas semanas (meta 80%)');
linhas3(s, [['Causa', `Pacotes planejados com restrição pendente (${J.restr_abertas} restrições abertas).`],
  ['Impacto', 'Na S46, 226 m² de cobertura ficaram por fazer: ≈ 1 du no caminho crítico (≈ R$ 49 mil).'],
  ['Ação · dono', 'Lookahead de 6 semanas: só entra no plano pacote sem restrição. PCP.']]);
notas(s, 'LÉO', 45, 'O PPC mede quanto do que planejamos na semana foi cumprido. No começo era 91%, hoje está abaixo de 40%. O motivo é que entram no plano pacotes que ainda têm restrição, como falta de serviço anterior ou de equipamento.',
  `226 m² ÷ 250 m²/du (produção média da A10) ≈ 0,9 du; 1 du no caminho crítico = multa R$ 18,3 mil + ganho R$ 30,9 mil. Causas de não cumprimento: equipamento ${cz.EQUIPAMENTO}, serviço anterior ${cz.SERVICO_ANTERIOR}, produtividade ${cz.PRODUTIVIDADE}. Pacote concluído = realizado ≥ 97% da meta (Anexo D). PPC S46 = 60% (B10). A25 entrou no plano da S46 sem serviço anterior liberado.`);
fonte(s, 'sistema › Dashboard (PPC semanal, Pareto das causas) · tabela 21 + B10 (concluído ≥ 97% da meta); tabela 22 + B8.');

const q = J.qual;
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Achados' });
s.addText('Achado 6 · Uma em cada cinco inspeções reprova, com retrabalho concentrado nas fundações', { placeholder: 'title' });
const qa = Object.entries(q.por_atividade).sort((a, b) => b[1] - a[1]);
s.addChart(pres.charts.BAR, [{ name: 'Hh de retrabalho estimado', labels: qa.map(x => x[0]), values: qa.map(x => +x[1].toFixed(0)) }],
  { x: 0.45, y: 1.05, w: 5.0, h: 3.85, barDir: 'bar', chartColors: [HX.accent3], showValue: true, dataLabelPosition: 'outEnd', showLegend: false, valAxisHidden: true, catAxisOrientation: 'maxMin', ...chartBase });
destaque(s, '1 em 5', `FVS reprovadas (${q.reprovadas} de ${q.fvs}) · ${br(q.hh_retrab_fvs)} Hh de retrabalho`);
linhas3(s, [['Causa', 'Inspeção feita só depois do serviço concluído.'],
  ['Impacto', `${br(q.hh_retrab_rdo)} Hh de retrabalho no RDO (≈ ${mil(q.custo_retrab_rs)}); 420 Hh só nas fundações.`],
  ['Ação · dono', 'FVS por lote no piso (A12) e na tubulação (A26), antes de liberar o próximo serviço. Qualidade.']]);
notas(s, 'RAPHAEL', 40, 'Uma em cada cinco inspeções reprova, e o retrabalho se concentra nas fundações. O problema é inspecionar só no fim do serviço. Para o piso e a tubulação, que vêm agora, propomos inspeção por lote, como está no plano de controle.',
  `Reprovação de 24% nas frentes de Jair Bispo e Lúcia Farias. Custo do retrabalho pela média do custo hora (tabela 05). Ver D11.`);
fonte(s, 'tabela 23 (FVS) e tabela 16 (hh_retrabalho); custo pela média do custo hora da tabela 05.');

const cap = J.cap, pt03 = cap.find(c => c.posto === 'PT03');
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Achados' });
s.addText(`Achado 7 · Pronta, a unidade não atende o pico: o hidrotérmico faz só ${br(pt03.cap / 42000 * 100, 0)}% da demanda`, { placeholder: 'title' });
s.addChart([{ type: pres.charts.BAR, data: [{ name: 'Capacidade (mil cx/dia)', labels: cap.map(c => c.posto), values: cap.map(c => +(c.cap / 1000).toFixed(1)) }], options: { chartColors: [HX.accent5], barGapWidthPct: 50 } },
  { type: pres.charts.LINE, data: [{ name: 'Demanda 42 mil', labels: cap.map(c => c.posto), values: cap.map(() => 42) }], options: { chartColors: [HX.accent3], lineSize: 3, lineDataSymbol: 'none' } }],
  { x: 0.45, y: 1.05, w: 5.0, h: 3.85, showLegend: true, legendPos: 'b', valAxisMinVal: 0, ...chartBase });
destaque(s, `${br(pt03.cap / 42000 * 100, 0)}%`, `da demanda no hidrotérmico PT03 (${br(pt03.cap / 1000, 1)} mil de 42 mil cx/dia)`);
linhas3(s, [['Causa', 'O projeto manteve os 4 tanques do site atual.'],
  ['Impacto', 'No pico, 10 mil cx/dia sem tratamento: ≈ R$ 7,4 mil de ganho perdido por du (24% de R$ 30,9 mil).'],
  ['Ação · dono', 'Pedir já 2 tanques + 1 paletizadora (R$ 1,23 mi; lead time 80 du). Eng. de processos.']]);
notas(s, 'RAPHAEL', 50, 'Olhamos também a operação que a obra vai entregar. Com o OEE real do site atual, o tratamento hidrotérmico só processa três quartos da demanda de pico. Sem dois tanques a mais e uma paletizadora, a unidade nasce gargalada.',
  'Ganho perdido no pico ≈ 24% × R$ 30,9 mil/du (proporcional à capacidade que falta). PT05 (paletização) 39,1 mil cx/dia. Embalagem superdimensionada: 28 estações para 19 necessárias. Capacidade = recursos × tempo disponível ÷ ciclo × OEE previsto; takt 1,234 s (Anexo D). Ver D9 e D10.');
fonte(s, 'tabela 26 e Anexo D (takt 1,234 s; capacidade = recursos × tempo disponível ÷ ciclo × OEE previsto); D9.');

// 13 · cenários
pres.addSection({ title: 'Decisão' });
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Decisão' });
s.addText('Recuperar o prazo tem o menor impacto total, com risco concentrado no fornecedor F10', { placeholder: 'title' });
const H = { fill: { color: HX.dk2 }, color: 'FFFFFF', bold: true, fontSize: 12, align: 'center', valign: 'middle' };
const cel = (t, o = {}) => ({ text: String(t), options: { fontSize: 12, color: HX.dk1, align: 'center', valign: 'middle', ...o } });
const rows = [[{ text: '', options: H }, { text: '1. Seguir como está', options: H }, { text: '2. Recuperar o prazo', options: { ...H, fill: { color: HX.accent5 } } }, { text: '3. Replanejar', options: H }],
  [cel('O que muda', { align: 'left', bold: true }), cel('nada'), cel('2º turno A12 e A26 + câmaras antes'), cel('2º turno só no A12')],
  [cel('Término', { align: 'left', bold: true }), cel(dt(c1.fim)), cel(dt(c2.fim), { bold: true }), cel(dt(c3.fim))],
  [cel('Atraso sobre o contrato', { align: 'left', bold: true }), cel(c1.atraso_contrato_du + ' du'), cel('0 du', { bold: true }), cel(c3.atraso_contrato_du + ' du')],
  [cel('Custo adicional', { align: 'left', bold: true }), cel('R$ 0'), cel(mil(c2.custo_adicional)), cel(mil(c3.custo_adicional))],
  [cel('Multa evitada', { align: 'left', bold: true }), cel('R$ 0'), cel(mil(c1.multa)), cel(mil(c1.multa - c3.multa))],
  [cel('Ganho operacional (vs contrato)', { align: 'left', bold: true }), cel('−' + mil(c1.ganho_perdido_vs_contrato)), cel('+' + mil(-c2.ganho_perdido_vs_contrato)), cel('−' + mil(c3.ganho_perdido_vs_contrato))],
  [cel('Impacto total', { align: 'left', bold: true }), cel(mi(c1.impacto_total), { bold: true, color: HX.accent3 }), cel(mil(c2.impacto_total), { bold: true, color: HX.accent5 }), cel(mi(c3.impacto_total), { bold: true })]];
s.addTable(rows, { x: 0.45, y: 1.05, w: 9.1, colW: [2.5, 2.2, 2.2, 2.2], rowH: 0.4, border: { type: 'solid', pt: 0.5, color: 'C9CED6' }, fontFace: THEME.bodyFontFace });
s.addText('Impacto total = custo adicional + multa + ganho operacional perdido + administração local além da linha de base. Cada du recuperado vale R$ 49,2 mil; o cenário 2 custa ≈ R$ 8 mil por du.',
  { x: 0.45, y: 4.45, w: 9.1, h: 0.5, fontSize: 12, color: C.text1, margin: 0, isTextBox: true });
fonte(s, 'scripts/cenarios_custos.py (rede D2 + avanço em 13/11); premissas de custo detalhadas no D12.');
notas(s, 'LÉO', 70, 'Comparamos três cenários. Seguir como está não custa nada agora, mas gera multa e perda de ganho operacional: R$ 1,81 milhão. Recuperar o prazo custa R$ 266 mil e tem o menor impacto total. O risco está no fornecedor F10: se ele atrasar os tanques, migramos para o cenário 3.', 'Impacto total = custo adicional + multa + ganho operacional perdido + administração local além da linha de base. Cada du vale R$ 49,2 mil; o cenário 2 custa ≈ R$ 8 mil por du. Pico de efetivo nivelado em 161 com instalações provisórias (D4).');

// 14 · plano
s = pres.addSlide({ masterName: 'CONTEUDO', sectionTitle: 'Decisão' });
s.addText('Plano das próximas quatro semanas', { placeholder: 'title' });
const plano = [['Semana 47', 'Fechar A10 e liberar o piso na área das câmaras; mobilizar 2º turno da A12', 'Jair Bispo'],
  ['Semana 47', 'Diligenciar F10: tanques, linha de seleção, portas e sensores; pedir 2 tanques extras', 'Suprimentos'],
  ['Semana 48', 'Lookahead de 6 semanas; remover restrições de A24, A28–A31', 'Coordenação de PCP'],
  ['Semana 48', 'Devolver PTAs sem frente; trocar o MUN-01', 'Eng. de equipamentos'],
  ['Semana 49', 'Iniciar A23 (painéis) 10 du após o piso; contratar equipe noturna para A26', 'Hélio Prado'],
  ['Semanal', 'FVS por lote no piso; PPC, IDP e IDC no comitê de sexta', 'Qualidade + PCP']];
s.addTable([[{ text: 'Quando', options: H }, { text: 'Ação', options: H }, { text: 'Dono', options: H }], ...plano.map(r => [cel(r[0], { bold: true }), cel(r[1], { align: 'left' }), cel(r[2])])],
  { x: 0.45, y: 1.05, w: 9.1, colW: [1.3, 5.6, 2.2], rowH: 0.44, border: { type: 'solid', pt: 0.5, color: 'C9CED6' }, fontFace: THEME.bodyFontFace });
s.addText('Ponto de revisão: se até meados de dezembro o F10 confirmar atraso acima de 10 du nos tanques, migrar para o cenário 3 e renegociar a data contratual.',
  { x: 0.45, y: 4.42, w: 9.1, h: 0.5, fontSize: 12, italic: true, color: C.accent3, margin: 0, isTextBox: true });
fonte(s, 'decisão do grupo a partir dos achados 1 a 7 e do cenário 2.');
notas(s, 'RAPHAEL', 50, 'Na prática, o plano das próximas quatro semanas: fechar a cobertura e liberar o piso na área das câmaras, diligenciar o F10, fazer o lookahead de seis semanas e devolver os equipamentos parados. Cada ação tem um dono. E um ponto de revisão: se o F10 confirmar atraso nos tanques, mudamos de cenário.', 'Contratações da equipe noturna: D7. Controle semanal de PPC, IDP e IDC no comitê de sexta: D11.');

// 15 · fechamento
s = pres.addSlide({ masterName: 'CAPA', sectionTitle: 'Decisão' });
s.addText('Decisão pedida', { x: 0.6, y: 0.7, w: 8.8, h: 0.4, fontSize: 16, color: C.accent1, bold: true, margin: 0, isTextBox: true });
s.addText(`Aprovar ${mil(c2.custo_adicional)} para recuperar o prazo e R$ 1,23 mi para os tanques e a paletizadora.`, { x: 0.6, y: 1.2, w: 8.6, h: 1.5, fontFace: THEME.headFontFace, fontSize: 28, bold: true, color: C.background1, margin: 0, valign: 'top', isTextBox: true });
s.addText(`Sem decisão: término em ${dt(c1.fim)}, ${mil(c1.multa)} de multa e unidade limitada a 31,9 mil caixas por dia no pico.`, { x: 0.6, y: 3.0, w: 8.6, h: 0.8, fontSize: 16, color: 'CFE0D6', margin: 0, valign: 'top', isTextBox: true });
s.addText('Números: sistema de PCP do grupo e scripts do repositório (tabela e filtro indicados em cada slide).', { x: 0.6, y: 4.7, w: 8.6, h: 0.3, fontSize: 11, color: 'CFE0D6', margin: 0, isTextBox: true });
notas(s, 'LÉO', 20, 'Então a decisão que pedimos é esta. Agora vamos mostrar o sistema ao vivo e lançar o boletim surpresa.', 'Transição para a demo: Dashboard → Modelo 3D (Apresentar, clique em Câmaras frias, Ver previsto) → Lançamentos (boletim) → Copiloto IA.');

pres.writeFile({ fileName: OUT }).then(async () => {
  await applyTheme(OUT, THEME);
  require('child_process').execFileSync('python3', [path.join(__dirname, 'video_autoplay.py'), OUT], { stdio: 'inherit' });
  console.log('ok', OUT);
});
