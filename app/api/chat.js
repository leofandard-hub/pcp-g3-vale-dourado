/* Copiloto de IA · função serverless da Vercel (POST /api/chat)
   - A chave fica na variável de ambiente GEMINI_API_KEY da Vercel, nunca no repositório.
   - A IA não calcula: recebe os números já calculados pelo sistema e só responde com eles. */

const API = 'https://generativelanguage.googleapis.com/v1beta';

const REGRAS = `You are the copilot of Group 3's Planning & Control System (Vale Dourado Frutas mango packing house construction project, Juazeiro, Brazil).
Answer questions from the board and the professors about the project using ONLY the data in the CONTEXT block.
The CONTEXT keys are in Portuguese (VP = planned value, VA = earned value, CR = actual cost, IDP = schedule performance index, IDC = cost performance index, du = working days, multa = penalty, prazo = schedule, cenarios = scenarios, encarregado = foreman, fornecedor = supplier, pedido = purchase order). Always answer in English, but keep the Portuguese acronyms VP, VA, CR, IDP, IDC, VPr, VC and PPC exactly as they are (never SPI, CPI, PV, EV, AC); say "working days" for du.

Mandatory rules:
1. Use only numbers that appear in the CONTEXT, copied as they are (you may round them and format them in English style: 1,234.5). Never estimate, extrapolate or compute: to compare, quote both values (e.g. "38.6% actual against 66.9% planned") instead of computing the difference. Every number in the answer is checked automatically against the CONTEXT.
2. If the answer is not in the CONTEXT, say exactly: "This data is not in the system." and suggest which screen to look at (Dashboard, Analysis, Data entry, 3D model).
3. Always say which date the number refers to: "sistema" = date selected at the top; "relatorio" = status date 13/11/2026.
4. Be short: at most 5 sentences or 5 bullet points. Start with the direct answer.
5. End with a line "Source:" giving the field used (e.g. relatorio.prazo, sistema.atividades A12).
6. Always answer in English.
7. Delay of an activity: compare previsto_pct and real_pct in sistema.atividades (includes activities that have not started, with 0% actual). relatorio.atrasos only lists activities already started; use it for days of delay. When talking about critical activities, consider both sources.
8. When the same indicator exists in "sistema" and in "relatorio", use the system one (selected date) and do not mix the two. sistema.equipamentos is by type (MUN, PTA…); relatorio.equip is by unit (MUN-01, PTA-05).
9. Write dates as dd/mm/yyyy.
10. Follow-up questions (e.g. "and for A26?") refer to the previous messages in the conversation; answer with the CONTEXT data.`;

const ATA = `MINUTES MODE: write the weekly minutes of the PPC Committee at the system date, in English, in short bullet points, with these headings:
1. Overall status (schedule and cost: IDP, IDC, actual × planned progress, forecast finish and penalty)
2. Last week's PPC and main reasons for non-completion
3. Late critical activities (planned × actual)
4. Procurement, equipment, quality and safety (only what has an alert)
5. Decisions for the committee (based on relatorio.cenarios)
6. Owners (foremen and owners that appear in the data)
In section 1, IDP, IDC and progress come only from sistema.evm (2 decimal places); finish date and penalty from relatorio.prazo. In section 3, list only critical activities with previsto_pct greater than real_pct.
Up to 25 lines (replaces the 5-sentence limit of rule 4). All other rules apply: no number outside the CONTEXT, no recommendation not supported by the data.`;

// Formato visual: a resposta vira um cartão (veredito colorido + números grandes + 3 pontos + ação).
const CARTAO = `ANSWER FORMAT (replaces rules 4 and 5): answer ONLY with a valid JSON object, no text outside it. The keys stay as below; all values in English:
{"titulo": "the direct answer in at most 12 words, as a verdict",
 "gravidade": "critico" | "atencao" | "ok" | "info",
 "numeros": [{"rotulo": "what it is (up to 5 words)", "valor": "the main number formatted, e.g. 0%, R$ 567,300, 07/05/2027",
              "detalhe": "short comparison, e.g. planned 97.5%", "status": "ruim" | "atencao" | "bom" | "neutro",
              "real_pct": number or null, "previsto_pct": number or null}],
 "pontos": ["up to 3 short sentences (max. 15 words) explaining why"],
 "acao": "one action supported by the data (e.g. a scenario from the report) or \"\"",
 "fonte": "fields used, e.g. sistema.atividades A12, relatorio.prazo"}
"numeros": 1 to 4 items, most important first. Fill real_pct and previsto_pct (0 to 100) only when the number compares actual × planned in %.
"gravidade" describes the TOPIC OF THE QUESTION, not the whole project:
- critico: the answer itself shows a critical-path delay, a contract penalty or cost over budget (IDC < 0.9);
- atencao: a deviation to monitor (e.g. IDC between 0.9 and 1, PPC below 80%, RUP worse than budget, idle equipment);
- ok: indicator on plan or good news;
- info: comparisons, explanations, neutral lists (e.g. comparing scenarios, explaining a concept) and missing data.
Do not use critico just because there is a problem elsewhere in the CONTEXT. For scenario comparisons use info.
"Why" questions: start from sistema.resumo_atraso. The card numbers must first be the activities in criticas_mais_atrasadas (actual × planned) and then the main PPC causes; procurement and constraints only if there is room. Use "fonte" with sistema.resumo_atraso.
If the data does not exist: titulo "This data is not in the system.", gravidade "info", numeros [], and in pontos the screen where to look.`;

