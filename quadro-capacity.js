// Campos extras por cargo (comissão, premiação etc.) e valores digitados em "Custo da equipe".
// Tudo fica em quadro_processos nome='__campos' (RLS: só admin e gerente). Nenhum valor neste repositório além dos exemplos.
const QP_B=['Unicesumar','Uniasselvi'],QP_TIPO={venda:'Por venda',mes:'Por mês, por pessoa',meta:'Uma vez por meta batida, por pessoa',pct:'% do salário'};
const qpDados={};
const qpPadrao=b=>{const c={};if(b==='Unicesumar')for(const i of[3,4])c[i]=[{nome:'Comissão',tipo:'venda',valor:4.8},...[[30,1000],[60,1500],[100,2000]].map(([marco,valor])=>({nome:'Premiação '+marco+'%',tipo:'meta',valor,marco}))];return{campos:c,custo:{}}};
// valor do campo no processo: base = vendas do cargo no cenário; s = 30, 60 ou 100
function qpConta(f,base,pessoas,sal,meses,s){
  return f.tipo==='venda'?f.valor*base:f.tipo==='mes'?f.valor*pessoas*meses:f.tipo==='pct'?sal*f.valor/100*pessoas*meses:f.marco<=s?f.valor*pessoas:0}
const qpEsc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const qpCampoDe=(b,i)=>qpDados[b]?.campos[i]||[];
const qpComissao=(b,i)=>qpCampoDe(b,i).filter(f=>f.tipo==='venda').reduce((t,f)=>t+f.valor,0);
const qpBandeira=e=>QP_B[e.dataset.b]||(/uniasselvi/i.test(e.closest('div.mb-4')?.querySelector(':scope>.band')?.textContent||'')?'Uniasselvi':'Unicesumar');
async function qpSalvar(b){
  const m=document.getElementById('qp-msg');
  if(window.QP_PREVIA){m.textContent='Prévia: nada é gravado.';return}
  const{error}=await Auth.client.from('quadro_processos').upsert({bandeira:b,nome:'__campos',dados:qpDados[b],atualizado_em:new Date().toISOString()});
  m.textContent=error?'Não foi possível salvar: '+error.message:'Salvo.';
}
async function qpCarregar(){
  const r=await Auth.client.from('quadro_processos').select('bandeira,dados').eq('nome','__campos');
  // sem leitura não grava: evita sobrescrever o que já está salvo
  if(r.error)throw r.error;
  for(const b of QP_B)qpDados[b]=r.data.find(x=>x.bandeira===b)?.dados||qpPadrao(b);
  const p=document.getElementById('p-custo');
  for(const e of p.querySelectorAll('input,select')){
    if(e.closest('.qp-pn')||e.dataset.s||!Object.keys(e.dataset).length)continue;
    const v=qpDados[qpBandeira(e)].custo[JSON.stringify(e.dataset)];if(v===undefined)continue;
    if(e.type==='checkbox')e.checked=v;else e.value=v;
    e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));
  }
  let t;const guardar=ev=>{
    const e=ev.target;if(e.dataset.s||!ev.isTrusted||!e.matches('input,select')||e.closest('.qp-pn')||!Object.keys(e.dataset).length)return;
    const b=qpBandeira(e);qpDados[b].custo[JSON.stringify(e.dataset)]=e.type==='checkbox'?e.checked:e.value;
    clearTimeout(t);t=setTimeout(()=>qpSalvar(b),800)};
  p.addEventListener('input',guardar);p.addEventListener('change',guardar);
}
function qpJanela(){
  document.body.insertAdjacentHTML('beforeend',`<dialog id="qp-dlg" style="border:0;border-radius:.75rem;box-shadow:0 8px 30px rgba(0,0,0,.3);width:22rem;max-width:95vw"><form method="dialog" style="display:grid;gap:.6rem">
<b>Novo campo</b><label>Nome do campo<input name="nome" required maxlength="40" style="width:100%"></label>
<label>Como calcula<select name="tipo" style="width:100%">${Object.entries(QP_TIPO).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select></label>
<label>Valor<input name="valor" type="number" min="0" step="0.01" required style="width:100%"></label>
<label>Meta (só para "uma vez por meta")<select name="marco" style="width:100%"><option value="30">30%</option><option value="60">60%</option><option value="100">100%</option></select></label>
<div style="display:flex;gap:.5rem;justify-content:flex-end"><button value="n" formnovalidate>Cancelar</button><button value="s">Criar</button></div></form></dialog>
<div id="qp-msg" role="status" style="position:fixed;right:1rem;bottom:1rem;background:#222;color:#fff;border-radius:.5rem;padding:.2rem .6rem;z-index:9"></div>
<style>#qp-msg:empty{display:none}#p-custo .qp-chip{display:block;font-size:.8rem;font-weight:400}#p-custo .qp-chip button,#p-custo .qp-mais{border:1px solid currentColor;background:transparent;border-radius:.4rem;cursor:pointer}#p-custo .qp-mais{font-size:.85rem;margin-top:.4rem}#p-custo .qp-campos summary{font-size:.85rem;font-weight:400;cursor:pointer}</style>`);
}
// botão "+ campo" e lista de campos dentro da coluna do nome de cada cargo
function qpCamposDesenhar(){
  qpSeniorLinha();
  for(const s of document.querySelectorAll('#p-custo tr input[data-k="sal"],#p-custo tr input[data-s="sal"]')){
    const b=s.closest('tr').dataset.qpb||QP_B[s.dataset.b],i=s.dataset.s?'s':+s.dataset.i;if(i>4||(b==='Uniasselvi'&&i>3))continue;
    const td=s.closest('tr').cells[0];let box=td.querySelector(':scope>.qp-campos');
    if(!box){box=document.createElement('div');box.className='qp-campos';td.append(box)}
    const l=qpCampoDe(b,i),chips=l.map((f,n)=>`<span class="qp-chip">${qpEsc(f.nome)}: ${f.tipo==='pct'?f.valor+'%':f.valor.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}${f.tipo==='venda'?'/venda':f.tipo==='mes'?'/mês':''} <button type="button" data-x="${n}" aria-label="Excluir campo">×</button></span>`).join('');
    const html=(l.length?`<details><summary>${l.length} campo${l.length>1?'s':''}</summary>${chips}</details>`:'')+'<button type="button" class="qp-mais">+ campo</button>';
    if(box.dataset.h===html)continue;const aberto=box.querySelector('details')?.open;box.dataset.h=html;box.innerHTML=html;
    if(aberto&&l.length)box.querySelector('details').open=true;
    box.onclick=e=>{
      const l=qpDados[b].campos[i]||=[];
      if(e.target.dataset.x!==undefined){if(!confirm('Excluir este campo?'))return;l.splice(+e.target.dataset.x,1);mudou()}
      else if(e.target.matches('.qp-mais')){const d=document.getElementById('qp-dlg'),f=d.firstElementChild;f.reset();d.returnValue='';
        d.onclose=()=>{const v=Number(f.valor.value),nome=f.nome.value.trim();if(d.returnValue!=='s'||!nome||!Number.isFinite(v)||v<0)return;
          l.push({nome,tipo:f.tipo.value,valor:v,...(f.tipo.value==='meta'&&{marco:+f.marco.value})});mudou()};d.showModal()}
    };
    const mudou=()=>{qpCamposDesenhar();qpCapacity();qpSalvar(b)};
  }
}
// bloco de premissas no topo de "Premissas"
function qpPremissas(){
  const n=document.getElementById('notas');if(!n||n.querySelector(':scope>.qp-prem'))return;
  n.insertAdjacentHTML('afterbegin',`<div class="qp-prem card mb-3"><div class="card-body"><h6 class="fw-bold">Premissas atualizadas em 28/12/2026 (valem sobre o texto abaixo)</h6><ul class="mb-0">
<li>Dias úteis: os do processo cadastrado na aba Necessário.</li>
<li>Comissão, premiação e outros variáveis: campos de cada cargo na aba Custo da equipe. Assistentes começam com R$ 4,80 por venda e premiações de 1.000 (30%), 1.500 (60%) e 2.000 (100%), que se somam.</li>
<li>Comissão do assistente sobre as vendas dele; de supervisor, analista e gerente sobre as vendas da equipe da casa.</li>
<li>Cenários consideram que todos os ocupantes do cargo recebem a premiação da meta atingida.</li>
<li>Analista Sênior atende as duas bandeiras: custo dividido 50% para cada.</li>
<li>Variáveis sem encargos. Terceiro fora dos cenários, sem valor de contrato.</li></ul></div></div>`);
}
// Analista de Vendas Sênior (só Unicesumar) separado dos analistas; Coordenador e Sênior com linha própria nas tabelas de equipe.
const qpNumBr=t=>Number(String(t).replace(/[^\d,-]/g,'').replace(',','.'))||0;
const qpReal=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const qpEntrada=(b,i,k)=>document.querySelector(`#p-custo input[data-b="${QP_B.indexOf(b)}"][data-i="${i}"][data-k="${k}"]`);
// uma pessoa só para as duas bandeiras: valores únicos, custo dividido 50% para cada
const QP_PARTE=0.5,qpSenior=()=>qpDados.Unicesumar?.senior,qpQtd=v=>v.toLocaleString('pt-BR',{maximumFractionDigits:1});
const qpSalario=(b,i)=>i==='s'?qpSenior()?.sal||0:qpNum(qpEntrada(b,i,'sal')?.value);
// custo mensal de uma pessoa: mesma fórmula do quadro, com as premissas da própria tela
function qpPessoaMes(r,P){
  const k=v=>v/100,e=k(P.inss+P.rat+P.terc+P.fgts),ref=1+k(P.p13)+k(P.pf),M=ref*(1+e);
  const he=P.div>0?r.sal/P.div*(1+k(P.he))*r.he*P.dias*(1+k(P.dsr)):0;
  return r.sal*M+he*M+r.bon*(P.bonEnc?M:1)+r.pre*(P.premEnc?1+e:1)+r.med+r.ali+r.vt;
}
function qpPremissasCusto(){
  const P={};
  for(const k of['p13','pf','inss','rat','terc','fgts','dias','div','he','dsr'])P[k]=qpNum(document.querySelector(`#p-custo input[data-p="${k}"]`)?.value);
  for(const k of['bonEnc','premEnc'])P[k]=!!document.querySelector(`#p-custo input[data-c="${k}"]`)?.checked;
  return P;
}
// linha do Sênior em "Custo da equipe"; na primeira vez tira 1 do analista para não contar duas vezes
function qpSeniorLinha(){
  const d=qpDados.Unicesumar;
  for(const b of QP_B){
    const an=qpEntrada(b,2,'sal')?.closest('tr');if(!an||an.parentElement.querySelector('.qp-senior'))continue;
    if(!d.senior){
      d.senior={real:1,plan:1,sal:0,bon:0,pre:0,he:0,med:0,ali:0,vt:0};
      const real=qpEntrada('Unicesumar',2,'real'),plan=qpEntrada('Unicesumar',2,'plan'),igual=real.value===plan.value;
      for(const e of igual?[real,plan]:[plan]){e.value=Math.max(0,qpNum(e.value)-1);d.custo[JSON.stringify(e.dataset)]=e.value;e.dispatchEvent(new Event('input',{bubbles:true}))}
      qpSalvar('Unicesumar');
    }
    const tr=an.cloneNode(true);tr.className='qp-senior';tr.removeAttribute('data-qpn');tr.dataset.qpb=b;
    tr.cells[0].innerHTML='Analista de Vendas Sênior<div style="font-size:.8rem;font-weight:400">2 bandeiras · 50% aqui</div>';
    for(const e of tr.querySelectorAll('input')){
      const k=e.dataset.k;for(const x of['data-k','data-b','data-i','id'])e.removeAttribute(x);e.dataset.s=k;
    }
    an.after(tr);qpSeniorValores(tr);
    let t;tr.addEventListener('input',ev=>{const v=qpNum(ev.target.value);if(!Number.isFinite(v)||v<0)return;
      d.senior[ev.target.dataset.s]=v;document.querySelectorAll('.qp-senior').forEach(o=>o!==tr&&qpSeniorValores(o));
      qpEquipeLinhas();qpCapacity();clearTimeout(t);t=setTimeout(()=>qpSalvar('Unicesumar'),800)});
  }
}
function qpSeniorValores(tr){
  for(const e of tr.querySelectorAll('input[data-s]')){const k=e.dataset.s,v=qpSenior()[k]||0;
    e.value=k==='real'||k==='plan'||k==='he'?v:v.toLocaleString('pt-BR',{minimumFractionDigits:2})}
}
// "Pessoas e custo": linhas de Coordenador e Sênior, salário base em cada cargo e total recalculado
function qpEquipeLinhas(){
  const T=e=>e.textContent.replace(/\s+/g,' ').trim(),int=v=>Math.round(v).toLocaleString('pt-BR');
  const ano=v=>v>=1e6?(v/1e6).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+' mi':int(v);
  const pct=(a,b)=>b?(a/b*100).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%':'—';
  const poe=(c,v)=>{if(c.textContent!==v)c.textContent=v};
  for(const tb of document.querySelectorAll('#p-geral table')){
    if(tb.closest('.qp-cap'))continue;
    const linhas=[...tb.rows].filter(x=>x.cells.length>10),acha=n=>linhas.find(x=>!x.dataset.qpx&&T(x.cells[0]).startsWith(n));
    const tot=acha('Total da bandeira'),cons=acha('Total de consultores'),sup=acha('Supervisor de Vendas'),an=acha('Analista de Vendas');
    if(!tot||!cons||!sup||!an)continue;
    const b=/uniasselvi/i.test(tb.closest('.row>div')?.querySelector(':scope>.band')?.textContent||'')?'Uniasselvi':'Unicesumar';
    // o total original do quadro fica guardado; se o quadro redesenhar, o novo valor passa a ser o original
    const atual=[...tot.cells].map(c=>c.textContent);
    if(atual.join('|')!==tot.dataset.novo)tot.dataset.orig=JSON.stringify(atual);
    const orig=JSON.parse(tot.dataset.orig),v=(x,i)=>qpNumBr(x.cells[i].textContent);
    const coord=i=>{const d=qpNumBr(orig[i])-v(cons,i)-v(sup,i)-v(an,i);return d>2?d:0};
    const base=qpSenior(),sen=base&&{real:base.real*QP_PARTE,plan:base.plan*QP_PARTE},um=base?qpPessoaMes(base,qpPremissasCusto()):0,sm=sen?sen.real*um:0,sp=sen?sen.plan*um:0;
    const linha=(chave,nome,antes,real,plan,m,mp)=>{
      let tr=linhas.find(x=>x.dataset.qpx===chave)||tb.querySelector(`tr[data-qpx="${chave}"]`);
      if(!tr){tr=document.createElement('tr');tr.dataset.qpx=chave;for(let i=0;i<tot.cells.length;i++){const c=tr.insertCell();if(i)c.className='text-end'}antes(tr)}
      [nome,qpQtd(real),qpQtd(plan),qpQtd(real-plan),pct(real,plan),ano(m*12),int(m),int(m/21.6667),ano(mp*12),int(mp),int(mp/21.6667)].forEach((x,i)=>{if(i||!tr.cells[0].textContent.startsWith(nome))poe(tr.cells[i],x)});
      return tr};
    const linhaCo=linha('coord','Coordenador de Vendas',tr=>sup.before(tr),qpNum(qpEntrada(b,0,'real')?.value),qpNum(qpEntrada(b,0,'plan')?.value),coord(6),coord(9));
    const linhaSe=sen&&linha('senior','Analista de Vendas Sênior',tr=>an.after(tr),sen.real,sen.plan,sm,sp);
    const real=qpNumBr(orig[1])+(sen?.real||0),plan=qpNumBr(orig[2])+(sen?.plan||0),m=qpNumBr(orig[6])+sm,mp=qpNumBr(orig[9])+sp;
    if(sen)[qpQtd(real),qpQtd(plan),qpQtd(real-plan),pct(real,plan),ano(m*12),int(m),int(m/21.6667),ano(mp*12),int(mp),int(mp/21.6667)].forEach((x,i)=>poe(tot.cells[i+1],x));
    tot.dataset.novo=[...tot.cells].map(c=>c.textContent).join('|');
    for(const x of [...tb.rows].filter(x=>x.cells.length>10&&x!==tot))poe(x.cells[x.cells.length-1],pct(v(x,6),m));
    const salarios=[[linhaCo,0],[sup,1],[an,2],[linhaSe,'s'],[acha(b==='Uniasselvi'?'Interno':'EAD'),3],[b==='Unicesumar'&&acha('Presencial'),4]];
    for(const[tr,i]of salarios){
      if(!tr)continue;let e=tr.cells[0].querySelector('.qp-sal');
      if(!e){e=document.createElement('div');e.className='qp-sal small text-muted';tr.cells[0].append(e)}
      poe(e,'Salário base '+qpReal(qpSalario(b,i)));
    }
  }
}
// cenários 30/60/100%: fixo + comissão + premiação + outros, por bandeira e por cargo
function qpCenarios(b,num,inp,meses){
  const R=v=>isFinite(v)?v.toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:v<1000?2:0}):'—';
  const u=b==='Uniasselvi',meta=u?{3:inp(1,'meta')}:{3:inp(0,'meta'),4:inp(1,'meta')},casa=Object.values(meta).reduce((a,v)=>a+v,0);
  const campo=(i,k)=>qpNum(document.querySelector(`#p-custo input[data-b="${QP_B.indexOf(b)}"][data-i="${i}"][data-k="${k}"]`)?.value);
  const fixo={0:num('Coordenador',6),s:num('Analista de Vendas Sênior',6),1:num('Supervisor',6),2:num('Analista',6),3:num(u?'Interno':'EAD',6),...(!u&&{4:num('Presencial',6)})};
  const nomes=[[0,'Coordenador de Vendas'],[1,'Supervisor'],[2,'Analista'],...(qpSenior()?[['s','Analista Sênior (50%)']]:[]),[3,u?'Assistente Interno':'Assistente EAD'],...(u?[]:[[4,'Assistente Presencial']])];
  const pessoas=i=>i==='s'?qpSenior().real*QP_PARTE:campo(i,'real');
  const de=s=>nomes.map(([i,nome])=>{
    const v={venda:0,meta:0,mes:0,pct:0},base=(i>2?meta[i]:casa)*s/100;
    for(const f of qpCampoDe(b,i))v[f.tipo]+=qpConta(f,base,pessoas(i),qpSalario(b,i),meses,s);
    return{nome,n:pessoas(i),sal:qpSalario(b,i),mes:fixo[i],fixo:fixo[i]*meses,com:v.venda,prem:v.meta,out:v.mes+v.pct,base}});
  const soma=(l,k)=>l.reduce((a,x)=>a+x[k],0),tot=x=>x.fixo+x.com+x.prem+x.out;
  const tabela=(cab,linhas)=>`<div class="table-responsive"><table class="table table-sm tbl-pro mb-2"><thead><tr>${cab.map((c,i)=>`<th class="${i?'text-end':''}">${c}</th>`).join('')}</tr></thead><tbody>${linhas.map(l=>`<tr>${l.map((c,i)=>`<td class="${i?'text-end':''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const cen=[30,60,100].map(s=>{const l=de(s),v=casa*s/100,x={fixo:soma(l,'fixo'),com:soma(l,'com'),prem:soma(l,'prem'),out:soma(l,'out')};
    return[s+'%',Math.round(v).toLocaleString('pt-BR'),R(x.fixo),R(x.com),R(x.prem),R(x.out),R(tot(x)),R(tot(x)/v)]});
  return`<div class="card mb-3"><div class="card-body"><h6 class="fw-bold">Cenários de meta · equipe da casa</h6>${tabela(['Meta','Vendas','Fixo','Comissão','Premiação','Outros','Custo total','Custo por venda'],cen)}<h6 class="fw-bold">Por cargo, batendo 100%</h6>${tabela(['Cargo','Pessoas','Salário base','Custo/mês','Fixo no processo','Variável','Total','Por venda'],de(100).map(x=>[x.nome,x.n,R(x.sal),R(x.mes),R(x.fixo),R(tot(x)-x.fixo),R(tot(x)),R(tot(x)/x.base)]))}<div class="small text-muted">Fixo: custo real com encargos no processo. Por venda: assistente sobre as vendas dele; apoio sobre as vendas da casa.</div></div></div>`;
}
// Capacity: custo por venda (direto e com gestão), lendo "Pessoas e custo" e "Necessário". Nada é digitado aqui.
function qpCapacity(){
  const T=e=>e.textContent.replace(/\s+/g,' ').trim(),R=v=>v==null||!isFinite(v)||!v?'—':v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  const col=(aba,re)=>[...document.querySelectorAll(aba+' .row>div')].find(c=>re.test(c.querySelector(':scope>.band')?.textContent||''));
  for(const re of [/unicesumar/i,/uniasselvi/i]){
    const g=col('#p-geral',re),s=col('#p-sim',re);if(!g||!s)continue;
    const linha=n=>[...g.querySelectorAll('tr')].find(r=>r.cells.length>10&&T(r.cells[0]).startsWith(n));
    const num=(n,i)=>linha(n)?Number(T(linha(n).cells[i]).replace(/[^\d,]/g,'').replace(',','.')):0;
    const u=re.test('uniasselvi'),ET=u?[['Interno',1],['Terceiro',2]]:[['EAD',0],['Presencial',1],['Terceiro',2]];
    const b=u?'Uniasselvi':'Unicesumar',apoio=qpComissao(b,0)+qpComissao(b,1)+qpComissao(b,2)+qpComissao(b,'s');
    const dias=+(T(s).match(/(\d+) dias \(seg–sex\)/)?.[1]||0),meses=dias/21;
    const inp=(i,k)=>qpNum(s.querySelector(`.sim-in[data-i="${i}"][data-k="${k}"]`)?.value);
    const gestao=num('Total da bandeira',6)-num('Total de consultores',6),casa=u?num('Interno',1):num('EAD',1)+num('Presencial',1);
    const rows=ET.map(([n,i])=>{
      const meta=inp(i,'meta'),tk=inp(i,'tk'),mes=num(n,6),rat=casa&&mes?gestao*num(n,1)/casa:0;
      const cv=mes?qpComissao(b,i===0||(u&&i===1)?3:4):0,dir=meta&&mes?mes*meses/meta+cv:0,full=meta&&mes?(mes+rat)*meses/meta+cv+apoio:0;
      return `<tr><td>${n}</td><td class="text-end">${R(mes)}</td><td class="text-end">${R(cv)}</td><td class="text-end">${R(dir)}</td><td class="text-end fw-bold">${R(full)}</td><td class="text-end">${R(tk)}</td><td class="text-end">${full&&tk?(tk/full).toLocaleString('pt-BR',{maximumFractionDigits:1})+'x':'—'}</td></tr>`}).join('');
    const html=qpCenarios(b,num,inp,meses)+`<div class="card mb-3"><div class="card-body"><h6 class="fw-bold">Capacity · custo de uma venda (processo, ${dias} dias úteis)</h6><div class="table-responsive"><table class="table table-sm tbl-pro mb-1"><thead><tr><th>Etapa</th>${['Custo da equipe/mês','Comissão por venda','Custo direto por venda','Com gestão por venda','Ticket por venda','Ticket ÷ custo'].map(t=>`<th class="text-end">${t}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div><div class="small text-muted">Custo real com encargos, da aba Custo da equipe; meta, ticket e dias, da aba Necessário. Gestão (${R(gestao)}/mês) rateada por pessoa entre ${u?'a equipe interna':'EAD e Presencial'}. Terceiro sem valor de contrato aparece como —. Inclui comissão por venda (a do apoio só na coluna com gestão); premiações estão nos cenários.</div></div></div>`;
    let box=g.querySelector(':scope>.qp-cap');
    if(!box){box=document.createElement('div');box.className='qp-cap';g.querySelector(':scope>.band').after(box)}
    if(box.dataset.h!==html){box.dataset.h=html;box.innerHTML=html}
  }
}
// redesenha quando qualquer campo ou tabela do quadro muda
function qpCapacityLigar(){
  const q=document.getElementById('quadro');
  let t;const d=()=>{clearTimeout(t);t=setTimeout(()=>{qpCamposDesenhar();qpPremissas();qpEquipeLinhas();qpCapacity()},200)};
  new MutationObserver(d).observe(q,{childList:true,subtree:true,characterData:true});q.addEventListener('input',d);d();
}
const qpCapEspera=setInterval(async()=>{if(!document.querySelector('#quadro #p-sim .qp-cfg'))return;clearInterval(qpCapEspera);
  try{await qpCarregar();qpJanela();qpCapacityLigar()}catch(e){console.warn('capacity',e)}},500);
