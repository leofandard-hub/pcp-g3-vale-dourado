/* Copiloto IA (opcional): envia a pergunta + os números do sistema para /api/chat (função Vercel).
   A chave da IA fica só na Vercel; este arquivo não tem nenhuma senha. */
(function () {
  const $ = s => document.querySelector(s);
  const SUGESTOES = [
    'Why is the project late?',
    'When does the project finish if nothing changes, and what is the penalty?',
    'Compare the 3 decision scenarios.',
    'Which critical activities are furthest behind?',
    'What is the bottleneck of the new plant?',
    'Which foremen have the worst RUP?'
  ];
  let relatorio = null, historico = [];
  const REPO = 'https://github.com/leofandard-hub/pcp-g3-vale-dourado/blob/main/docs/relatorio_gerencial.pdf';
  // de onde veio o dado (linha "Fonte:" e atividades citadas) -> tela do sistema onde conferir
  const TELAS = [
    [/sistema\.(evm|ppc_semanas|causas_nao_cumprimento|resumo_atraso)|efetivo_medio/, 'dashboard', 'Dashboard'],
    [/sistema\.(atividades|fases|rup|equipamentos|pedidos|fornecedores|mao_de_obra|hh_)/, 'analises', 'Analysis'],
    [/sistema\.(qualidade_fvs|restricoes_abertas|seguranca)/, 'lancamentos', 'Data entry'],
    [/\bA\d{2}\b/, 'modelo', '3D model']];
  function links(texto) {
    const fonte = (texto.match(/(?:Source|Fonte):[^\n]*/i) || [''])[0], out = [];
    TELAS.forEach(([re, tab, nome]) => { if (re.test(tab === 'modelo' ? texto : fonte)) out.push(`<button type="button" class="ghost irTela" data-tab="${tab}">→ see in ${nome}</button>`); });
    if (/relatorio\./.test(fonte)) out.push(`<a class="irTela" href="${REPO}" target="_blank" rel="noopener">→ management report (PDF)</a>`);
    return out.length ? `<div class="links">${out.join(' ')}</div>` : '';
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button.irTela'); if (!b) return;
    document.querySelector(`nav button[data-tab="${b.dataset.tab}"]`).click(); window.scrollTo(0, 0);
  });
  const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  $('#sugIA').innerHTML = SUGESTOES.map(q => `<button type="button">${q}</button>`).join('');
  $('#sugIA').onclick = e => { if (e.target.tagName === 'BUTTON') { $('#perguntaIA').value = e.target.textContent; perguntar(); } };
  $('#btnIA').onclick = () => perguntar();
  $('#btnAta').onclick = () => perguntar('ata');
  $('#btnNovaIA').onclick = () => { historico = []; $('#respostasIA').innerHTML = ''; $('#perguntaIA').focus(); };
  $('#perguntaIA').onkeydown = e => { if (e.key === 'Enter') perguntar(); };

  /* ---------- verificador de números ----------
     Cada número da resposta precisa existir nos dados enviados à IA, com o arredondamento mostrado
     (percentual pode vir como fração: 0,6 = 60%). Datas são comparadas com as datas dos dados.
     Limite: números inteiros pequenos podem coincidir por acaso com outro dado; o teste é forte para R$, datas e decimais. */
  function valoresDoContexto(ctx) {
    const nums = new Set(), datas = new Set();
    (function andar(x) {
      if (x === null || x === undefined) return;
      if (typeof x === 'number') { if (isFinite(x)) nums.add(x); return; }
      if (typeof x === 'string') {
        (x.match(/\d{4}-\d{2}-\d{2}/g) || []).forEach(d => datas.add(d));
        (x.match(/(?<![A-Za-z\d-])\d+(\.\d+)?(?![\d-])/g) || []).forEach(n => nums.add(+n));
        return;
      }
      if (Array.isArray(x)) return x.forEach(andar);
      if (typeof x === 'object') Object.entries(x).forEach(([k, v]) => { andar(k); andar(v); });
    })(ctx);
    return { nums: [...nums], datas };
  }
  function verificar(texto, ctx) {
    const { nums, datas } = valoresDoContexto(ctx);
    const corpo = texto.split(/\n\s*(?:Source|Fonte):/i)[0];
    const faltando = []; let total = 0;
    // datas aaaa-mm-dd
    const semIso = corpo.replace(/\d{4}-\d{2}-\d{2}/g, t => { total++; if (!datas.has(t)) faltando.push(t); return ' '; });
    // datas dd/mm/aaaa ou dd/mm
    const semDatas = semIso.replace(/(?<!\d)(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?(?!\d)/g, (t, d, m, a) => {
      total++;
      const dd = d.padStart(2, '0'), mm = m.padStart(2, '0');
      const ok = [...datas].some(x => x.slice(8) === dd && x.slice(5, 7) === mm && (!a || x.slice(0, 4) === a));
      if (!ok) faltando.push(t);
      return ' ';
    });
    // números em formato inglês (1,234.5; 567.3k; 29.63 M), ignorando códigos como A12, F10, PT03, S46, 2026-S46
    const re = /(?<![A-Za-z\d_.,\-])(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)(\s*(?:M\b|million\b|mi\b|k\b|thousand\b))?(?![\dA-Za-z\-])/g;
    let mt;
    while ((mt = re.exec(semDatas))) {
      const bruto = mt[1], mult = mt[2] ? (/k\b|thousand/.test(mt[2]) ? 1e3 : 1e6) : 1;
      let s = bruto, dec = 0;
      if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
      if (s.includes('.')) dec = s.split('.')[1].length;
      const v = +s * mult;
      if (!dec && mult === 1 && v < 10) continue;               // contagens pequenas ("3 scenarios") não são conferidas
      total++;
      const tol = 0.5 * Math.pow(10, -dec) * mult + 1e-9;
      const perto = c => Math.abs(c - v) <= tol || Math.abs(c * 100 - v) <= tol;
      const ok = nums.some(perto);
      if (!ok) faltando.push(bruto + (mt[2] || ''));
    }
    return { total, faltando };
  }
  window.PCP_verificar = verificar; // usado nos testes
  window.PCP_gravidade = (...a) => gravidade(...a);
  window.PCP_local = (...a) => respostaLocal(...a);

  /* ---------- apresentação visual ---------- */
  const COR = { critico: '🔴', atencao: '🟠', ok: '🟢', info: '🔵' };
  function lerCartao(txt) {
    try { const o = JSON.parse(String(txt).replace(/^```(json)?|```$/g, '').trim()); return o && o.titulo ? o : null; } catch { return null; }
  }
  const textoDoCartao = c => [c.titulo, ...(c.numeros || []).flatMap(n => [n.valor, n.detalhe,
    n.real_pct != null ? n.real_pct + '%' : '', n.previsto_pct != null ? n.previsto_pct + '%' : '']), ...(c.pontos || []), c.acao]
    .filter(Boolean).join('\n') + '\nSource: ' + (c.fonte || '');
  /* ---------- cor do cartão calculada pelo site (não pela IA) ----------
     Olha o que a resposta cita (atividades, IDP/IDC, PPC, multa, RUP, equipamentos, pedidos, gargalo)
     e aplica regras fixas sobre os números do sistema. Vale a pior cor encontrada. */
  const NIVEL = { info: 0, ok: 1, atencao: 2, critico: 3 };
  function gravidade(c, ctx, pergunta) {
    const S = ctx.sistema, R = ctx.relatorio || {}, f = String(c.fonte || '');
    const txt = [pergunta, c.titulo, ...(c.numeros || []).flatMap(n => [n.rotulo, n.valor, n.detalhe]), ...(c.pontos || [])].join(' ');
    if (/not in the system/i.test(c.titulo || '')) return { g: 'info', motivo: 'missing data' };
    if (/compar|scenario/i.test(pergunta) && /cenario/.test(f)) return { g: 'info', motivo: 'scenario comparison' };
    let g = 'ok', motivos = [];
    const sobe = (n, m) => { if (NIVEL[n] > NIVEL[g]) { g = n; motivos = [m]; } else if (n === g) motivos.push(m); };
    const f1 = v => String(v);
    // atividades citadas
    const ids = [...new Set(txt.match(/\bA\d{2}\b/g) || [])];
    ids.forEach(id => {
      const a = S.atividades.find(x => x.id === id); if (!a) return;
      const gap = a.previsto_pct - a.real_pct;
      if (gap > 5) sobe(a.critica ? 'critico' : 'atencao', `${id}${a.critica ? ' critical' : ''} ${f1(a.real_pct)}% × ${f1(a.previsto_pct)}% planned`);
    });
    if (/resumo_atraso/.test(f) && (S.resumo_atraso?.criticas_mais_atrasadas || []).length) {
      const a = S.resumo_atraso.criticas_mais_atrasadas[0];
      sobe('critico', `${a.id} critical ${f1(a.real_pct)}% × ${f1(a.previsto_pct)}% planned`);
    }
    // índices de prazo e custo
    [['IDP', 'SPI', S.evm.IDP], ['IDC', 'CPI', S.evm.IDC]].forEach(([k, pt, v]) => {
      if (new RegExp('\\b(' + k + '|' + pt + ')\\b').test(txt) || (k === 'IDP' && /late|delay|behind/i.test(pergunta))) sobe(v < 0.9 ? 'critico' : v < 1 ? 'atencao' : 'ok', `${k} ${f1(v)}`);
    });
    if (/progress/i.test(txt) && S.evm.avanco_previsto_pct - S.evm.avanco_real_pct > 5)
      sobe('critico', `progress ${f1(S.evm.avanco_real_pct)}% × ${f1(S.evm.avanco_previsto_pct)}%`);
    // prazo contratual e multa
    if (/penalt|finish|complet|deadline|schedule/i.test(txt) && R.prazo?.atraso_vs_contrato_du > 0)
      sobe('critico', `finish ${R.prazo.atraso_vs_contrato_du} working days after the contract`);
    // PPC (última semana)
    const sem = Object.values(S.ppc_semanas || {}), ppcUlt = sem[sem.length - 1];
    if (/\bPPC\b/.test(txt) && ppcUlt != null) sobe(ppcUlt < 80 ? 'atencao' : 'ok', `PPC last week ${f1(ppcUlt)}%`);
    // recursos: só conta quando a própria fonte da resposta é essa tabela (evita "equipamento" como causa do PPC)
    if (/RUP/.test(txt) && /sistema\.rup/.test(f) && (S.rup || []).some(r => r.desvio_pct > 0)) sobe('atencao', 'actual RUP worse than budget');
    if (/sistema\.equipamentos/.test(f) && (S.equipamentos || []).some(e => e.utilizacao_pct < 60)) sobe('atencao', 'equipment with utilisation < 60%');
    if (/sistema\.(pedidos|fornecedores)/.test(f) && (S.pedidos_em_aberto || []).some(p => p.atrasado)) sobe('atencao', 'late purchase orders');
    if (/bottleneck|capacity/i.test(txt) && /relatorio\.cap/.test(f) && (R.cap || []).some(p => p.add > 0)) sobe('atencao', 'station below demand');
    if (!motivos.length) return { g: (c.numeros || []).length ? 'ok' : 'info', motivo: 'no alert in the numbers quoted' };
    return { g, motivo: motivos.slice(0, 2).join(' · ') };
  }
  // cor de cada número com realizado × previsto: regra fixa
  function statusTile(n) {
    if (n.real_pct == null || n.previsto_pct == null) return n.status || 'neutro';
    const gap = n.previsto_pct - n.real_pct;
    return gap <= 0 ? 'bom' : gap <= 5 ? 'atencao' : 'ruim';
  }

  function htmlCartao(c, grav) {
    const g = grav.g;
    const pct = v => Math.max(0, Math.min(100, +v || 0));
    const pctDe = t => { const m = String(t || '').match(/(\d+(?:\.\d+)?)\s*%/); return m ? +m[1] : null; };
    (c.numeros || []).forEach(n => { // barra também quando a IA não preencheu real_pct/previsto_pct ("0%" + "planned 97.5%")
      if (n.real_pct == null && /%/.test(n.valor) && /planned/i.test(n.detalhe || '')) { n.real_pct = pctDe(n.valor); n.previsto_pct = pctDe(n.detalhe); }
    });
    const tiles = (c.numeros || []).slice(0, 4).map(n => `
      <div class="tileIA ${esc(statusTile(n))}">
        <div class="v">${esc(n.valor ?? '')}</div><div class="l">${esc(n.rotulo ?? '')}</div>
        ${n.real_pct != null && n.previsto_pct != null ? `<div class="barra"><i class="prev" style="width:${pct(n.previsto_pct)}%"></i><i class="real" style="width:${pct(n.real_pct)}%"></i></div>` : ''}
        ${n.detalhe ? `<div class="d">${esc(n.detalhe)}</div>` : ''}
      </div>`).join('');
    return `<div class="cartaoIA g-${g}">
      <div class="veredito">${COR[g]} ${esc(c.titulo)}</div>
      <div class="motivoCor">colour set by the system: ${esc(grav.motivo)}</div>
      ${tiles ? `<div class="tilesIA">${tiles}</div>` : ''}
      ${(c.pontos || []).length ? `<ul>${c.pontos.slice(0, 3).map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
      ${c.acao ? `<div class="acaoIA">➜ <b>Action:</b> ${esc(c.acao)}</div>` : ''}
    </div>`;
  }
  // ata: markdown simples (títulos, negrito, tópicos), sempre escapado antes
  function htmlAta(t) {
    return esc(t).split('\n').map(l => {
      l = l.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
      if (/^\s*[-*•]\s+/.test(l)) return `<li>${l.replace(/^\s*[-*•]\s+/, '')}</li>`;
      if (/^\s*(#+\s*)?\d+\.\s/.test(l)) return `<h4>${l.replace(/^\s*#+\s*/, '')}</h4>`;
      if (/^\s*(Source|Fonte):/i.test(l)) return `<div class="hint">${l}</div>`;
      return l.trim() ? `<p>${l}</p>` : '';
    }).join('').replace(/(<li>.*?<\/li>)+/g, m => `<ul>${m}</ul>`);
  }

  /* ---------- plano B: respostas calculadas pelo próprio site (sem IA) ----------
     Se a IA estiver fora do ar, as perguntas sugeridas (e parecidas) ainda recebem um cartão
     montado direto dos números do sistema e do relatório. */
  const br = (v, d = 0) => (+v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const dt = s => s ? s.split('-').reverse().join('/') : '';
  function respostaLocal(q, ctx) {
    const S = ctx.sistema, R = ctx.relatorio || {}, t = q.toLowerCase(), tr = v => (window.PCP?.t ? window.PCP.t(v) : v);
    const crit = (n = 4) => S.atividades.filter(a => a.critica && a.previsto_pct - a.real_pct > 5)
      .sort((a, b) => (b.previsto_pct - b.real_pct) - (a.previsto_pct - a.real_pct)).slice(0, n)
      .map(a => ({ rotulo: `${a.id} ${a.nome}`, valor: br(a.real_pct, 1) + '%', detalhe: 'planned ' + br(a.previsto_pct, 1) + '%', real_pct: a.real_pct, previsto_pct: a.previsto_pct }));
    const cen = Object.entries(R.cenarios || {});
    const c2 = cen.find(([k]) => k.startsWith('2'));
    const rec = c2 ? `Scenario 2 (${tr(c2[0]).replace(/^2\.\s*/, '')}): finish ${dt(c2[1].fim)}, no penalty, extra cost R$ ${br(c2[1].custo_adicional, 2)}.` : '';
    if (/scenario/.test(t) && cen.length) return {
      titulo: 'Scenario 2 has the lowest total impact', fonte: 'relatorio.cenarios',
      numeros: cen.map(([k, c]) => ({ rotulo: tr(k), valor: dt(c.fim), detalhe: 'total impact R$ ' + br(c.impacto_total, 2) })),
      pontos: cen.map(([k, c]) => `${k.split(' ')[0]} extra cost R$ ${br(c.custo_adicional, 2)}, penalty R$ ${br(c.multa, 2)}.`), acao: rec };
    if (/critical/.test(t)) return {
      titulo: 'Critical activities behind plan', fonte: 'sistema.atividades',
      numeros: crit(4), pontos: ['Critical-path activities: every day of delay on them delays the project finish.'], acao: rec };
    if (/bottleneck|capacity/.test(t) && R.cap) {
      const g = [...R.cap].sort((a, b) => a.cap - b.cap)[0], dem = R.demanda_alvo_cx_dia;
      return { titulo: `Bottleneck: ${g.posto} ${tr(g.nome)}`, fonte: 'relatorio.cap',
        numeros: [{ rotulo: `${g.posto} capacity (boxes/day)`, valor: br(g.cap), detalhe: dem ? 'demand ' + br(dem) : '' },
                  { rotulo: 'units needed', valor: br(g.nec), detalhe: 'designed ' + br(g.proj) }],
        pontos: R.cap.filter(p => p.add > 0).map(p => `${p.posto} needs ${br(p.add)} more unit(s): R$ ${br(p.inv, 2)}.`), acao: '' };
    }
    if (/rup|forem/.test(t) && S.rup?.length) {
      const L = [...S.rup].sort((a, b) => b.desvio_pct - a.desvio_pct).slice(0, 3);
      return { titulo: 'Actual RUP worse than budget', fonte: 'sistema.rup',
        numeros: L.map(r => ({ rotulo: `${r.id} · ${r.encarregado}`, valor: '+' + br(r.desvio_pct, 1) + '%', detalhe: `RUP ${br(r.real, 2)} × budget ${br(r.orcada, 2)}` })),
        pontos: ['Deviation = how far actual RUP is above budget (more man-hours per unit).'], acao: '' };
    }
    if (/penalt|finish|when/.test(t) && R.prazo) return {
      titulo: `With no action, finish on ${dt(R.prazo.fim_previsto)}`, fonte: 'relatorio.prazo',
      numeros: [{ rotulo: 'forecast finish', valor: dt(R.prazo.fim_previsto), detalhe: 'baseline ' + dt(R.prazo.fim_linha_base) },
                { rotulo: 'after contract (working days)', valor: br(R.prazo.atraso_vs_contrato_du) },
                { rotulo: 'penalty', valor: 'R$ ' + br(R.prazo.multa_rs, 2) }],
      pontos: [], acao: rec };
    if (/why|late|delay|behind/.test(t) && S.resumo_atraso) return {
      titulo: 'Critical path stuck at the floor slab, plus PPC causes', fonte: 'sistema.resumo_atraso, sistema.evm',
      numeros: S.resumo_atraso.criticas_mais_atrasadas.map(a => ({ rotulo: `${a.id} ${a.nome}`, valor: br(a.real_pct, 1) + '%', detalhe: 'planned ' + br(a.previsto_pct, 1) + '%', real_pct: a.real_pct, previsto_pct: a.previsto_pct })),
      pontos: [...S.resumo_atraso.principais_causas_ppc.map(c => `Cause ${c.causa}: ${c.ocorrencias} occurrences in PPC.`).slice(0, 2), `IDP ${br(S.evm.IDP, 2)}.`], acao: rec };
    return null;
  }

  async function perguntar(modo) {
    const q = modo === 'ata' ? 'Weekly minutes of the PPC Committee' : $('#perguntaIA').value.trim();
    if (!q || !window.PCP?.contextoIA) return;
    $('#btnIA').disabled = $('#btnAta').disabled = true; $('#btnIA').textContent = 'thinking…';
    const caixa = document.createElement('div');
    caixa.className = 'msgIA';
    caixa.innerHTML = `<div class="q">${esc(q)}</div><div class="a">…</div>`;
    if (modo !== 'ata') $('#perguntaIA').value = '';   // limpa ao enviar: o usuário já pode digitar a próxima
    $('#respostasIA').append(caixa); caixa.scrollIntoView({ block: 'nearest' });
    let contexto = null;
    try {
      relatorio = relatorio || await (await fetch('data/copiloto.json')).json();
      contexto = { sistema: window.PCP.contextoIA(), relatorio };
      const r = await fetch('api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pergunta: q, contexto, modo, historico }) });
      const j = await r.json().catch(() => ({ erro: 'Copilot unavailable at this address (the /api/chat function only runs on Vercel).' }));
      if (!r.ok || j.erro) throw new Error(j.erro || r.status);
      const cartao = modo === 'ata' ? null : lerCartao(j.resposta);
      const texto = cartao ? textoDoCartao(cartao) : j.resposta;
      caixa.querySelector('.a').innerHTML = cartao ? htmlCartao(cartao, gravidade(cartao, contexto, q)) : modo === 'ata' ? htmlAta(j.resposta) : esc(j.resposta);
      if (modo !== 'ata') { historico.push({ pergunta: q, resposta: j.resposta }); historico = historico.slice(-4); }
      const v = verificar(texto, contexto);
      caixa.insertAdjacentHTML('beforeend', v.faltando.length
        ? `<div class="verif bad">⚠ Number(s) not found in the system data: <b>${v.faltando.map(esc).join(' · ')}</b>. Check before using.</div>`
        : `<div class="verif ok">✔ ${v.total ? `All ${v.total} numbers in the answer match the system data.` : 'No numbers to check in this answer.'}</div>`);
      caixa.insertAdjacentHTML('beforeend', `<div class="meta">AI-generated (${esc(j.modelo)}) from the system figures on ${window.PCP.fD(contexto.sistema.data)} </div>` + links(texto));
    } catch (e) {
      const local = contexto && modo !== 'ata' ? respostaLocal(q, contexto) : null;
      if (local) {   // plano B: IA fora do ar, mas o sistema responde sozinho
        const texto = textoDoCartao(local), v = verificar(texto, contexto);
        caixa.querySelector('.a').innerHTML = htmlCartao(local, gravidade(local, contexto, q));
        caixa.insertAdjacentHTML('beforeend', `<div class="verif ${v.faltando.length ? 'bad' : 'ok'}">${v.faltando.length ? '⚠ not found: ' + v.faltando.map(esc).join(' · ') : '✔ All ' + v.total + ' numbers match the system data.'}</div>`
          + `<div class="meta">AI unavailable right now: answer built by the system itself, without AI, from the figures on ${window.PCP.fD(contexto.sistema.data)}</div>` + links(texto));
      } else {
        caixa.classList.add('erro');
        caixa.querySelector('.a').textContent = String(e.message || e) + ' · The suggested questions above also work without the AI.';
      }
    }
    $('#btnIA').disabled = $('#btnAta').disabled = false; $('#btnIA').textContent = 'Ask';
  }
})();
