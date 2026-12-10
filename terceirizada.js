/* Equipe terceirizada (HAG Machado) na aba Equipes de admin.html. Somente leitura; so textContent. */
(function(){
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
  async function carrega(){
    var sec=document.querySelector('[data-sec="eqp"]');if(!sec||document.getElementById('cTerc'))return;
    await Auth.ready;var u=Auth.current();if(!u||u.perfil==='consultor')return;
    var cb=el('div','card');cb.id='cTerc';cb.appendChild(el('h1',null,'Equipe terceirizada \u2014 HAG Machado'));
    var res=el('p','mut','Carregando...'),box=el('div','rola');cb.appendChild(res);cb.appendChild(box);sec.appendChild(cb);
    var sb=Auth.client;
    var t=await sb.from('portal_terceirizada').select('nome,equipe,ativo').order('nome');
    if(t.error){res.textContent='Nao foi possivel carregar a equipe.';return}
    var cont={},de=0,PG=1000;
    for(;;){var r=await sb.from('portal_base_externa').select('consultor').eq('origem','HAG').range(de,de+PG-1);
      if(r.error)break;(r.data||[]).forEach(function(x){var k=(x.consultor||'').toLowerCase();cont[k]=(cont[k]||0)+1});
      if((r.data||[]).length<PG)break;de+=PG}
    var tb=el('table'),th=el('tr');['Consultor','Equipe','Cadastros HAG'].forEach(function(h){th.appendChild(el('th',null,h))});tb.appendChild(th);
    var tot=0;(t.data||[]).forEach(function(x){var n=cont[x.nome.toLowerCase()]||0;tot+=n;var tr=el('tr');[x.nome,'Equipe terceirizada \u00b7 '+x.equipe,String(n)].forEach(function(c){tr.appendChild(el('td',null,c))});tb.appendChild(tr)});
    box.appendChild(tb);res.textContent=(t.data||[]).length+' consultores terceirizados \u00b7 '+tot+' cadastros HAG';
  }
  document.addEventListener('DOMContentLoaded',carrega);if(document.readyState!=='loading')carrega();
})();
