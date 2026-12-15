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
    await IDB.set('omnitxt', cur); await this.subir([i.consultor]).catch(function(){});
    return i;
  },
  async subir(nomes) { await Auth.ready; const cur = (await IDB.get('omnitxt')) || { itens: {} }, me = Auth.current(); if (!me || me.perfil === 'consultor') return; const rows = Object.values(cur.itens).filter(x => !nomes || nomes.includes(x.consultor)).map(x => ({ consultor: x.consultor, ini: x.ini, fim: x.fim, conversas: x.conversas, texto: x.texto, em: x.em, atualizado_por: me.nome })); for (const r of rows) { const e = (await Auth.client.from('portal_omnichat_txt').upsert(r)).error; if (e) throw e; } }, async sync() { await Auth.ready; if (!Auth.current()) return; const cur = (await IDB.get('omnitxt')) || { itens: {} }, rem = await Auth.client.from('portal_omnichat_txt').select('consultor,ini,fim,conversas,texto,em'); if (rem.error) throw rem.error; let mud = false; const no = new Set(); rem.data.forEach(r => { no.add(r.consultor); const l = cur.itens[r.consultor]; if (!l || new Date(l.em) < new Date(r.em)) { cur.itens[r.consultor] = { consultor: r.consultor, ini: r.ini, fim: r.fim, conversas: r.conversas, texto: r.texto, em: r.em }; mud = true; } }); if (mud) await IDB.set('omnitxt', cur); const falta = Object.values(cur.itens).filter(x => !no.has(x.consultor)).map(x => x.consultor); if (falta.length) await this.subir(falta).catch(function(){}); }, async resumo() { await this.sync().catch(function(){});
    const it = Object.values(((await IDB.get('omnitxt')) || {}).itens || {});
    if (!it.length) return '';
    const n = it.reduce((s, x) => s + x.conversas, 0), ini = it.map(x => x.ini).filter(Boolean).sort((a, b) => a.split('/').reverse().join().localeCompare(b.split('/').reverse().join()))[0];
    return `✓ ${it.length} consultor(es) · ${n.toLocaleString('pt-BR')} conversas · ${it.map(x => x.consultor.split(' ')[0] + ' ' + x.conversas).join(', ')}${ini ? ' · desde ' + ini : ''} · só neste computador`;
  }
};
