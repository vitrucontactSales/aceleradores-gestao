/* Análise das conversas do OmniChat (.txt, um por consultor). Etapa 1: leitura, situação de cada conversa, resumo e vendas.
   Roda no navegador e no Node. Formato: hora 00:00, data 00/00/0000, percentual com 1 casa. */
const OmniAn = (() => {
  const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const p2 = n => String(n).padStart(2, '0');
  const dBR = d => p2(d.getUTCDate()) + '/' + p2(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear();
  const mkD = (a, m, d) => new Date(Date.UTC(a, m - 1, d));
  const add = (d, n) => new Date(d.getTime() + n * 864e5);
  const MES = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
  const DOW = { domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6, dom: 0, seg: 1, ter: 2, qua: 3, qui: 4, sex: 5, sab: 6 };
  const RE_VENDA = /matr[ií]cula realizada|aceitou a oferta/i;

  function dataSep(l, fim) { // devolve Date ou null se a linha não é separador de data
    const n = norm(l).replace(/[.,]/g, '');
    if (n === 'hoje') return fim;
    if (n === 'ontem') return add(fim, -1);
    let m = n.match(/^(?:[a-z]{3,}(?:-feira)?\s+)?(\d{1,2}) de ([a-z]{3})/);
    if (m && MES[m[2]]) { let a = fim.getUTCFullYear(); if (MES[m[2]] > fim.getUTCMonth() + 1) a--; return mkD(a, MES[m[2]], +m[1]); }
    m = n.match(/^([a-z]+)(?:-feira)?$/);
    if (m && DOW[m[1]] != null) { let d = add(fim, -2); for (let i = 0; i < 7 && d.getUTCDay() !== DOW[m[1]]; i++) d = add(d, -1); return d; }
    return null;
  }
  const hhmm = s => { const m = s.match(/^(\d{1,2}):(\d{2})\b/); return m ? p2(m[1]) + ':' + m[2] : null; };

  function ler(texto) {
    const L = texto.replace(/^﻿/, '').split(/\r?\n/);
    const consultor = ((L[0].match(/CONVERSAS OMNICHAT\s*-\s*(.+)/i) || [])[1] || '').trim(), nc = norm(consultor);
    const pm = texto.match(/Per[ií]odo:\s*(\d{2})\/(\d{2})\/(\d{4})\s*at[eé]\s*(\d{2})\/(\d{2})\/(\d{4})/i);
    const fim = pm ? mkD(+pm[6], +pm[5], +pm[4]) : new Date();
    const convs = []; let c = null, dia = null, b = null, origem = false;
    const fecha = () => { if (b && c) c.blocos.push(b); b = null; };
    for (const raw of L.slice(1)) {
      const l = raw.trimEnd();
      if (/^={20,}$/.test(l.trim())) { fecha(); continue; }
      let m = l.match(/^\s*CONVERSA:\s*(.*)$/);
      if (m) { fecha(); c = { cliente: m[1].trim(), contato: '', canal: '', blocos: [], eventos: [] }; convs.push(c); dia = null; origem = false; continue; }
      if (!c) continue;
      if ((m = l.match(/^\s*CONTATO:\s*(.*)$/))) { c.contato = m[1].trim(); c.canal = (m[1].split('·')[1] || '').trim(); continue; }
      const d = dataSep(l.trim(), fim); if (d && l.trim().length < 30) { fecha(); dia = d; continue; }
      if (/^\s*Origem:/i.test(l)) { origem = true; c.eventos.push(l.trim()); continue; }
      const h = hhmm(l.trim());
      if (h) { fecha(); b = { hora: h, data: dia, linhas: [l.trim().slice(h.length).trim()].filter(Boolean), disparo: origem }; origem = false; continue; }
      if (b) b.linhas.push(l.trim()); else if (l.trim()) c.eventos.push(l.trim());
    }
    fecha();
    convs.forEach(c => {
      c.blocos.forEach(b => {
        const t = b.linhas.join(' ⏎ '), n = norm(t), pri = norm(b.linhas[0] || '');
        if (/conversa assumida|assumiu|atendimento finalizado|finalizou|etiqueta|transferid|resumo|\bbot\b|chatbot|motivo/.test(pri) || /^(edu|bot)\b/.test(pri)) b.tipo = 'sistema';
        else if (nc && (pri.includes(nc) || pri.startsWith(nc.split(' ')[0] + ' ') && pri.length < 60 && nc.split(' ').length > 1 && pri.includes(nc.split(' ')[1]))) b.tipo = 'consultor';
        else if (nc && norm(b.linhas[1] || '') === 'cliente') b.tipo = 'consultor';
        else if (norm(c.cliente) && pri.includes(norm(c.cliente).split(' ')[0]) && pri.length < 60) b.tipo = 'cliente';
        else if (/^[a-zà-ú]+( [a-zà-ú]+){1,4}$/i.test(b.linhas[0] || '') && b.linhas.length > 1 && !/cliente/i.test(b.linhas[0])) b.tipo = 'outro';
        else b.tipo = 'cliente';
        b.texto = t; if (b.tipo !== 'consultor') b.disparo = false;
      });
      const evt = c.eventos.concat(c.blocos.filter(b => b.tipo === 'sistema').map(b => b.texto)).join(' | ');
      const fin = c.blocos.filter(b => /finaliz|motivo/i.test(b.linhas[0] || '')).map(b => b.texto).concat(c.eventos.filter(e => /finaliz|motivo/i.test(e))).join(' | ');
      c.motivo = fin; c.venda = RE_VENDA.test(fin) || RE_VENDA.test(evt);
      c.assumida = /assum/i.test(evt) || c.blocos.some(b => b.tipo === 'consultor');
      c.nCons = c.blocos.filter(b => b.tipo === 'consultor' && !b.disparo).length;
      c.nDisp = c.blocos.filter(b => b.disparo).length;
      c.nCli = c.blocos.filter(b => b.tipo === 'cliente').length;
      c.efetivo = c.nCons > 0;
      const mass = /em massa|inatividade/i.test(evt), bot = /\bbot\b|chatbot/i.test(fin + ' ' + evt);
      c.situacao = c.venda ? '1 Venda (matrícula realizada)' : c.efetivo ? '2 Atendida pelo consultor, sem venda'
        : c.assumida && mass ? '3 Assumida e encerrada em massa, sem conversa' : c.assumida && bot ? '4 Assumida e encerrada pelo bot, sem conversa'
        : c.assumida ? '5 Assumida, sem mensagem do consultor (outros)' : c.nDisp ? '6 Só disparo do consultor, candidato não respondeu'
        : bot || c.blocos.length ? '7 Ficou só no bot, nunca chegou ao consultor' : '8 Outros / sem atividade';
      const u = c.blocos[c.blocos.length - 1], p = c.blocos.find(b => b.tipo === 'consultor' && !b.disparo);
      c.ultima = u ? (u.data ? dBR(u.data) : '') + ' ' + u.hora : ''; c.primeiro = p ? (p.data ? dBR(p.data) : '') + ' ' + p.hora : '';
    });
    return { consultor, ini: pm ? pm[1] + '/' + pm[2] + '/' + pm[3] : '', fim: pm ? pm[4] + '/' + pm[5] + '/' + pm[6] : '', convs };
  }

  function wilson(k, n) { if (!n) return [0, 0]; const z = 1.96, p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), a = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - a) / d, (c + a) / d]; }
  const pct = v => (v * 100).toFixed(1).replace('.', ',') + '%';

  function resumo(arqs) { // arqs: saída de ler() de cada consultor
    const linhas = arqs.map(a => {
      const v = a.convs.filter(c => c.venda).length, ef = a.convs.filter(c => c.efetivo).length, [lo, hi] = wilson(v, ef);
      return { consultor: a.consultor, periodo: a.ini + ' a ' + a.fim, conversas: a.convs.length, assumidas: a.convs.filter(c => c.assumida).length, atendimentos: ef, vendas: v,
        conversao: ef ? pct(v / ef) : '0,0%', ic95: pct(lo) + ' a ' + pct(hi), msgsConsultor: a.convs.reduce((s, c) => s + c.nCons, 0), msgsCliente: a.convs.reduce((s, c) => s + c.nCli, 0) };
    });
    const T = linhas.reduce((t, r) => { ['conversas', 'assumidas', 'atendimentos', 'vendas', 'msgsConsultor', 'msgsCliente'].forEach(k => t[k] += r[k]); return t; }, { consultor: 'TOTAL', periodo: '', conversas: 0, assumidas: 0, atendimentos: 0, vendas: 0, msgsConsultor: 0, msgsCliente: 0 });
    const [lo, hi] = wilson(T.vendas, T.atendimentos); T.conversao = T.atendimentos ? pct(T.vendas / T.atendimentos) : '0,0%'; T.ic95 = pct(lo) + ' a ' + pct(hi);
    return linhas.concat(T);
  }
  const situacoes = arqs => { const S = {}; arqs.forEach(a => a.convs.forEach(c => { (S[c.situacao] = S[c.situacao] || {})[a.consultor] = ((S[c.situacao] || {})[a.consultor] || 0) + 1; })); return S; };
  const semConsultor = arqs => arqs.flatMap(a => a.convs.filter(c => !c.efetivo).map(c => ({ consultor: a.consultor, cliente: c.cliente, data: (c.ultima.split(' ')[0] || ''), hora: (c.ultima.split(' ')[1] || ''), situacao: c.situacao, motivo: c.motivo.slice(0, 120), candidatoRespondeu: c.nCli ? 'Sim' : 'Não' })));
  const vendas = arqs => arqs.flatMap(a => a.convs.filter(c => c.venda).map(c => ({ consultor: a.consultor, cliente: c.cliente, canal: c.canal, primeiroAtendimento: c.primeiro, fechamento: c.ultima, msgsConsultor: c.nCons, msgsCliente: c.nCli })));
  const csv = rows => { if (!rows.length) return ''; const k = Object.keys(rows[0]), q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"'; return '﻿' + [k.join(';')].concat(rows.map(r => k.map(x => q(r[x])).join(';'))).join('\r\n'); };
  return { ler, resumo, situacoes, semConsultor, vendas, csv, wilson };
})();
if (typeof module !== 'undefined') module.exports = OmniAn;
