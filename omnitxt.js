/* Conversas do OmniChat exportadas em .txt (uma por consultor): "CONVERSAS OMNICHAT - <consultor>".
   Ficam só neste computador (IndexedDB, chave 'omnitxt'): têm telefone e CPF. Reenviar o mesmo consultor substitui o arquivo. */
const OmniTxt = {
  async eh(f) { return /\.txt$/i.test(f.name) && /CONVERSAS OMNICHAT\s*-/i.test(await f.slice(0, 400).text()); },
  info(t) {
    const cons = ((t.match(/CONVERSAS OMNICHAT\s*-\s*(.+)/i) || [])[1] || '').trim();
    const p = t.match(/Per[ií]odo:\s*(\d{2}\/\d{2}\/\d{4})\s*at[ée]\s*(\d{2}\/\d{2}\/\d{4})/i);
    return { consultor: cons, ini: p ? p[1] : '', fim: p ? p[2] : '', conversas: (t.match(/^\s*CONVERSA:/gm) || []).length };
  },
  async salvar(f) {
    const t = new TextDecoder('utf-8').decode(await f.arrayBuffer()).replace(/^﻿/, ''), i = this.info(t);
    if (!i.consultor) throw new Error('cabeçalho "CONVERSAS OMNICHAT - consultor" não encontrado.');
    if (!i.conversas) throw new Error('nenhuma linha "CONVERSA:" no arquivo.');
    const cur = (await IDB.get('omnitxt').catch(() => null)) || { itens: {} };
    cur.itens[i.consultor] = { ...i, texto: t, em: new Date().toISOString() };
    await IDB.set('omnitxt', cur);
    return i;
  },
  async resumo() {
    const it = Object.values(((await IDB.get('omnitxt')) || {}).itens || {});
    if (!it.length) return '';
    const n = it.reduce((s, x) => s + x.conversas, 0), ini = it.map(x => x.ini).filter(Boolean).sort((a, b) => a.split('/').reverse().join().localeCompare(b.split('/').reverse().join()))[0];
    return `✓ ${it.length} consultor(es) · ${n.toLocaleString('pt-BR')} conversas · ${it.map(x => x.consultor.split(' ')[0] + ' ' + x.conversas).join(', ')}${ini ? ' · desde ' + ini : ''} · só neste computador`;
  }
};