// Esquema do cartão: com ele o Gemini é obrigado a devolver um JSON válido nesse formato.
const S = (type, extra = {}) => ({ type, ...extra });
const ESQUEMA = S('OBJECT', {
  properties: {
    titulo: S('STRING'), gravidade: S('STRING', { enum: ['critico', 'atencao', 'ok', 'info'] }),
    numeros: S('ARRAY', { items: S('OBJECT', { properties: {
      rotulo: S('STRING'), valor: S('STRING'), detalhe: S('STRING'), status: S('STRING', { enum: ['ruim', 'atencao', 'bom', 'neutro'] }),
      real_pct: S('NUMBER', { nullable: true }), previsto_pct: S('NUMBER', { nullable: true }) }, required: ['rotulo', 'valor'] }) }),
    pontos: S('ARRAY', { items: S('STRING') }), acao: S('STRING'), fonte: S('STRING') },
  required: ['titulo', 'gravidade', 'numeros', 'pontos', 'fonte'] });
let comEsquema = true; // desligado sozinho se o modelo recusar o esquema

let modeloCache = null;

// escolhe automaticamente um modelo "flash" disponível para a chave (rápido e com cota gratuita)
async function modelos(key) {
  if (process.env.GEMINI_MODEL) return [process.env.GEMINI_MODEL];
  if (modeloCache) return modeloCache;
  const r = await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': key } });
  if (!r.ok) throw new Error('model list: ' + r.status);
  const nomes = (await r.json()).models
    .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace('models/', ''))
    .filter(n => /flash/.test(n) && !/image|tts|audio|live|embed|vision|exp|preview/.test(n));
  const versao = n => +(n.match(/(\d+(\.\d+)?)/) || [0, 0])[1];
  nomes.sort((a, b) => /lite/.test(b) - /lite/.test(a) || versao(b) - versao(a) || a.length - b.length);
  modeloCache = [...nomes.slice(0, 4), 'gemini-flash-lite-latest', 'gemini-flash-latest'];
  return modeloCache;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Use POST.' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ erro: 'GEMINI_API_KEY is not set on Vercel.' });

  const { pergunta, contexto, modo, historico } = req.body || {};
  if (!pergunta || String(pergunta).length > 500) return res.status(400).json({ erro: 'Empty or too long question (max. 500 characters).' });
  const ctx = JSON.stringify(contexto || {});
  if (ctx.length > 120000) return res.status(400).json({ erro: 'Context too large.' });

  const corpo = {
    systemInstruction: { parts: [{ text: REGRAS + '\n\n' + (modo === 'ata' ? ATA : CARTAO) + '\n\nCONTEXTO:\n' + ctx }] },
    contents: [
      // conversa anterior (até 4 trocas), para permitir perguntas de seguimento
      ...(Array.isArray(historico) && modo !== 'ata' ? historico.slice(-4) : []).flatMap(h => [
        { role: 'user', parts: [{ text: String(h.pergunta || '').slice(0, 500) }] },
        { role: 'model', parts: [{ text: String(h.resposta || '').slice(0, 3000) }] }]),
      { role: 'user', parts: [{ text: pergunta }] }],
    generationConfig: { temperature: 0, maxOutputTokens: modo === 'ata' ? 4000 : 2000, ...(modo === 'ata' ? {} : { responseMimeType: 'application/json' }) }
  };

  // Raciocínio interno no mínimo: a IA só lê números, e "pensar" deixava a resposta lenta (30 s a 2 min).
  // Cada geração de modelo aceita um formato; tenta do mais novo ao mais antigo.
  const PENSAR = [{ thinkingLevel: 'low' }, { thinkingBudget: 0 }, null];
  const chamar = (m, pensar) => fetch(`${API}/models/${m}:generateContent`, {
    method: 'POST', signal: AbortSignal.timeout(25000),
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ ...corpo, generationConfig: { ...corpo.generationConfig, ...(pensar ? { thinkingConfig: pensar } : {}),
      ...(modo !== 'ata' && comEsquema ? { responseSchema: ESQUEMA } : {}) } })
  });

  // tenta os modelos em ordem; sobrecarga (429/503) ou lentidão: tenta o próximo
  const erros = [], inicio = Date.now();
  try {
    for (const m of await modelos(key)) {
      if (Date.now() - inicio > 45000) break;
      for (const pensar of PENSAR) {
        let r, j;
        try { r = await chamar(m, pensar); j = await r.json().catch(() => ({})); }
        catch (e) { erros.push(`${m}: timed out`); break; }
        if (r.ok) {
          const texto = (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
          if (modo !== 'ata') { // cartão: só aceita JSON válido; senão tenta de novo (próximo modelo)
            try { JSON.parse(texto.replace(/^```(json)?|```$/g, '').trim()); }
            catch { erros.push(`${m}: invalid JSON`); break; }
          }
          return res.status(200).json({ resposta: texto || 'No answer from the model.', modelo: m, segundos: Math.round((Date.now() - inicio) / 1000) });
        }
        const msg = j.error?.message || '';
        if (r.status === 400 && /schema/i.test(msg) && comEsquema) { comEsquema = false; continue; } // esquema não aceito: segue sem ele
        if (r.status === 400 && /think/i.test(msg)) continue;          // formato de raciocínio não aceito: tenta o próximo formato
        if (r.status === 401 || r.status === 403 || (r.status === 400 && /key/i.test(msg))) throw new Error('invalid key: ' + msg.slice(0, 120));
        erros.push(`${m}: ${r.status}`); break;                          // sobrecarga, modelo inexistente etc.: próximo modelo
      }
    }
  } catch (e) { erros.push(String(e.message || e)); }
  const ultimoErro = erros.join('; ');
  return res.status(502).json({ erro: 'The AI did not answer right now (' + ultimoErro.slice(0, 200) + '). The rest of the system works normally.' });
};
