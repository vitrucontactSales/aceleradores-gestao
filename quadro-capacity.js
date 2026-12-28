// Capacity: custo por venda (direto e com gestão), lendo "Pessoas e custo" e "Necessário". Nada é digitado aqui.
function qpCapacity(){
  const T=e=>e.textContent.replace(/\s+/g,' ').trim(),R=v=>v==null||!isFinite(v)||!v?'—':v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  const col=(aba,re)=>[...document.querySelectorAll(aba+' .row>div')].find(c=>re.test(c.querySelector(':scope>.band')?.textContent||''));
  for(const re of [/unicesumar/i,/uniasselvi/i]){
    const g=col('#p-geral',re),s=col('#p-sim',re);if(!g||!s)continue;
    const linha=n=>[...g.querySelectorAll('tr')].find(r=>r.cells.length>10&&T(r.cells[0]).startsWith(n));
    const num=(n,i)=>linha(n)?Number(T(linha(n).cells[i]).replace(/[^\d,]/g,'').replace(',','.')):0;
    const u=re.test('uniasselvi'),ET=u?[['Interno',1],['Terceiro',2]]:[['EAD',0],['Presencial',1],['Terceiro',2]];
    const dias=+(T(s).match(/(\d+) dias \(seg–sex\)/)?.[1]||0),meses=dias/21;
    const inp=(i,k)=>qpNum(s.querySelector(`.sim-in[data-i="${i}"][data-k="${k}"]`)?.value);
    const gestao=num('Total da bandeira',6)-num('Total de consultores',6),casa=u?num('Interno',1):num('EAD',1)+num('Presencial',1);
    const rows=ET.map(([n,i])=>{
      const meta=inp(i,'meta'),tk=inp(i,'tk'),mes=num(n,6),rat=casa&&mes?gestao*num(n,1)/casa:0;
      const dir=meta?mes*meses/meta:0,full=meta?(mes+rat)*meses/meta:0;
      return `<tr><td>${n}</td><td class="text-end">${R(mes)}</td><td class="text-end">${R(dir)}</td><td class="text-end fw-bold">${R(full)}</td><td class="text-end">${R(tk)}</td><td class="text-end">${full&&tk?(tk/full).toLocaleString('pt-BR',{maximumFractionDigits:1})+'x':'—'}</td></tr>`}).join('');
    const html=`<div class="card mb-3"><div class="card-body"><h6 class="fw-bold">Capacity · custo de uma venda (processo, ${dias} dias úteis)</h6><div class="table-responsive"><table class="table table-sm tbl-pro mb-1"><thead><tr><th>Etapa</th>${['Custo da equipe/mês','Custo direto por venda','Com gestão por venda','Ticket por venda','Ticket ÷ custo'].map(t=>`<th class="text-end">${t}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div><div class="small text-muted">Custo real com encargos, da aba Custo da equipe; meta, ticket e dias, da aba Necessário. Gestão (${R(gestao)}/mês) rateada por pessoa entre ${u?'a equipe interna':'EAD e Presencial'}. Terceiro sem valor de contrato aparece como —.</div></div></div>`;
    let box=g.querySelector(':scope>.qp-cap');
    if(!box){box=document.createElement('div');box.className='qp-cap';g.querySelector(':scope>.band').after(box)}
    if(box.dataset.h!==html){box.dataset.h=html;box.innerHTML=html}
  }
}
// redesenha quando qualquer campo ou tabela do quadro muda
function qpCapacityLigar(){
  const q=document.getElementById('quadro');
  let t;const d=()=>{clearTimeout(t);t=setTimeout(qpCapacity,200)};
  new MutationObserver(d).observe(q,{childList:true,subtree:true,characterData:true});q.addEventListener('input',d);d();
}
const qpCapEspera=setInterval(()=>{if(document.querySelector('#quadro #p-sim .qp-cfg')){clearInterval(qpCapEspera);qpCapacityLigar()}},500);
