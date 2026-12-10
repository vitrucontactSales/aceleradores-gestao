/*!
 * ROBÔ DE ANÁLISE DE VENDAS (Omnichat) - versão JavaScript, sem dependências.
 * Roda 100% no navegador (os arquivos não saem do computador do usuário) ou em Node 16+.
 *
 * Uso no site:
 *   <div id="robo"></div>
 *   <script src="robo-vendas.js"></script>
 *   <script>RoboVendas.montar('#robo');</script>
 *
 * Uso programático:
 *   const r = RoboVendas.analisar([textoArquivo1, textoArquivo2]);  // r.resumo, r.vendas, r.volume_dia ...
 */
(function (root) {
'use strict';

// ============================ utilidades ============================
const UF_SET = new Set('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' '));
const UF_NOME = {'acre':'AC','alagoas':'AL','amapá':'AP','amapa':'AP','amazonas':'AM','bahia':'BA','ceará':'CE','ceara':'CE','distrito federal':'DF','espírito santo':'ES','espirito santo':'ES','goiás':'GO','goias':'GO','maranhão':'MA','maranhao':'MA','mato grosso do sul':'MS','mato grosso':'MT','minas gerais':'MG','pará':'PA','para':'PA','paraíba':'PB','paraiba':'PB','paraná':'PR','parana':'PR','pernambuco':'PE','piauí':'PI','piaui':'PI','rio de janeiro':'RJ','rio grande do norte':'RN','rio grande do sul':'RS','rondônia':'RO','rondonia':'RO','roraima':'RR','santa catarina':'SC','são paulo':'SP','sao paulo':'SP','sergipe':'SE','tocantins':'TO'};
const MESES = {jan:1,fev:2,mar:3,abr:4,mai:5,jun:6,jul:7,ago:8,set:9,out:10,nov:11,dez:12};
const WEEK = {segunda:1,'terça':2,terca:2,quarta:3,quinta:4,sexta:5,'sábado':6,sabado:6,domingo:0};
const DIAS = ['dom','seg','ter','qua','qui','sex','sáb'];
const MIN = 60000, HORA = 3600000, DIA = 86400000;
const GAP_ATIVO_MIN = 30, MIN_POR_MSG = 1;
const RE_VENDA = /Matr[ií]culas? realizada|Aceitou a oferta/i;
const RE_PIX = /BR\.GOV\.BCB\.PIX|^0002010102|linha digit[aá]vel|segue o p[iì]x|segue o boleto/im;
const pad = n => String(n).padStart(2, '0');
const semAcento = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const ts = (y, m, d, h, mi) => Date.UTC(y, m - 1, d, h || 0, mi || 0);       // "relógio de parede" em UTC (sem fuso)
const fmtD = t => t == null ? '' : `${pad(new Date(t).getUTCDate())}/${pad(new Date(t).getUTCMonth() + 1)}/${new Date(t).getUTCFullYear()}`;
const fmtH = t => t == null ? '' : `${pad(new Date(t).getUTCHours())}:${pad(new Date(t).getUTCMinutes())}`;
const diaDe = t => Math.floor(t / DIA);                                      // nº do dia
const fmtDia = n => fmtD(n * DIA);
const hm = h => { if (h == null || isNaN(h)) return '—'; const m = Math.round(h * 60); return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
const mmHM = m => (m == null || isNaN(m)) ? '—' : hm(m / 60);
const titulo = s => { const mi = new Set(['de','da','do','das','dos','e','em','a','o']); return s.replace(/\s+/g, ' ').trim().split(' ').map((w, i) => (i && mi.has(w.toLowerCase())) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' '); };
const sum = a => a.reduce((x, y) => x + y, 0);
const mean = a => a.length ? sum(a) / a.length : null;
const pctl = (a, q) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const i = (s.length - 1) * q; const lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const median = a => pctl(a, 0.5);
const wilson = (k, n, z = 1.96) => { if (!n) return [null, null]; const p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [Math.max(0, c - h), Math.min(1, c + h)]; };
const min = a => a.length ? a.reduce((x, y) => x < y ? x : y) : null;
const max = a => a.length ? a.reduce((x, y) => x > y ? x : y) : null;
const mascarar = t => (t || '').replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[CPF]').replace(/[\w.\-+]+@[\w\-]+\.[\w.\-]+/g, '[EMAIL]').replace(/\(?\b\d{2}\)?\s?9?\d{4}[- ]?\d{4}\b/g, '[TEL]').replace(/00020101\S+/g, '[PIX-COPIA-E-COLA]');

// ============================ PARSER ============================
const RE_DAY_ABS = /^(?:seg|ter|qua|qui|sex|sáb|sab|dom)\.? (\d{1,2}) de ([a-zç]{3})[a-z]*\.?$/i;
const RE_DAY_WEEK = /^(segunda|terça|terca|quarta|quinta|sexta|sábado|sabado|domingo)(?:-feira)?$/i;
const RE_TIME = /^(\d{1,2}):(\d{2})(?: - Resumo)?$/;
const SYS_PREFIX = ['Conversa ', 'Atendimento finalizado', 'Tentativa de', 'Bot "', 'Bot:', 'Origem:', 'Resumo ', 'Transferência', 'Transferido', 'Etiqueta', 'Tag '];

function parseDia(s, exp) {            // devolve nº do dia (UTC) ou null
  s = s.trim();
  const expDia = diaDe(ts(exp.y, exp.m, exp.d));
  if (s === 'Hoje') return expDia;
  if (s === 'Ontem') return expDia - 1;
  let m = RE_DAY_ABS.exec(s);
  if (m) {
    const mes = MESES[m[2].toLowerCase().slice(0, 3)], dia = +m[1];
    const ano = (mes * 100 + dia) <= (exp.m * 100 + exp.d) ? exp.y : exp.y - 1;
    return diaDe(ts(ano, mes, dia));
  }
  m = RE_DAY_WEEK.exec(s);
  if (m) { const wd = WEEK[m[1].toLowerCase()]; for (let k = 2; k < 8; k++) { const d = expDia - k; if (new Date(d * DIA).getUTCDay() === wd) return d; } }
  return null;
}

function parseArquivo(txt) {
  const head = txt.slice(0, 400);
  const consultor = (head.split('\n')[0] || '').replace('CONVERSAS OMNICHAT - ', '').trim();
  const first = consultor.split(/\s+/)[0].toLowerCase();
  let exp = { y: 2026, m: 12, d: 9 }, ini = null;
  const mp = /Per[ií]odo:\s*(\d{2})\/(\d{2})\/(\d{4}) at[eé] (\d{2})\/(\d{2})\/(\d{4})/.exec(head);
  if (mp) { exp = { y: +mp[6], m: +mp[5], d: +mp[4] }; ini = ts(+mp[3], +mp[2], +mp[1]); }
  const blocks = txt.split(/\n={70}\n(?=CONVERSA:)/).slice(1);
  const convs = blocks.map(b => {
    const L = b.split('\n');
    const nome = L[0].replace('CONVERSA:', '').trim().replace(/\s*\|[^|]*$/, '');
    const parts = L[1].replace('CONTATO:', '').split('·').map(p => p.trim());
    const c = { consultor, nome, canal: parts[2] || '', origem: '', msgs: [], eventos: [], motivo: '', resumo: '' };
    let curDay = null, chunk = [];
    for (const line of L.slice(3)) {
      const s = line.trim();
      const d = (s.length < 20 && !chunk.length) ? parseDia(s, exp) : null;
      if (d !== null) { curDay = d; chunk = []; continue; }
      const m = RE_TIME.exec(s);
      if (m && curDay !== null) { classificar(c, chunk, curDay * DIA + (+m[1]) * HORA + (+m[2]) * MIN, first); chunk = []; continue; }
      chunk.push(line);
    }
    return c;
  });
  return { consultor, convs, periodo: [ini, ts(exp.y, exp.m, exp.d)] };
}

function classificar(c, chunk, t, first) {
  let lines = chunk.map(l => l.replace(/\s+$/, ''));
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  if (!lines.length) return;
  const text = lines.join('\n').trim(), l0 = lines[0].trim();
  const push = (role, sender, body, disparo) => c.msgs.push({ ts: t, role, sender, text: body, disparo: !!disparo });
  if (l0.startsWith('Origem:')) {
    c.origem = (lines[1] || '').trim();
    const rest = lines.slice(2);
    if (rest.length) { const sender = rest[0].trim(); push(sender.toLowerCase().split(/\s+/)[0] === first ? 'consultor' : 'outro_agente', sender, rest.slice(1).join('\n').trim(), true); }
    return;
  }
  if (l0.startsWith('Atendimento finalizado') || l0.startsWith('Conversa finalizada')) {
    const mm = /motivo[^:]*:\s*(.+)$/.exec(l0); if (mm) c.motivo = mm[1].trim();
    c.eventos.push([t, l0]); return;
  }
  if (l0 === 'Edu') c.resumo += ' ' + lines.slice(1).filter(x => x.trim() && !x.startsWith('Ver mais')).map(x => x.trim()).join(' ');
  if (SYS_PREFIX.some(p => l0.startsWith(p)) || l0 === 'Edu' || l0.startsWith('Resumo da conversa')) { c.eventos.push([t, text.split('\n')[0]]); return; }
  if (l0.toLowerCase().startsWith(c.consultor.toLowerCase().slice(0, 25))) {
    if (lines.length === 1) return push('consultor', l0, '');
    if (!lines[1].trim()) return push('consultor', l0, lines.slice(2).join('\n').trim());
    const rest = lines.slice(1).join('\n').trim();
    const resp = rest.includes('\n\n') ? rest.split('\n\n').pop().trim() : rest;
    if (lines[1].trim() === 'Cliente') return push('consultor', l0, resp);
    return push('cliente', c.nome, resp);
  }
  if (lines.length >= 3 && !lines[1].trim() && l0.length < 70 && !/[?!:;]$/.test(l0))
    return push(l0.toLowerCase().split(/\s+/)[0] === first ? 'consultor' : 'outro_agente', l0, lines.slice(2).join('\n').trim());
  push('cliente', c.nome, text);
}

// ============================ EXTRAÇÕES ============================
const ESTAGIOS = [
  ['7-Pós-venda/encerramento', /boas?[- ]vindas|studeo|registro (de )?(acad|aluno)|contato do polo|avaliar meu atendimento|an[aá]lise foi aprovada|nova jornada|tem mais algum ponto|por hoje te ajudo|nossa pesquisa|iniciar o vestibular/i],
  ['6-Pagamento (PIX/boleto)', /BR\.GOV\.BCB|segue o p[iì]x|segue o boleto|chave pix|pagar com chave|c[oó]pia e cola|comprovante|linha digit|dar baixa|forma de pagamento|pagamento da primeira/i],
  ['1-Abordagem', /serei seu consultor|consultor de neg[oó]cios|sou o (willyan|henrique)|sou a |meu nome [eé]|estou aqui para te ajudar com a sua inscri/i],
  ['5-Fechamento (pedido de dados/inscrição)', /preciso dos seguintes dados|realizar a sua inscri|acaba de realizar sua inscri|vamos aproveitar|finalizar sua matr|garantir sua vaga|dar continuidade|pr[oó]xima etapa|preencha as informa|dados pessoais/i],
  ['4-Apresentação (curso/valor/benefícios)', /mensalidade|desconto|bolsa|dura[cç][aã]o|carga hor[aá]ria|condi[cç][aã]o especial|investimento|benef[ií]cios|reajuste|como funciona o curso|metodologia/i],
  ['3-Qualificação (dados do lead)', /\bcpf\b|nome completo|cidade e estado|curso de interesse|qual cidade|qual curso|ensino m[eé]dio|\benem\b|gradua[cç][aã]o/i],
  ['2-Follow-up/reengajamento', /ainda (tem|tiver) interesse|conseguiu ver|retomar|retornando|sem retorno|n[aã]o (tive|obtive)|posso (te )?ajudar|aguardo (seu )?retorno|prazo/i],
];
const estagio = txt => { for (const [n, rx] of ESTAGIOS) if (rx.test(txt)) return n; return '0-Outros / dúvida'; };
const RE_POS = new RegExp(ESTAGIOS[0][1].source + '|' + ESTAGIOS[1][1].source, 'i');

const ufDe = s => { s = s.trim().replace(/\.$/, ''); if (UF_SET.has(s.toUpperCase())) return s.toUpperCase(); return UF_NOME[s.toLowerCase()] || ''; };

function limpaCurso(s) {
  s = s.replace(/[*_`]/g, '').trim().replace(/^[ .:;\-–]+|[ .:;\-–]+$/g, '').replace(/^Curso:\s*/i, '').trim();
  return s.split(/\s+(?:da|na)\s+Unicesumar|\s+em\s+[A-ZÁ-Ú][\wá-ú ]+,\s*[A-Z]{2}\b/)[0].trim();
}
function grauCurso(s) {
  const m = /^(Bacharelado|Licenciatura|Tecn[oó]logo|Tecnologia|Gradua[cç][aã]o|Segunda Licenciatura|Forma[cç][aã]o Pedag[oó]gica)\s+(?:em|de)?\s*(.+)/i.exec(s);
  return m ? [titulo(m[1]), titulo(m[2])] : ['', titulo(s)];
}
function extrairCurso(c) {
  const cand = [];
  for (const m of c.msgs) {
    if (m.role !== 'consultor' || m.disparo) continue;
    let mm = /inscri[cç][aã]o no curso de\s+([\s\S]+?)\s+da Unicesumar/i.exec(m.text);
    if (mm) cand.push([3, m.ts, limpaCurso(mm[1].replace(/\n/g, ' '))]);
    for (let l of m.text.split('\n')) { l = l.trim(); if (l.startsWith('🎓') && !/prazer|bem vind/i.test(l) && l.length < 110) cand.push([2, m.ts, limpaCurso(l.replace('🎓', ''))]); }
    mm = /interesse em cursar\s+(.+?)\s+em\s+[^\n,]+,\s*[A-Z]{2}\b/.exec(m.text);
    if (mm) cand.push([1, m.ts, limpaCurso(mm[1])]);
  }
  const ok = cand.filter(x => x[2].length > 3 && x[2].length < 80);
  if (!ok.length) return ['', ''];
  ok.sort((a, b) => (b[0] - a[0]) || (b[1] - a[1]));
  return grauCurso(ok[0][2]);
}

function parseLoc(txt, soCidade) {
  let t = (txt || '').replace(/[^\w\s\-,/–.áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ]/g, ' ').replace(/cidade e estado\s*:?|cidade\s*:|estado\s*:|uf\s*:/gi, ' ').replace(/\s+/g, ' ').trim().replace(/^[ .\-,/]+|[ .\-,/]+$/g, '');
  t = t.replace(/^(?:sou|moro|resido|estou|sou natural)\s+(?:de|em|na|no|da|do)\s+/i, '').trim();
  if (!t || t.length > 60 || /\d{3,}/.test(t)) return ['', ''];
  if (t.length === 2 && UF_SET.has(t.toUpperCase())) return ['', t.toUpperCase()];
  if (t.length > 2 && ufDe(t)) return ['', ufDe(t)];
  let m = /^(.+?)\s*[-,/–]\s*([A-Za-zÀ-ú ]{2,25})$/.exec(t);
  if (m && ufDe(m[2])) return [titulo(m[1]), ufDe(m[2])];
  m = /^(.+?)\s+([A-Za-z]{2})$/.exec(t);
  if (m && UF_SET.has(m[2].toUpperCase()) && m[1].length > 2) return [titulo(m[1]), m[2].toUpperCase()];
  const low = t.toLowerCase();
  for (const nome of Object.keys(UF_NOME).sort((a, b) => b.length - a.length))
    if (low.endsWith(' ' + nome) && t.length > nome.length + 2) return [titulo(t.slice(0, -nome.length)), UF_NOME[nome]];
  if (soCidade && t.split(' ').length <= 4 && /^[A-Za-zÀ-ú' .]+$/.test(t)) {
    const ws = low.split(' ');
    if (ws.length >= 3 && !ws.some(w => ['de','do','da','dos','das','d','e'].includes(w))) return ['', ''];
    if (ws.length === 1 && t.length < 5) return ['', ''];
    return [titulo(t), ''];
  }
  return ['', ''];
}
const RE_UP = /^[A-ZÀ-Ú][A-ZÀ-Ú0-9 .'\-]{2,60}\s-\s([A-Z]{2})$/;

function extrairLocal(c) {
  let polo = '', cid = '', uf = '', fonte = '';
  const setPolo = (nome, u, f) => { nome = nome.replace(/[\s\-–]+$/, '').replace(/–/g, '-'); polo = titulo(nome); uf = u; fonte = f; cid = titulo(nome.split(/\s+-\s+/)[0]); };
  const msgs = c.msgs.filter(m => !m.disparo);
  for (const m of msgs) if (m.role === 'consultor') for (const mm of m.text.matchAll(/Polo:\s*([^\n]+?)\s*-\s*([A-Z]{2})\s*$/gm)) setPolo(mm[1], mm[2], 'polo informado');
  if (!polo) for (const m of msgs) { const mm = /contato do polo[^\n]*\n+\s*([^\n]+?)\s*\n\s*([A-Z]{2})\s*\n/.exec(m.text); if (mm) setPolo(mm[1], mm[2], 'contato do polo'); }
  if (!polo) for (const m of msgs) for (const l of m.text.split('\n')) { const x = l.trim().replace(/^📍/, '').trim(); const mm = RE_UP.exec(x); if (mm && m.role !== 'cliente') setPolo(x.slice(0, -5), mm[1], 'linha CIDADE - UF'); }
  if (!polo) for (const m of msgs) { const mm = /polo de\s+([A-ZÁ-Úa-zá-ú ]+?)\s*-\s*([A-ZÁ-Ú ]+?)(?:\.|,|\?|$|\n)/.exec(m.text); if (mm && m.role !== 'cliente') setPolo(mm[1] + ' - ' + mm[2], '', 'polo de X'); }
  for (const m of msgs) { const mm = /cursar\s+.+?\s+em\s+([^\n,]+),\s*([A-Z]{2})\b/.exec(m.text); if (mm && m.role === 'consultor' && !uf) { cid = cid || titulo(mm[1]); uf = mm[2]; fonte = fonte || 'interesse (consultor)'; } }
  if (!uf || !cid) {
    let pend = false;
    for (const m of msgs) {
      if (m.role === 'consultor') { pend = /cidade e estado|qual cidade|cidade (?:e|do)|em qual cidade|sua cidade/i.test(m.text); continue; }
      if (m.role !== 'cliente') continue;
      const mm = /Cidade e Estado:?\s*([^\n]+)/i.exec(m.text) || /Cidade\s*:?\s*([^\n]+)/.exec(m.text);
      const cand = mm ? mm[1] : (pend ? m.text : '');
      if (cand) {
        let ci = '', u = '';
        for (const ln of cand.split('\n')) { [ci, u] = parseLoc(ln, true); if (ci || u) break; }
        if (ci || u) { cid = cid || ci; uf = uf || u; fonte = fonte || 'informado pelo cliente'; if (uf && cid) break; }
      }
      pend = false;
    }
  }
  return [polo, cid, uf, fonte];
}

function origemTipo(c) {
  const ev = c.eventos.map(e => e[1]).join(' ');
  if (c.msgs.some(m => m.disparo && m.sender && m.role === 'consultor')) return 'Disparo do próprio consultor';
  if (ev.includes('Insc. Orgânico Site')) return 'Inscrição orgânica (site)';
  if (ev.includes('Abandono do BOT')) return 'Abandono do bot';
  if (/cob|Cobran/i.test(c.origem)) return 'Cobrança/Negociação';
  if (c.origem) return 'Campanha: ' + c.origem.replace(/\s+/g, ' ').slice(0, 40);
  return 'Contato direto / outro';
}

// ============================ FEATURES POR CONVERSA ============================
function ativoPorDia(lista) {
  const por = {}; const s = [...lista].sort((a, b) => a - b);
  s.forEach((t, i) => {
    const d = diaDe(t); por[d] = (por[d] || 0) + MIN_POR_MSG;
    if (i) { const g = (t - s[i - 1]) / MIN; if (diaDe(s[i - 1]) === d && g <= GAP_ATIVO_MIN) por[d] += g; }
  });
  return por;
}

function features(consultor, c) {
  const nomeC = consultor.split(/\s+/).slice(0, 2).join(' ');
  const cons = c.msgs.filter(m => m.role === 'consultor' && !m.disparo), cli = c.msgs.filter(m => m.role === 'cliente');
  const assumidas = c.eventos.filter(([, e]) => e.startsWith('Conversa assumida por') && !/bot/i.test(e) && !e.includes('Edu')).map(e => e[0]);
  const evTs = c.eventos.map(e => e[0]);
  let allts = c.msgs.map(m => m.ts); if (!allts.length) allts = evTs;
  if (!allts.length) return null;
  const f = { consultor: nomeC, nome: c.nome, canal: c.canal, origem: origemTipo(c), atendida: cons.length > 0, assumida: assumidas.length > 0, t_assumida: min(assumidas), motivo: c.motivo, _c: c };
  const disp = c.msgs.filter(m => m.disparo && m.role === 'consultor');
  f.n_disparos = disp.length; f.t_disparo = min(disp.map(m => m.ts));
  f.venda = RE_VENDA.test(c.motivo);
  const t0 = min(allts), tCons = cons.length ? min(cons.map(m => m.ts)) : null;
  const tFim = max(c.eventos.length ? allts.concat([c.eventos[c.eventos.length - 1][0]]) : allts);
  const pix = cons.filter(m => RE_PIX.test(m.text)).map(m => m.ts), tPix = min(pix);
  let tBaixa = null; for (const [t, e] of c.eventos) if (e.startsWith('Atendimento finalizado') && RE_VENDA.test(e)) tBaixa = t;
  const pos = cons.filter(m => RE_POS.test(m.text)).map(m => m.ts), tPos = min(pos);
  const tVenda = f.venda ? min([tPix, tPos, tBaixa].filter(x => x != null)) : null;
  const tsAtivo = c.msgs.filter(m => (m.role === 'consultor' || m.role === 'cliente') && (tCons == null || m.ts >= tCons) && !m.disparo).map(m => m.ts);
  const ativo = tsAtivo.length ? ativoPorDia(tsAtivo) : {};
  const lat = []; let pend = null;
  [...c.msgs].sort((a, b) => a.ts - b.ts).forEach(m => {
    if (m.role === 'cliente') { if (pend == null) pend = m.ts; }
    else if (m.role === 'consultor' && !m.disparo && pend != null) { if (tCons != null && m.ts >= tCons) lat.push((m.ts - pend) / MIN); pend = null; }
  });
  const [grau, curso] = extrairCurso(c), [polo, cid, uf, fonte] = extrairLocal(c);
  Object.assign(f, { inicio_lead: t0, inicio_consultor: tCons, fim: tFim, t_pix: tPix, t_baixa: tBaixa, t_venda: tVenda,
    n_msg_consultor: cons.length, n_msg_cliente: cli.length, _ativo: ativo, _msgs_dia: cons.reduce((o, m) => (o[diaDe(m.ts)] = (o[diaDe(m.ts)] || 0) + 1, o), {}),
    dias_ativos: Object.keys(ativo).length, tempo_ativo_min: sum(Object.values(ativo)), span_h: tCons != null ? (tFim - tCons) / HORA : null,
    resp_mediana_min: median(lat), curso_grau: grau, curso, polo, cidade: cid, uf, fonte_local: fonte, pix_enviado: pix.length > 0 });
  if (f.venda && tVenda != null && tCons != null) {
    f.venda_apos_consultor_h = Math.max(0, (tVenda - tCons) / HORA); f.venda_apos_lead_h = Math.max(0, (tVenda - t0) / HORA);
    f.venda_dias = diaDe(tVenda) - diaDe(tCons);
    f.msgs_consultor_ate_venda = cons.filter(m => m.ts <= tVenda).length; f.msgs_cliente_ate_venda = cli.filter(m => m.ts <= tVenda).length;
  }
  return f;
}

function todasFeatures(parsed) {
  const rows = [];
  for (const p of parsed) for (const c of p.convs) { const f = features(p.consultor, c); if (f) rows.push(f); }
  // pós-processamento: cidade -> UF, vocabulário de cursos, resumo do Edu
  const norm = t => semAcento(t.toLowerCase()).replace(/\s+/g, ' ');
  const cidUf = {}; rows.forEach(r => { if (r.cidade && r.uf && !cidUf[norm(r.cidade)]) cidUf[norm(r.cidade)] = r.uf; });
  rows.forEach(r => {
    if (!r.uf && r.cidade) r.uf = cidUf[norm(r.cidade)] || '';
    if (!r.uf && r.cidade) for (const m of r._c.msgs) if (m.role === 'cliente' && /^\W*[A-Za-z]{2}\W*$/.test(m.text.trim()) && UF_SET.has(m.text.trim().replace(/[ .!]/g, '').toUpperCase())) { r.uf = m.text.trim().replace(/[ .!]/g, '').toUpperCase(); break; }
  });
  const cont = {}; rows.forEach(r => { if (r.curso) cont[r.curso] = (cont[r.curso] || 0) + 1; });
  const vocab = Object.keys(cont).filter(k => cont[k] >= 2 || k.length > 6).sort((a, b) => b.length - a.length);
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  rows.forEach(r => {
    if (!r.curso) { const tx = norm(r._c.msgs.filter(m => (m.role === 'cliente' || m.role === 'consultor') && !m.disparo).map(m => m.text).join(' ')); for (const k of vocab) if (new RegExp('\\b' + esc(norm(k)) + '\\b').test(tx)) { r.curso = k; break; } }
    r.curso = r.curso.replace(/\s*-\s*(Licenciatura|Bacharelado)$/, '');
    const res = r._c.resumo;
    if (res) {
      if (!r.curso) { const tn = norm(res); for (const k of vocab) if (new RegExp('\\b' + esc(norm(k)) + '\\b').test(tn)) { r.curso = k; break; } }
      if (!r.uf) for (const mm of res.matchAll(/([A-ZÁ-Ú][A-Za-zá-ú' ]{2,30}?)\s*(?:,|\/|\s-\s|-)\s*([A-Za-zá-ú]{2,20}(?: [a-zá-ú]+ [A-Za-zá-ú]+)?)\b/g)) {
        const u = ufDe(mm[2]);
        if (u && !/^(cliente|curso|atendente)/i.test(mm[1].trim())) { r.cidade = r.cidade || titulo(mm[1].includes(' - ') ? mm[1].split(' - ').pop() : mm[1]); r.uf = u; r.fonte_local = r.fonte_local || 'resumo do Edu'; break; }
      }
    }
  });
  return rows;
}

// ============================ TABELAS ============================
function categoria(r) {
  const ev = r._c.eventos.map(e => e[1]).join(' ');
  if (r.atendida) return r.venda ? '1 Venda (matrícula realizada)' : '2 Atendida pelo consultor, sem venda';
  if (r.assumida) {
    if (ev.includes('em massa')) return '3 Assumida pelo consultor e encerrada em massa, sem ele conversar';
    if (ev.includes('Atendente Virtual')) return '4 Assumida e encerrada pelo bot, sem o consultor conversar';
    return '5 Assumida pelo consultor, sem mensagem dele (outros)';
  }
  if (r.n_disparos) return '6 Só disparo do consultor, candidato não respondeu';
  if (ev.includes('Atendente Virtual')) return '7 Ficou só no bot, nunca chegou ao consultor';
  return '8 Outros / sem atividade';
}

function agrupa(rows, chave) { const m = new Map(); rows.forEach(r => { const k = chave(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); }); return m; }
const consultores = rows => [...new Set(rows.map(r => r.consultor))].sort();

function tResumo(rows) {
  return [...consultores(rows), 'Total'].map(cn => {
    const g = rows.filter(r => cn === 'Total' || r.consultor === cn), a = g.filter(r => r.atendida), v = g.filter(r => r.venda);
    const [lo, hi] = wilson(v.length, a.length);
    const hv = v.map(r => r.venda_apos_consultor_h).filter(x => x != null);
    return { consultor: cn, conversas_no_arquivo: g.length, assumidas: g.filter(r => r.assumida).length, atendimentos_efetivos: a.length, vendas: v.length,
      taxa_conversao: a.length ? v.length / a.length : null, ic95_min: lo, ic95_max: hi,
      msgs_consultor: sum(a.map(r => r.n_msg_consultor)), msgs_cliente: sum(a.map(r => r.n_msg_cliente)),
      mediana_ate_fechar: hm(median(hv)), media_ate_fechar: hm(mean(hv)),
      dias_ate_fechar_mediana: median(v.map(r => r.venda_dias).filter(x => x != null)), dias_ate_fechar_media: mean(v.map(r => r.venda_dias).filter(x => x != null)),
      tempo_ativo_mediano_conversa: mmHM(median(a.map(r => r.tempo_ativo_min))), tempo_ativo_medio_conversa: mmHM(mean(a.map(r => r.tempo_ativo_min))),
      tempo_ativo_por_venda: mmHM(mean(v.map(r => r.tempo_ativo_min))), msgs_consultor_por_venda: mean(v.map(r => r.msgs_consultor_ate_venda).filter(x => x != null)),
      pix_sem_baixa: g.filter(r => r.pix_enviado && !r.venda).length };
  });
}

function tTempo(rows) {
  const FAIXAS = [[0, 1, '≤ 1 hora'], [1, 6, '1 a 6 horas'], [6, 24, '6 a 24 horas'], [24, 48, '1 a 2 dias'], [48, 168, '2 a 7 dias'], [168, 1e9, '> 7 dias']];
  const v = rows.filter(r => r.venda && r.venda_apos_consultor_h != null);
  const est = [], faixas = [], acum = [];
  [['Total', v], ...consultores(rows).map(c => [c, v.filter(r => r.consultor === c)])].forEach(([nome, g]) => {
    [['Horas desde a 1ª msg do consultor até o fechamento', 'venda_apos_consultor_h'], ['Horas desde a 1ª msg do lead até o fechamento', 'venda_apos_lead_h'], ['Dias corridos até o fechamento', 'venda_dias'], ['Msgs do consultor até o fechamento', 'msgs_consultor_ate_venda'], ['Msgs do cliente até o fechamento', 'msgs_cliente_ate_venda'], ['Tempo ativo até o fim (min)', 'tempo_ativo_min']].forEach(([lab, col]) => {
      const x = g.map(r => r[col]).filter(y => y != null);
      est.push({ consultor: nome, metrica: lab, n: x.length, media: mean(x), mediana: median(x), p25: pctl(x, .25), p75: pctl(x, .75), p90: pctl(x, .9), minimo: min(x), maximo: max(x) });
    });
    let cum = 0;
    FAIXAS.forEach(([lo, hi, lab]) => { const k = g.filter(r => r.venda_apos_consultor_h >= lo && r.venda_apos_consultor_h < hi).length; cum += k; faixas.push({ consultor: nome, faixa: lab, vendas: k, pct: g.length ? k / g.length : null, pct_acumulado: g.length ? cum / g.length : null }); });
    [1, 3, 6, 12, 24, 48, 72, 168, 336, 720].forEach(h => { const k = g.filter(r => r.venda_apos_consultor_h <= h).length; const [lo, hi] = wilson(k, g.length); acum.push({ consultor: nome, ate_horas: h, vendas_ate_ai: k, prob_acumulada: g.length ? k / g.length : null, ic95_min: lo, ic95_max: hi }); });
  });
  return { estatisticas_tempo: est, faixas_tempo: faixas, prob_acumulada: acum };
}

function tVolume(rows) {
  const at = rows.filter(r => r.atendida && r.inicio_consultor != null), vend = rows.filter(r => r.venda && r.t_venda != null);
  const asm = rows.filter(r => r.assumida), dsp = rows.filter(r => r.t_disparo != null);
  const semanaIni = d => d - ((new Date(d * DIA).getUTCDay() + 6) % 7);
  const mesIni = d => { const x = new Date(d * DIA); return diaDe(Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), 1)); };
  const niveis = { volume_dia: [d => d, d => fmtDia(d)], volume_semana: [semanaIni, d => fmtDia(d) + ' a ' + fmtDia(d + 6)], volume_mes: [mesIni, d => `${pad(new Date(d * DIA).getUTCMonth() + 1)}/${new Date(d * DIA).getUTCFullYear()}`] };
  const out = {};
  for (const [nome, [fn, lab]] of Object.entries(niveis)) {
    const linhas = [];
    [...consultores(rows), 'Total'].forEach(cn => {
      const sel = r => cn === 'Total' || r.consultor === cn;
      const A = at.filter(sel), V = vend.filter(sel), AS = asm.filter(sel), DS = dsp.filter(sel);
      const ativ = new Map();                 // período -> conversa -> {min, msgs}
      A.forEach((r, i) => Object.entries(r._ativo).forEach(([d, mins]) => { const p = fn(+d); if (!ativ.has(p)) ativ.set(p, new Map()); const m = ativ.get(p); const o = m.get(r) || { min: 0, msgs: 0 }; o.min += mins; o.msgs += r._msgs_dia[d] || 0; m.set(r, o); }));
      const pers = new Set([...A.map(r => fn(diaDe(r.inicio_consultor))), ...V.map(r => fn(diaDe(r.t_venda))), ...AS.map(r => fn(diaDe(r.t_assumida))), ...DS.map(r => fn(diaDe(r.t_disparo))), ...ativ.keys()]);
      [...pers].sort((a, b) => a - b).forEach(p => {
        const ga = A.filter(r => fn(diaDe(r.inicio_consultor)) === p), am = ativ.get(p) || new Map(), mins = [...am.values()].map(o => o.min);
        linhas.push({ consultor: cn, periodo: lab(p), _ord: p, dia_semana: nome === 'volume_dia' ? DIAS[new Date(p * DIA).getUTCDay()] : '',
          conversas_assumidas: AS.filter(r => fn(diaDe(r.t_assumida)) === p).length, disparos_do_consultor: DS.filter(r => fn(diaDe(r.t_disparo)) === p).length,
          atendimentos_iniciados: ga.length, conversas_com_atividade: am.size, vendas_fechadas: V.filter(r => fn(diaDe(r.t_venda)) === p).length,
          vendas_das_iniciadas: ga.filter(r => r.venda).length, msgs_consultor: sum([...am.values()].map(o => o.msgs)),
          horas_ativas: hm(sum(mins) / 60), tempo_ativo_medio_conversa: mmHM(mean(mins)), tempo_ativo_mediano_conversa: mmHM(median(mins)),
          duracao_mediana_conversa: hm(median(ga.map(r => r.span_h).filter(x => x != null))) });
      });
    });
    out[nome] = linhas;
  }
  const at2 = at.map(r => ({ r, h: new Date(r.inicio_consultor).getUTCHours(), d: new Date(r.inicio_consultor).getUTCDay() }));
  out.por_hora = [...Array(24).keys()].map(h => ({ hora: pad(h) + ':00', atendimentos: at2.filter(x => x.h === h).length, vendas_do_atendimento: at2.filter(x => x.h === h && x.r.venda).length, vendas_fechadas_na_hora: vend.filter(r => new Date(r.t_venda).getUTCHours() === h).length }));
  out.por_dia_semana = [1, 2, 3, 4, 5, 6, 0].map(d => { const a = at2.filter(x => x.d === d); return { dia: DIAS[d], atendimentos: a.length, vendas: a.filter(x => x.r.venda).length, taxa: a.length ? a.filter(x => x.r.venda).length / a.length : null }; });
  return out;
}

function tCategorias(rows) {
  const cs = consultores(rows); const m = agrupa(rows, categoria);
  const cats = [...m.keys()].sort();
  const categorias = cats.map(k => { const g = m.get(k); const o = { situacao: k.slice(2), ordem: +k[0] }; cs.forEach(c => o[c] = g.filter(r => r.consultor === c).length); o.total = g.length; o.pct_do_arquivo = g.length / rows.length; return o; });
  const lista = rows.filter(r => !r.atendida).sort((a, b) => a.inicio_lead - b.inicio_lead).map(r => ({ consultor: r.consultor, cliente: r.nome.slice(0, 40), data: fmtD(r.inicio_lead), hora: fmtH(r.inicio_lead), situacao: categoria(r).slice(2), motivo: r.motivo || 'sem motivo', candidato_respondeu: r.n_msg_cliente > 0 ? 'Sim' : 'Não' }));
  return { categorias, sem_consultor_lista: lista };
}

function tFunil(rows) {
  const RX_APRES = /mensalidade|bolsa|desconto|investimento/i, RX_DADOS = /preciso dos seguintes dados|acaba de realizar sua inscri|realizar a sua inscri|preencha as informa|dados pessoais|pr[oó]xima etapa da sua matr|podemos dar continuidade/i;
  const N = ['1 Conversa assumida pelo consultor', '2 Consultor enviou mensagem (atendimento efetivo)', '3 Cliente respondeu ao consultor', '4 Consultor apresentou curso/valores', '5 Cliente reagiu à apresentação', '6 Pedido de dados/inscrição', '7 PIX/boleto enviado', '8 Matrícula realizada (venda)'];
  const out = [];
  [...consultores(rows), 'Total'].forEach(cn => {
    const g = rows.filter(r => cn === 'Total' || r.consultor === cn), cont = N.map(() => 0);
    g.forEach(r => {
      const ms = r._c.msgs.filter(m => !m.disparo).sort((a, b) => a.ts - b.ts), cm = ms.filter(m => m.role === 'consultor');
      const fl = [r.assumida || cm.length > 0, cm.length > 0, false, false, false, false, false, r.venda];
      if (cm.length) {
        const t1 = cm[0].ts; fl[2] = ms.some(m => m.role === 'cliente' && m.ts >= t1);
        const ap = cm.filter(m => RX_APRES.test(m.text) && m.text.length > 150).map(m => m.ts);
        fl[3] = ap.length > 0; fl[4] = ap.length > 0 && ms.some(m => m.role === 'cliente' && m.ts > min(ap));
        fl[5] = cm.some(m => RX_DADOS.test(m.text)); fl[6] = r.pix_enviado;
      }
      for (let i = fl.length - 2; i >= 0; i--) fl[i] = fl[i] || fl[i + 1];
      fl.forEach((x, i) => { if (x) cont[i]++; });
    });
    N.forEach((n, i) => out.push({ consultor: cn, etapa: n.slice(2), conversas: cont[i], pct_do_atendimento_efetivo: cont[1] ? cont[i] / cont[1] : null, pct_da_etapa_anterior: i && cont[i - 1] ? cont[i] / cont[i - 1] : null }));
  });
  return out;
}

function tLocal(rows, col, nome) {
  const cs = consultores(rows), nV = rows.filter(r => r.venda).length;
  return [...agrupa(rows.filter(r => r.atendida && r[col]), r => r[col])].map(([k, g]) => {
    const v = g.filter(r => r.venda).length, [lo, hi] = wilson(v, g.length);
    const o = { [nome]: k, conversas_com_dado: g.length, vendas: v, taxa: v / g.length, ic95_min: lo, ic95_max: hi };
    cs.forEach(c => o['vendas_' + c.split(' ')[0]] = g.filter(r => r.venda && r.consultor === c).length);
    o.pct_das_vendas = nV ? v / nV : null; return o;
  }).sort((a, b) => b.vendas - a.vendas || b.conversas_com_dado - a.conversas_com_dado);
}

function normMsg(txt, nomes) {
  let t = txt.replace(/https?:\/\/\S+|www\.\S+/g, ' ').replace(/00020101\S+/g, ' pixcode ');
  (nomes.match(/[A-Za-zÀ-ú]{3,}/g) || []).forEach(tok => { t = t.replace(new RegExp('(^|[^A-Za-zÀ-ú])' + tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-zÀ-ú])', 'gi'), ' '); });
  t = semAcento(t.toLowerCase()).replace(/\d+/g, '0').replace(/[^a-z0\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const w = t.split(' '); return w.length >= 4 ? w.slice(0, 8).join(' ') : '';
}
function tMensagens(rows, minVendas = 2) {
  const at = rows.filter(r => r.atendida), A = at.length, V = at.filter(r => r.venda).length, reg = new Map();
  at.forEach((r, idx) => {
    const c = r._c, ms = c.msgs.filter(m => !m.disparo).sort((a, b) => a.ts - b.ts);
    const ci = ms.map((m, i) => (m.role === 'consultor' && m.text.length >= 20) ? i : -1).filter(i => i >= 0);
    ci.forEach((i, k) => {
      const m = ms[i], key = normMsg(m.text, c.nome + ' ' + c.consultor);
      if (!key || key.startsWith('pixcode')) return;
      if (!reg.has(key)) reg.set(key, { convs: new Set(), vendas: new Set(), pre: new Set(), preV: new Set(), usosV: 0, pos: [], tmin: [], quem: {}, ex: null, etapa: null });
      const e = reg.get(key); e.convs.add(idx);
      e.quem[r.consultor.split(' ')[0]] = (e.quem[r.consultor.split(' ')[0]] || 0) + 1;
      const antes = !r.venda || (r.t_venda != null && m.ts <= r.t_venda);
      if (antes) e.pre.add(idx);
      if (r.venda) {
        e.vendas.add(idx); e.usosV++; if (antes) e.preV.add(idx);
        e.pos.push(ci.length > 1 ? k / (ci.length - 1) : 0); if (r.inicio_consultor != null) e.tmin.push((m.ts - r.inicio_consultor) / MIN);
        if (!e.ex) { const prev = [...ms.slice(0, i)].reverse().find(x => x.role === 'cliente'), nxt = ms.slice(i + 1).find(x => x.role === 'cliente'); e.ex = { t: m.text, prev: prev ? prev.text : '', nxt: nxt ? nxt.text : '', quem: r.consultor.split(' ')[0], nome: c.nome }; }
      }
      if (!e.etapa) e.etapa = estagio(m.text);
    });
  });
  const out = [];
  reg.forEach(e => {
    if (e.vendas.size < minVendas) return;
    const posF = '67'.includes(e.etapa[0]), npre = e.pre.size, npv = e.preV.size, restK = V - npv, restN = A - npre;
    out.push({ etapa: e.etapa.slice(2), mensagem_exemplo: mascarar(e.ex.t).slice(0, 600), quem_usou: Object.entries(e.quem).map(([k, v]) => `${k} (${v})`).join(', '),
      conversas_que_usaram: e.convs.size, vendas_com_a_mensagem: e.vendas.size, pct_das_vendas: V ? e.vendas.size / V : null,
      taxa_quando_usada: posF || !npre ? null : npv / npre, taxa_quando_nao_usada: posF || !restN ? null : restK / restN,
      lift: posF || !npre || !restN || !restK ? null : (npv / npre) / (restK / restN), posicao_mediana_no_roteiro: median(e.pos), minutos_apos_inicio_mediana: median(e.tmin),
      cliente_disse_antes: mascarar(e.ex.prev).slice(0, 300), cliente_respondeu_depois: mascarar(e.ex.nxt).slice(0, 300), exemplo_em: `${e.ex.nome} (${e.ex.quem})`, pos_fechamento: posF });
  });
  return out.sort((a, b) => b.vendas_com_a_mensagem - a.vendas_com_a_mensagem);
}

function tCursos(rows) {
  const cs = consultores(rows), nV = rows.filter(r => r.venda).length;
  return [...agrupa(rows.filter(r => r.atendida && r.curso), r => r.curso)].map(([k, g]) => {
    const v = g.filter(r => r.venda).length, [lo, hi] = wilson(v, g.length), gr = g.map(r => r.curso_grau).filter(Boolean);
    const o = { curso: k, grau: gr[0] || '', conversas_com_curso: g.length, vendas: v, taxa: v / g.length, ic95_min: lo, ic95_max: hi };
    cs.forEach(c => o['vendas_' + c.split(' ')[0]] = g.filter(r => r.venda && r.consultor === c).length);
    o.pct_das_vendas = nV ? v / nV : null; return o;
  }).sort((a, b) => b.vendas - a.vendas || b.conversas_com_curso - a.conversas_com_curso);
}

function tFatores(rows) {
  const d = rows.filter(r => r.atendida && r.inicio_consultor != null), K = d.filter(r => r.venda).length, N = d.length, p0 = K / N, out = [];
  const faixaH = h => h <= 5 ? 'madrugada 0-5h' : h <= 11 ? 'manhã 6-11h' : h <= 17 ? 'tarde 12-17h' : 'noite 18-23h';
  const fat = { consultor: r => r.consultor, origem: r => r.origem, canal: r => r.canal, hora_inicio: r => faixaH(new Date(r.inicio_consultor).getUTCHours()), dia_semana_inicio: r => DIAS[new Date(r.inicio_consultor).getUTCDay()],
    resposta_consultor: r => r.resp_mediana_min == null ? 'sem medição' : r.resp_mediana_min <= 5 ? '≤5 min' : r.resp_mediana_min <= 15 ? '5-15 min' : r.resp_mediana_min <= 60 ? '15-60 min' : '>60 min' };
  for (const [f, fn] of Object.entries(fat)) agrupa(d, fn).forEach((g, k) => { if (g.length < 5) return; const v = g.filter(r => r.venda).length, [lo, hi] = wilson(v, g.length); out.push({ fator: f, categoria: k, conversas: g.length, vendas: v, taxa_conversao: v / g.length, ic95_min: lo, ic95_max: hi, taxa_bayes: (v + 1) / (g.length + 2), lift_vs_media: p0 ? (v / g.length) / p0 : null }); });
  return out.sort((a, b) => a.fator.localeCompare(b.fator) || b.vendas - a.vendas);
}

function tVendas(rows) {
  return rows.filter(r => r.venda).sort((a, b) => (a.t_venda || 0) - (b.t_venda || 0)).map(r => ({ consultor: r.consultor.split(' ')[0], cliente: r.nome.slice(0, 30), curso: r.curso || '—', cidade: r.cidade || '—', uf: r.uf || '—', polo: r.polo || '—',
    data_lead: fmtD(r.inicio_lead), hora_lead: fmtH(r.inicio_lead), data_1o_atendimento: fmtD(r.inicio_consultor), hora_1o_atendimento: fmtH(r.inicio_consultor),
    data_fechamento: fmtD(r.t_venda), hora_fechamento: fmtH(r.t_venda), tempo_ate_fechar: hm(r.venda_apos_consultor_h), dias: r.venda_dias ?? '', msgs_consultor: r.msgs_consultor_ate_venda ?? '', tempo_ativo: mmHM(r.tempo_ativo_min), origem: r.origem.slice(0, 40) }));
}

function analisar(textos) {
  const parsed = textos.map(parseArquivo), rows = todasFeatures(parsed);
  const t = tTempo(rows), v = tVolume(rows), c = tCategorias(rows);
  const clean = l => l.map(o => { const x = { ...o }; delete x._ord; return x; });
  return { periodo: parsed[0] ? [fmtD(parsed[0].periodo[0]), fmtD(parsed[0].periodo[1])] : null,
    resumo: tResumo(rows), ...t, volume_dia: clean(v.volume_dia), volume_semana: clean(v.volume_semana), volume_mes: clean(v.volume_mes), por_hora: v.por_hora, por_dia_semana: v.por_dia_semana,
    categorias: c.categorias, sem_consultor_lista: c.sem_consultor_lista, funil: tFunil(rows), cursos: tCursos(rows),
    polos: tLocal(rows, 'polo', 'polo'), cidades: tLocal(rows, 'cidade', 'cidade'), estados: tLocal(rows, 'uf', 'uf'),
    mensagens_nas_vendas: tMensagens(rows), fatores_probabilidade: tFatores(rows), vendas: tVendas(rows),
    todas_conversas: rows.map(r => ({ consultor: r.consultor, cliente: r.nome, origem: r.origem, atendida: r.atendida, venda: r.venda, motivo: r.motivo, curso: r.curso, cidade: r.cidade, uf: r.uf, polo: r.polo, data_lead: fmtD(r.inicio_lead), hora_lead: fmtH(r.inicio_lead), msgs_consultor: r.n_msg_consultor, msgs_cliente: r.n_msg_cliente, tempo_ativo: mmHM(r.tempo_ativo_min) })) };
}

// ============================ EXPORTAÇÃO / INTERFACE ============================
function paraCSV(linhas) {
  if (!linhas.length) return '';
  const cols = Object.keys(linhas[0]), esc = v => { v = v == null ? '' : (typeof v === 'number' ? String(Math.round(v * 10000) / 10000).replace('.', ',') : String(v)); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  return '﻿' + [cols.join(';'), ...linhas.map(l => cols.map(c => esc(l[c])).join(';'))].join('\r\n');
}
const TITULOS = { resumo: 'Resumo por consultor', categorias: 'Conversas por situação (bot x consultor)', sem_consultor_lista: 'Conversas sem mensagem do consultor', funil: 'Funil', estatisticas_tempo: 'Tempo até fechar (estatísticas)', faixas_tempo: 'Vendas por faixa de tempo', prob_acumulada: 'Probabilidade acumulada de fechar', volume_dia: 'Volume por dia', volume_semana: 'Volume por semana', volume_mes: 'Volume por mês', por_hora: 'Por hora', por_dia_semana: 'Por dia da semana', cursos: 'Cursos', estados: 'Estados (UF)', cidades: 'Cidades', polos: 'Polos', mensagens_nas_vendas: 'Mensagens nas vendas (com contexto)', fatores_probabilidade: 'Probabilidade por fator', vendas: 'Vendas detalhadas', todas_conversas: 'Todas as conversas' };
const fmtCel = v => v == null ? '—' : typeof v === 'boolean' ? (v ? 'Sim' : 'Não') : typeof v === 'number' ? (Number.isInteger(v) ? v.toLocaleString('pt-BR') : (Math.abs(v) <= 1.0001 && v !== 0 ? (v * 100).toFixed(1).replace('.', ',') + '%' : v.toLocaleString('pt-BR', { maximumFractionDigits: 2 }))) : String(v);

// ---- estilo do painel (mesmo visual do painel de vendas; funciona claro e escuro) ----
const CSS = `
.rv{--fg:#1f1e1d;--mut:#6b6a66;--panel:#faf9f5;--line:#e3e1d8;--grid:#8883;--c1:#c96442;--c2:#3b7ea1;--c3:#7a9a4a;--c4:#8b6bb1;
 font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--fg);max-width:1180px;margin:0 auto;padding:8px 4px 40px;line-height:1.45}
@media(prefers-color-scheme:dark){.rv{--fg:#ececea;--mut:#a3a29c;--panel:#26251f;--line:#3a3933;--c1:#e08a6a;--c2:#6cb0d4;--c3:#a3c46d;--c4:#b69be0}}
.rv h1{font-family:Georgia,"Times New Roman",serif;font-weight:400;font-size:30px;margin:0 0 6px}
.rv h2{font-size:18px;font-weight:500;margin:38px 0 4px}
.rv .sub{color:var(--mut);font-size:14px;margin:0 0 10px}
.rv .note{color:var(--mut);font-size:12px;margin:6px 0 10px}
.rv .up{border:1.5px dashed var(--line);border-radius:10px;padding:18px;background:var(--panel);margin:14px 0}
.rv .up button,.rv .dl{padding:7px 14px;border-radius:7px;border:1px solid var(--line);background:var(--panel);color:var(--fg);cursor:pointer;font-size:13px}
.rv .up button:hover,.rv .dl:hover{border-color:var(--c1)}
.rv nav{position:sticky;top:0;z-index:5;display:flex;gap:6px;flex-wrap:wrap;padding:8px 0;background:var(--bg,transparent);backdrop-filter:blur(6px)}
.rv nav a{font-size:12px;color:var(--mut);text-decoration:none;border:1px solid var(--line);border-radius:999px;padding:3px 11px}
.rv nav a:hover{color:var(--fg);border-color:var(--c1)}
.rv .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:14px 0}
.rv .card{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:14px}
.rv .card .l{font-size:12px;color:var(--mut)}
.rv .card .v{font-family:Georgia,serif;font-size:28px;font-variant-numeric:tabular-nums;margin-top:2px}
.rv .card .s{font-size:12px;color:var(--mut);margin-top:2px}
.rv .two{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px}
.rv .wrap{overflow:auto;max-height:420px;border:1px solid var(--line);border-radius:10px;margin:8px 0}
.rv table{border-collapse:collapse;width:100%;font-size:12px;font-variant-numeric:tabular-nums}
.rv th{position:sticky;top:0;background:var(--panel);text-align:left;padding:6px 8px;border-bottom:1px solid var(--line);white-space:nowrap}
.rv td{padding:5px 8px;border-bottom:1px solid var(--line);vertical-align:top;max-width:460px}
.rv td.n,.rv th.n{text-align:right;white-space:nowrap}
.rv .hb{display:grid;grid-template-columns:minmax(120px,38%) 1fr auto;gap:6px 10px;align-items:center;font-size:12px;margin:8px 0}
.rv .hb .bar{height:14px;background:var(--grid);border-radius:3px;position:relative}
.rv .hb .bar i{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:var(--c1)}
.rv .hb .vl{text-align:right;font-variant-numeric:tabular-nums}
.rv .cols{display:flex;align-items:flex-end;gap:3px;height:190px;margin:12px 0 0;border-bottom:1px solid var(--line)}
.rv .cols .c{flex:1;min-width:6px;display:flex;flex-direction:column-reverse;height:100%}
.rv .cols .c i{display:block;width:100%}
.rv .xl{display:flex;gap:3px;margin:3px 0 8px}.rv .xl span{flex:1;min-width:6px;font-size:10px;color:var(--mut);text-align:center;overflow:hidden;white-space:nowrap}
.rv .xl.rot span{writing-mode:vertical-rl;transform:rotate(180deg);height:62px;text-align:left}
.rv .leg{font-size:12px;color:var(--mut);display:flex;gap:14px;flex-wrap:wrap}.rv .leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px}
.rv details{margin-top:24px}.rv summary{cursor:pointer;font-weight:500;padding:6px 0}
`;
const CORES = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'];
const E = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

function kpi(l, v, s) { const c = E('div', 'card'); c.appendChild(E('div', 'l', l)); c.appendChild(E('div', 'v', v)); if (s) c.appendChild(E('div', 's', s)); return c; }
function hbar(rows, lab, val, fmt) {
  const d = E('div', 'hb'), mx = Math.max(1, ...rows.map(r => r[val] || 0));
  rows.forEach(r => { d.appendChild(E('div', 'lb', r[lab])); const b = E('div', 'bar'), i = E('i'); i.style.width = (100 * (r[val] || 0) / mx) + '%'; b.appendChild(i); d.appendChild(b); d.appendChild(E('div', 'vl', fmt ? fmt(r[val]) : fmtCel(r[val]))); });
  return d;
}
function cols(rows, lab, series, rot) {            // series: [{nome, campo, cor}] colunas empilhadas
  const box = E('div'), c = E('div', 'cols'), tot = rows.map(r => sum(series.map(s => r[s.campo] || 0))), mx = Math.max(1, ...tot);
  rows.forEach((r, i) => { const col = E('div', 'c'); col.title = r[lab] + ': ' + series.map(s => s.nome + ' ' + (r[s.campo] || 0)).join(' · '); series.forEach(s => { const b = E('i'); b.style.height = (100 * (r[s.campo] || 0) / mx) + '%'; b.style.background = s.cor; col.appendChild(b); }); c.appendChild(col); });
  const x = E('div', 'xl' + (rot ? ' rot' : '')); rows.forEach(r => x.appendChild(E('span', '', r[lab])));
  const lg = E('div', 'leg'); series.forEach(s => { const sp = E('span'); const i = E('i'); i.style.background = s.cor; sp.appendChild(i); sp.appendChild(document.createTextNode(s.nome)); lg.appendChild(sp); });
  box.appendChild(c); box.appendChild(x); if (series.length > 1) box.appendChild(lg); return box;
}
function tabela(l, k, aberta) {
  const frag = document.createDocumentFragment();
  const b = E('button', 'dl', 'Baixar CSV'); b.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([paraCSV(l)], { type: 'text/csv;charset=utf-8' })); a.download = k + '.csv'; a.click(); };
  frag.appendChild(b);
  const w = E('div', 'wrap'), t = E('table'), cols = Object.keys(l[0]), th = E('tr');
  const num = c => typeof l[0][c] === 'number';
  cols.forEach(c => th.appendChild(E('th', num(c) ? 'n' : '', c.replace(/_/g, ' ')))); const hd = E('thead'); hd.appendChild(th); t.appendChild(hd);
  const tb = E('tbody'); l.slice(0, 500).forEach(r => { const tr = E('tr'); cols.forEach(c => tr.appendChild(E('td', num(c) ? 'n' : '', fmtCel(r[c])))); tb.appendChild(tr); });
  t.appendChild(tb); w.appendChild(t); frag.appendChild(w);
  if (l.length > 500) frag.appendChild(E('p', 'note', `Mostrando 500 de ${l.length} linhas. O CSV baixa completo.`));
  return frag;
}

function montar(alvo) {
  const el = typeof alvo === 'string' ? document.querySelector(alvo) : alvo;
  el.innerHTML = `<style>${CSS}</style><div class="rv"><h1>Painel de vendas</h1><p class="sub">Selecione os arquivos .txt do Omnichat (um por consultor). Tudo é processado no seu navegador, nada é enviado para servidor.</p>
  <div class="up"><input type="file" id="rv-f" accept=".txt" multiple> <button id="rv-ok">Analisar</button><p class="note" id="rv-st"></p></div><div id="rv-out"></div></div>`;
  const st = el.querySelector('#rv-st'), out = el.querySelector('#rv-out');
  el.querySelector('#rv-ok').onclick = async () => {
    const fs = [...el.querySelector('#rv-f').files]; if (!fs.length) { st.textContent = 'Escolha pelo menos um arquivo.'; return; }
    st.textContent = 'Lendo e analisando…'; await new Promise(r => setTimeout(r, 30));
    try {
      const R = analisar(await Promise.all(fs.map(f => f.text())));
      st.textContent = ''; out.innerHTML = '';
      const tot = R.resumo.find(r => r.consultor === 'Total') || R.resumo[0], cons = R.resumo.filter(r => r.consultor !== 'Total');
      const nomes = cons.map(c => c.consultor), cor = n => CORES[nomes.indexOf(n) % 4];
      const semCons = R.sem_consultor_lista.length;
      const sec = (id, titulo, nota) => { const h = E('h2', '', titulo); h.id = 'rv-' + id; out.appendChild(h); if (nota) out.appendChild(E('p', 'note', nota)); };
      // navegação
      const nav = E('nav'); [['geral', 'Visão geral'], ['bot', 'Sem consultor'], ['tempo', 'Tempo'], ['volume', 'Volume'], ['funil', 'Funil'], ['msgs', 'Mensagens'], ['locais', 'Cursos e locais'], ['vendas', 'Vendas'], ['fatores', 'Fatores'], ['dados', 'Todas as tabelas']].forEach(([id, t]) => { const a = E('a', '', t); a.href = '#rv-' + id; a.onclick = e => { e.preventDefault(); out.querySelector('#rv-' + id).scrollIntoView({ behavior: 'smooth' }); }; nav.appendChild(a); }); out.appendChild(nav);
      // visão geral
      out.appendChild(E('p', 'sub', `Período de ${R.periodo[0]} a ${R.periodo[1]}: ${tot.vendas} vendas em ${tot.atendimentos_efetivos} atendimentos com mensagem do consultor (${fmtCel(tot.taxa_conversao)}). Outras ${semCons} conversas ficaram só no bot ou foram encerradas sem o consultor conversar com o candidato.`));
      const g = E('div', 'grid'); [['Vendas (matrículas)', tot.vendas], ['Atendimentos efetivos', tot.atendimentos_efetivos, 'consultor escreveu'], ['Taxa de conversão', fmtCel(tot.taxa_conversao), `IC95% ${fmtCel(tot.ic95_min)} a ${fmtCel(tot.ic95_max)}`], ['Conversas no arquivo', tot.conversas_no_arquivo], ['Sem conversa do consultor', semCons, 'bot / encerradas em massa'], ['Tempo mediano até fechar', tot.mediana_ate_fechar, 'hh:mm após 1ª msg do consultor'], ['Tempo ativo por venda', tot.tempo_ativo_por_venda, 'hh:mm conversando'], ['Msgs do consultor por venda', fmtCel(tot.msgs_consultor_por_venda)]].forEach(a => g.appendChild(kpi(a[0], fmtCel(a[1]), a[2]))); g.id = 'rv-geral'; out.appendChild(g);
      sec('cmp', 'Consultores lado a lado', 'Taxa = vendas ÷ atendimentos efetivos. Poucas vendas dão resultados instáveis: olhe o intervalo de confiança.'); out.appendChild(tabela(R.resumo, 'resumo'));
      // bot
      sec('bot', 'Conversas no bot ou encerradas sem o consultor conversar', 'Cada conversa do arquivo cai em uma situação. As situações 3 a 8 não têm mensagem do consultor para o candidato.');
      out.appendChild(hbar(R.categorias, 'situacao', 'total')); out.appendChild(tabela(R.categorias, 'categorias'));
      const d1 = E('details'); d1.appendChild(E('summary', '', `Lista das ${semCons} conversas sem consultor`)); d1.appendChild(tabela(R.sem_consultor_lista, 'sem_consultor_lista')); out.appendChild(d1);
      // tempo
      sec('tempo', 'Tempo para converter', 'Do 1º atendimento do consultor até o PIX/boleto ou a baixa.');
      const fx = R.faixas_tempo.filter(r => r.consultor === 'Total'); const two = E('div', 'two');
      const f1 = E('div'); f1.appendChild(cols(fx.map(r => ({ ...r, pct100: Math.round(r.pct * 1000) / 10 })), 'faixa', [{ nome: 'Vendas', campo: 'vendas', cor: 'var(--c1)' }])); f1.appendChild(E('p', 'note', 'Vendas por faixa de tempo até fechar')); two.appendChild(f1);
      const f2 = E('div'); f2.appendChild(hbar(R.prob_acumulada.filter(r => r.consultor === 'Total'), 'ate_horas', 'prob_acumulada', v => fmtCel(v))); f2.appendChild(E('p', 'note', 'Probabilidade acumulada de fechar até X horas')); two.appendChild(f2); out.appendChild(two);
      out.appendChild(tabela(R.estatisticas_tempo, 'estatisticas_tempo'));
      // volume
      sec('volume', 'Volume e tempo por dia, semana e mês');
      const tv = E('div', 'two'), serie = campo => cons.map(c => ({ nome: c.consultor, campo, cor: cor(c.consultor) }));
      const porC = (L, campo) => { const per = [...new Set(L.filter(r => r.consultor !== 'Total').map(r => r.periodo))]; return per.map(p => { const o = { periodo: p }; cons.forEach(c => { const x = L.find(r => r.consultor === c.consultor && r.periodo === p); o[c.consultor] = x ? x[campo] : 0; }); return o; }); };
      const ser = cons.map(c => ({ nome: c.consultor, campo: c.consultor, cor: cor(c.consultor) }));
      [['atendimentos_iniciados', 'Atendimentos por dia'], ['vendas_fechadas', 'Vendas por dia']].forEach(([campo, t]) => { const b = E('div'); b.appendChild(cols(porC(R.volume_dia, campo), 'periodo', ser, true)); b.appendChild(E('p', 'note', t)); tv.appendChild(b); }); out.appendChild(tv);
      const th2 = E('div', 'two'); const bh = E('div'); bh.appendChild(cols(R.por_hora, 'hora', [{ nome: 'Atendimentos', campo: 'atendimentos', cor: 'var(--c1)' }, { nome: 'Vendas', campo: 'vendas_do_atendimento', cor: 'var(--c2)' }], true)); bh.appendChild(E('p', 'note', 'Por hora do dia em que o consultor começou')); th2.appendChild(bh);
      const bd = E('div'); bd.appendChild(cols(R.por_dia_semana, 'dia', [{ nome: 'Atendimentos', campo: 'atendimentos', cor: 'var(--c1)' }, { nome: 'Vendas', campo: 'vendas', cor: 'var(--c2)' }])); bd.appendChild(E('p', 'note', 'Por dia da semana')); th2.appendChild(bd); out.appendChild(th2);
      [['volume_semana', 'Por semana'], ['volume_mes', 'Por mês'], ['volume_dia', 'Por dia']].forEach(([k, t]) => { const d = E('details'); d.appendChild(E('summary', '', t)); d.appendChild(tabela(R[k], k)); out.appendChild(d); });
      // funil
      sec('funil', 'Funil de atendimento'); const ft = R.funil.filter(r => r.consultor === 'Total'); out.appendChild(hbar(ft, 'etapa', 'conversas')); out.appendChild(tabela(R.funil, 'funil'));
      // mensagens
      sec('msgs', 'Mensagens que mais aparecem nas vendas', 'Lift acima de 1 = quem usou a mensagem fechou mais do que quem não usou (correlação, não prova de causa).'); if (R.mensagens_nas_vendas.length) out.appendChild(tabela(R.mensagens_nas_vendas, 'mensagens_nas_vendas'));
      // locais
      sec('locais', 'Cursos, estados, cidades e polos'); const lt = E('div', 'two');
      [['cursos', 'curso', 'vendas', 'Cursos mais vendidos'], ['estados', 'uf', 'vendas', 'Estados com mais vendas']].forEach(([k, lab, val, t]) => { const b = E('div'); b.appendChild(E('p', 'note', t)); b.appendChild(hbar(R[k].slice(0, 10), lab, val)); lt.appendChild(b); }); out.appendChild(lt);
      const cov = k => R.vendas.filter(v => v[k] && v[k] !== '—').length; out.appendChild(E('p', 'note', `Cobertura nas ${R.vendas.length} vendas: curso ${cov('curso')}, cidade ${cov('cidade')}, estado ${cov('uf')}, polo ${cov('polo')}.`));
      [['cursos', 'Cursos'], ['estados', 'Estados'], ['cidades', 'Cidades'], ['polos', 'Polos']].forEach(([k, t]) => { if (!R[k].length) return; const d = E('details'); d.appendChild(E('summary', '', t)); d.appendChild(tabela(R[k], k)); out.appendChild(d); });
      // vendas / fatores
      sec('vendas', 'Vendas detalhadas'); out.appendChild(tabela(R.vendas, 'vendas'));
      sec('fatores', 'Probabilidade por fator', 'Só categorias com 5 ou mais conversas.'); out.appendChild(tabela(R.fatores_probabilidade, 'fatores_probabilidade'));
      sec('dados', 'Todas as tabelas para baixar'); const dd = E('details'); dd.appendChild(E('summary', '', 'Todas as conversas')); dd.appendChild(tabela(R.todas_conversas, 'todas_conversas')); out.appendChild(dd);
    } catch (e) { st.textContent = 'Erro: ' + e.message; console.error(e); }
  };
}

root.RoboVendas = { analisar, montar, paraCSV, parseArquivo };
if (typeof module !== 'undefined' && module.exports) module.exports = root.RoboVendas;
})(typeof window !== 'undefined' ? window : globalThis);
