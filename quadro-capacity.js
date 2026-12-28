// Campos extras por cargo (comissão, premiação etc.) e valores digitados em "Custo da equipe".
// Tudo fica em quadro_processos nome='__campos' (RLS: só admin e gerente). Nenhum valor neste repositório além dos exemplos.
const QP_B=['Unicesumar','Uniasselvi'],QP_TIPO={venda:'Por venda',mes:'Por mês, por pessoa',meta:'Uma vez por meta batida, por pessoa',pct:'% do salário'};
const qpDados={};
const qpPadrao=b=>{const c={};if(b==='Unicesumar')for(const i of[3,4])c[i]=[{nome:'Comissão',tipo:'venda',valor:4.8},...[[30,1000],[60,1500],[100,2000]].map(([marco,valor])=>({nome:'Premiação '+marco+'%',tipo:'meta',valor,marco}))];return{campos:c,custo:{}}};
// todo cargo tem comissão e premiação (entram zeradas; o que já existe fica). A marca "todos" respeita exclusões depois.
function qpTodosCargos(b,d){
  if(d.todos)return;d.todos=1;
  for(const i of[0,1,2,'s',3,...(b==='Unicesumar'?[4]:[])]){
    const l=d.campos[i]||=[];
    for(const f of[{nome:'Comissão',tipo:'venda',valor:0},...[30,60,100].map(marco=>({nome:'Premiação '+marco+'%',tipo:'meta',valor:0,marco}))])if(!l.some(x=>x.nome===f.nome))l.push(f);
  }
}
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
  for(const b of QP_B)qpTodosCargos(b,qpDados[b]);
  const p=document.getElementById('p-custo');
  for(const e of p.querySelectorAll('input,select')){
    if(e.closest('.qp-pn')||e.readOnly||e.dataset.s||!Object.keys(e.dataset).length)continue;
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
<style>#qp-msg:empty{display:none}#p-custo .qp-topo{order:-1;flex:1 1 100%;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(13rem,1fr);gap:.75rem;overflow-x:auto;margin:-.75rem -.75rem .25rem 0;padding:.5rem .75rem;background:#eef3f8;color:#222;border-bottom:2px solid var(--qc)}#p-custo .qp-topo button{color:#a00}#p-custo .qp-topo[hidden]{display:none}#p-custo .qp-chip b{display:block;font-size:1.15rem}#p-custo .qp-chip>span{display:flex;align-items:center;gap:.35rem;font-size:1.1rem}#p-custo .qp-chip input{width:7rem;height:2.4rem;font-size:1.35rem;font-weight:600;padding:.1rem .4rem;background:#fffbe6;border:1px solid #e0c766;border-radius:.4rem}#p-custo .qp-chip button,#p-custo .qp-mais{border:1px solid currentColor;background:transparent;border-radius:.4rem;cursor:pointer}#p-custo .qp-mais{font-size:1.1rem;font-weight:700;padding:.3rem .8rem;margin-top:.4rem}#p-custo .qp-campos summary{font-size:1.1rem;font-weight:400;cursor:pointer}</style>`);
}
// botão "+ campo" na coluna do nome; ao expandir, os campos viram cabeçalhos na horizontal, no topo da linha
function qpCamposDesenhar(){
  qpSeniorLinha();
  for(const s of document.querySelectorAll('#p-custo tr input[data-k="sal"],#p-custo tr input[data-s="sal"]')){
    const b=s.closest('tr').dataset.qpb||QP_B[s.dataset.b],i=s.dataset.s?'s':+s.dataset.i;if(i>4||(b==='Uniasselvi'&&i>3))continue;
    const td=s.closest('tr').cells[0];let box=td.querySelector(':scope>.qp-campos');
    if(!box){box=document.createElement('div');box.className='qp-campos';td.append(box)}
    const l=qpCampoDe(b,i),chips=l.map((f,n)=>`<span class="qp-chip"><b>${qpEsc(f.nome)}</b><span>${f.tipo==='pct'?'':'R$'}<input name="${n}" inputmode="decimal" aria-label="${qpEsc(f.nome)}">${f.tipo==='pct'?'%':f.tipo==='venda'?'/venda':f.tipo==='mes'?'/mês':''}<button type="button" data-x="${n}" aria-label="Excluir campo">×</button></span></span>`).join('');
    const html=(l.length?`<details><summary>${l.length} campo${l.length>1?'s':''}</summary></details>`:'')+'<button type="button" class="qp-mais">+ campo</button>';
    let topo=td.parentElement.querySelector(':scope>.qp-topo');
    if(!topo){topo=document.createElement('div');topo.className='qp-topo';topo.hidden=true;td.parentElement.append(topo)}
    if(box.dataset.h===html+chips)continue;const aberto=box.querySelector('details')?.open;box.dataset.h=html+chips;box.innerHTML=html;topo.innerHTML=chips;
    for(const e of topo.querySelectorAll('input'))if(e!==document.activeElement)e.value=l[e.name].valor.toLocaleString('pt-BR',{minimumFractionDigits:2});
    topo.onchange=e=>{const f=qpDados[b].campos[i]?.[e.target.name],v=qpNum(e.target.value);if(!f)return;
      if(/^\s*\d[\d.,]*\s*$/.test(e.target.value)){f.valor=v;qpCapacity();qpSalvar(b)}else e.target.value=f.valor.toLocaleString('pt-BR',{minimumFractionDigits:2})};
    const det=box.querySelector('details');if(det){det.open=!!aberto;det.ontoggle=()=>topo.hidden=!det.open}topo.hidden=!det?.open;
    box.onclick=topo.onclick=e=>{
      const l=qpDados[b].campos[i]||=[];
      if(e.target.dataset.x!==undefined){if(!confirm('Excluir este campo?'))return;l.splice(+e.target.dataset.x,1);mudou()}
      else if(e.target.matches('.qp-mais')){const d=document.getElementById('qp-dlg'),f=d.firstElementChild;f.reset();d.returnValue='';
        d.onclose=()=>{const v=Number(f.valor.value),nome=f.nome.value.trim();if(d.returnValue!=='s'||!nome||!Number.isFinite(v)||v<0)return;
          l.push({nome,tipo:f.tipo.value,valor:v,...(f.tipo.value==='meta'&&{marco:+f.marco.value})});mudou()};d.showModal()}
    };
    const mudou=()=>{qpCamposDesenhar();qpCapacity();qpSalvar(b)};
  }
}
// comissão é salário (CLT art. 457): leva DSR, 13º, férias e encargos das premissas da tela
function qpFator(){const P=qpPremissasCusto(),k=v=>(v||0)/100;return(1+k(P.p13)+k(P.pf))*(1+k(P.inss+P.rat+P.terc+P.fgts))*(1+k(P.dsr))}
// horas trabalhadas no período: saída − entrada − intervalo (min)
function qpHoras(e,s,i){const m=t=>{const[h,n]=String(t||'').split(':').map(Number);return h*60+n},v=(m(s)-m(e)-(Number(i)||0))/60;return v>0?v:null}
// Planejamento: por processo (512027) ou por ano. Premissas e meses digitados ficam em __campos (dados.plan).
const QP_MES='Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez'.split(' ');
const QP_ET=[[0,'EAD'],[2,'Terceiro'],[1,'Presencial']];
const QP_PLAN=[['Equipe',[['vd0','Vendas/dia por consultor · EAD'],['vd2','Vendas/dia por consultor · Terceiro'],['vd1','Vendas/dia por consultor · Presencial'],['turn','Turnover (% ao ano)'],['rampa','Rampa do novo (meses)'],['abs','Absenteísmo (%)'],['diss','Dissídio (%)']]],
['Receita e margem',[['evas','Evasão (%)'],['inad','Inadimplência (%)'],['conv','Conversão lead → matrícula (%)']]],
['Outros custos (R$)',[['sis','Sistemas e telefonia/mês'],['est','Equipamentos e espaço/mês'],['repo','Reposição por saída'],['orc','Orçado/mês']]]];
const QP_VIGOR=['EC 141/2026, desde 16/12/2026: máximo de 42h por semana e 2 folgas, sem redução de salário; 40h a partir de 16/12/2027.',
'Teleatendimento (NR-17, Anexo II, e TST, Tema 176): atividade exclusiva ou predominante de telefone tem limite de 6h por dia e 36h por semana, com pausas.',
'CLT art. 457: comissão é salário; prêmio por desempenho não.'];
const QP_JUR=[['jprem','Premiação tem regra escrita?'],['jnr17','Jornada do Contact Center segue a NR-17?'],['jterc','Contrato do terceiro revisado?']];
const qpCod=n=>String(n||'').replace(/\D/g,'');
// processo salvo (ou a tela) → {cod, ini, fim, fer, meta, tk, hc} por etapa
function qpProc(cod,dados,ferKey){
  const m={};for(const[c,v]of Object.entries(dados)){const d=JSON.parse(c);m[c===ferKey?'fer':d.i+'.'+d.k]=v}
  const de=k=>Object.fromEntries(QP_ET.map(([i])=>[i,qpNum(m[i+'.'+k])]));
  return{cod:qpCod(cod),ini:m['0.ini']||'',fim:m['0.fim']||'',fer:m.fer||'',meta:de('meta'),tk:de('tk'),hc:de('hc')};
}
// soma processos por mês. get(cod,k) = premissa; custo = {pessoa:{etapa:R$/mês}, gestao, com:{etapa:R$/venda}}
// Meta do mês = rateio por dias úteis (ou o valor digitado, dividido entre etapas na mesma proporção). Mês de 21 dias úteis.
function qpMensal(procs,get,custo,ref){
  const meses={};
  for(const pr of procs){
    const uteis=qpUteis(pr.ini,pr.fim,pr.fer);if(!uteis.length)continue;
    const n=k=>qpNum(get(pr.cod,k))||0,pc=k=>n(k)/100;
    const f=Math.max(0,1-pc('abs'))*Math.max(0,1-pc('turn')*n('rampa')/24),total=QP_ET.reduce((t,[i])=>t+pr.meta[i],0),porMes={};
    for(const d of uteis){const k=d.slice(0,7);porMes[k]=(porMes[k]||0)+1}
    for(const[k,dm]of Object.entries(porMes)){
      const m=meses[k]||={dias:0,auto:0,meta:0,cd:{0:0,1:0,2:0},et:{},custo:0,rec:0,recCasa:0,leads:0,orc:0,semRitmo:false};
      const dig=get(pr.cod,'m'+k),auto=total*dm/uteis.length,mm=dig?qpNum(dig):auto,fm=dm/21;
      m.dias=Math.max(m.dias,dm);m.auto+=auto;m.meta+=mm;if(n('conv'))m.leads+=mm/pc('conv');
      let casaCom=0,rec=0,recCasa=0;
      for(const[i]of QP_ET){
        const me=total?mm*pr.meta[i]/total:0;m.et[i]=(m.et[i]||0)+me;
        const vd=n('vd'+i)||ref[i]||0;
        if(me&&vd&&f)m.cd[i]+=me/(vd*f);else if(me)m.semRitmo=true;
        const r=me*(i===2?pr.tk[0]||pr.tk[2]:pr.tk[i])*(1-pc('evas'))*(1-pc('inad'));rec+=r;
        if(i!==2){recCasa+=r;casaCom+=me*(custo.com[i]||0)}
      }
      m.rec+=rec;m.recCasa+=recCasa;m.fm=fm;
      // custo de pessoas: consultores necessários × custo por pessoa; terceiro sem contrato fica fora
      let equipe=custo.gestao,nec=0;
      for(const i of[0,1]){const c=total&&(n('vd'+i)||ref[i])&&f?(mm*pr.meta[i]/total)/((n('vd'+i)||ref[i])*f*dm):0;equipe+=Math.ceil(c-1e-9)*(custo.pessoa[i]||0);nec+=Math.ceil(c-1e-9)}
      m.custo+=(equipe*(1+pc('diss'))+n('sis')+n('est')+nec*pc('turn')/12*n('repo'))*fm+casaCom;
      m.orc+=n('orc')*fm;
    }
  }
  return meses;
}
const qpNec=(cd,dias)=>dias?Math.ceil(cd/dias-1e-9):0;
function qpPlanoCria(b,col){
  const p=qpDados[b].plan||={},box=document.createElement('details');box.className='qp-plan card mb-3';box.open=true;
  const inp=(k,t,extra='')=>`<input class="form-control form-control-sm text-end" style="background:#fffbe6" inputmode="decimal" data-pk="${k}" aria-label="${t}"${extra}>`;
  const th=l=>`<thead><tr>${l.map((t,i)=>`<th class="${i?'text-end':''}">${t}</th>`).join('')}</tr></thead>`;
  box.innerHTML=`<summary class="card-body fw-bold qp-tit"></summary><div class="card-body pt-0">
<div class="d-flex gap-2 align-items-center mb-2"><label class="small fw-bold">Visão <select class="form-select form-select-sm d-inline-block w-auto qp-visao"></select></label></div>
<div class="table-responsive"><table class="table table-sm tbl-pro mb-1">${th(['Etapa','Meta de vendas','Consultores necessários','Consultores hoje','Falta (+) / sobra (−)','Cada um: por dia','Cada um: por mês','Cada um: no período','Custo de pessoal (sem comissão)'])}<tbody class="qp-et"></tbody></table></div>
<div class="table-responsive mt-3"><table class="table table-sm tbl-pro mb-1">${th(['Mês','Meta de matrículas','Consultores necessários','Falta (+) / sobra (−)','Cada um precisa vender','Leads necessários','Custo total','Receita líquida','Margem (casa)'])}<tbody class="qp-meses-plan"></tbody></table></div>
<div class="small mb-2 qp-resumo"></div>
<details class="mb-2"><summary class="fw-bold small">Premissas do processo</summary>${QP_PLAN.map(([g,l])=>`<div class="fw-bold small mt-2">${g}</div><div class="row g-2">${l.map(([k,t])=>`<label class="col-6 col-md-4 small">${t}${inp(k,t)}</label>`).join('')}</div>`).join('')}</details>
<div class="fw-bold small">Jurídico · horário (5 dias por semana)</div><div class="row g-2">${[['h1e','1º período: entrada'],['h1s','1º período: saída'],['h1i','1º período: intervalo (min)'],['h2e','2º período: entrada'],['h2s','2º período: saída'],['h2i','2º período: intervalo (min)']].map(([k,t])=>`<label class="col-6 col-md-4 small">${t}<input class="form-control form-control-sm" style="background:#fffbe6" type="${k[2]==='i'?'number':'time'}" min="0" data-jk="${k}" value="${qpEsc(p[k]??(k==='h1e'?'08:30':''))}"></label>`).join('')}<label class="col-12 col-md-4 small">Cada consultor faz<select class="form-select form-select-sm" data-jk="turnos">${['Um período','Os dois períodos'].map(o=>`<option${p.turnos===o?' selected':''}>${o}</option>`).join('')}</select></label></div>
<div class="small fw-bold my-1 qp-hora"></div><ul class="small mb-2">${QP_VIGOR.map(l=>`<li>${l}</li>`).join('')}</ul><div class="row g-2">${QP_JUR.map(([k,t])=>`<label class="col-md-4 small">${t}<select class="form-select form-select-sm" data-jk="${k}">${['','Sim','Não'].map(o=>`<option${p[k]===o?' selected':''}>${o}</option>`).join('')}</select></label>`).join('')}</div>
<div class="small text-muted mt-2">Campo em branco usa o sugerido (em cinza) ou conta como zero. Meta do mês = meta do processo × dias úteis do mês ÷ dias úteis do processo. Consultores = meta ÷ (vendas por dia × dias úteis × presença × rampa). Custo = consultores necessários e gestão, com dissídio, + comissão com encargos + outros + reposição; premiações ficam nos cenários. Custo e margem não incluem o contrato do terceiro.</div></div>`;
  const q=col.querySelector(':scope>.qp');q?q.after(box):col.append(box);
  let t;box.addEventListener('input',e=>{
    const{pk,jk}=e.target.dataset,v=e.target.value;
    if(jk)p[jk]=v;else if(pk){const c=box.dataset.cod||'novo';((p.proc||={})[c]||={})[pk]=v;if(pk[0]!=='m')p[pk]=v}else return;
    clearTimeout(t);t=setTimeout(()=>qpSalvar(b),800)});
  return box;
}
function qpPlanoCalcula(b,col,custo,plan){
  const box=col.querySelector('.qp-plan')||qpPlanoCria(b,col),p=qpDados[b].plan;
  const int=v=>v==null?'—':Math.round(v).toLocaleString('pt-BR'),R=v=>v==null?'—':v.toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
  const um=v=>v.toLocaleString('pt-BR',{maximumFractionDigits:1}),sinal=v=>(v>0?'+':'')+int(v),poe=(c,v)=>{if(c.textContent!==v)c.textContent=v};
  // premissa: a do processo; sem ela, a última digitada na bandeira
  const get=(c,k)=>p.proc?.[c||'novo']?.[k]??(k[0]==='m'?'':p[k]);
  const ta=col.querySelector('textarea.sim-in'),ferKey=ta&&JSON.stringify({...ta.dataset});
  const tela=Object.fromEntries([...col.querySelectorAll('.sim-in')].map(e=>[JSON.stringify({...e.dataset}),e.value]));
  const cod=qpCod(col.querySelector(':scope>.qp input:not([type])')?.value),atualP=qpProc(cod,tela,ferKey);
  const salvos=(col.qpLista||[]).map(x=>qpProc(x.nome,x.dados,ferKey)),todos=[...salvos.filter(x=>x.cod!==cod),atualP];
  // ritmo sugerido: o planejado do processo em andamento (meta ÷ consultores planejados ÷ dias úteis)
  const emCurso=(col.qpLista||[]).find(x=>x.sit.startsWith('em andamento'))||(col.qpLista||[])[0];
  const base=emCurso?qpProc(emCurso.nome,emCurso.dados,ferKey):atualP,db=qpDias(base.ini,base.fim,base.fer);
  const ref=Object.fromEntries(QP_ET.map(([i])=>[i,db&&plan[i]?base.meta[i]/plan[i]/db:(db&&base.hc[i]?base.meta[i]/base.hc[i]/db:0)]));
  const anos=[...new Set(todos.flatMap(x=>[x.ini,x.fim]).filter(Boolean).map(d=>d.slice(0,4)))].sort();
  const sel=box.querySelector('.qp-visao'),ops=[['p','Processo '+(cod||'novo')],...anos.map(a=>[a,'Ano '+a])],h=JSON.stringify(ops);
  if(sel.dataset.h!==h){const v=sel.value;sel.dataset.h=h;sel.replaceChildren(...ops.map(([k,t])=>new Option(t,k)));sel.value=ops.some(o=>o[0]===v)?v:'p'}
  const ano=sel.value==='p'?null:sel.value,mapa=qpMensal(ano?todos:[atualP],get,custo,ref);
  const chaves=ano?QP_MES.map((_,i)=>`${ano}-${String(i+1).padStart(2,'0')}`):Object.keys(mapa).sort();
  box.dataset.cod=cod;
  poe(box.querySelector('.qp-tit'),`Planejamento ${ano||'do processo '+(cod||'novo')} · equipe necessária, margem e CAC`);
  // premissas: não sobrescreve o campo em digitação
  for(const e of box.querySelectorAll('[data-pk]')){const k=e.dataset.pk;if(k[0]==='m')continue;
    const v=String(get(cod,k)??'');if(e!==document.activeElement&&e.value!==v)e.value=v;
    if(k.startsWith('vd')){const s=ref[k[2]];e.placeholder=s?um(s)+' sugerido':''}}
  const hoje=Object.fromEntries(QP_ET.map(([i])=>[i,atualP.hc[i]]));
  const corpo=box.querySelector('.qp-meses-plan'),assin=(ano||cod)+chaves.join();
  if(corpo.dataset.h!==assin){corpo.dataset.h=assin;
    const rot=k=>QP_MES[+k.slice(5)-1]+'/'+k.slice(2,4);
    corpo.innerHTML=chaves.map(k=>`<tr data-m="${k}"><td>${rot(k)}</td><td style="min-width:6rem">${ano?'<div class="text-end"></div>':`<input class="form-control form-control-sm text-end" style="background:#fffbe6" inputmode="decimal" data-pk="m${k}" aria-label="Meta de ${rot(k)}">`}</td>${'<td class="text-end"></td>'.repeat(7)}</tr>`).join('')+`<tr class="fw-bold"><td>Total</td>${'<td class="text-end"></td>'.repeat(8)}</tr>`}
  const T={meta:0,cd:{0:0,1:0,2:0},et:{0:0,1:0,2:0},dias:0,fm:0,custo:0,rec:0,recCasa:0,leads:0,orc:0,pico:0},temRec=Object.values(atualP.tk).some(Boolean)||ano;
  for(const tr of corpo.querySelectorAll('tr[data-m]')){
    const k=tr.dataset.m,m=mapa[k],c=tr.cells,e=c[1].querySelector('input'),nec=m&&!m.semRitmo?QP_ET.reduce((t,[i])=>t+qpNec(m.cd[i],m.dias),0):null,temHoje=QP_ET.reduce((t,[i])=>t+hoje[i],0);
    if(e){const v=String(get(cod,'m'+k)??'');if(e!==document.activeElement&&e.value!==v)e.value=v;e.placeholder=m?int(m.auto):''}else poe(c[1].firstChild,m?int(m.meta):'—');
    [int(nec),nec==null?'—':sinal(nec-temHoje),m&&temHoje?`${um(m.meta/temHoje/m.dias)}/dia · ${int(m.meta/temHoje)}/mês`:'—',int(m?.leads||null),R(m?m.custo:null),R(m&&temRec?m.rec:null),R(m&&temRec?m.recCasa-m.custo:null)].forEach((x,j)=>poe(c[j+2],x));
    if(!m)continue;
    T.meta+=m.meta;T.dias+=m.dias;T.fm+=m.dias/21;T.custo+=m.custo;T.rec+=m.rec;T.recCasa+=m.recCasa;T.leads+=m.leads;T.orc+=m.orc;T.pico=Math.max(T.pico,nec||0);
    for(const[i]of QP_ET){T.cd[i]+=m.cd[i];T.et[i]+=m.et[i]||0}
  }
  const temHoje=QP_ET.reduce((t,[i])=>t+hoje[i],0);
  [int(T.meta||null),T.pico?'pico '+int(T.pico):'—',T.pico?sinal(T.pico-temHoje):'—',temHoje&&T.dias?`${um(T.meta/temHoje/T.dias)}/dia · ${int(T.meta/temHoje)} no período`:'—',int(T.leads||null),R(T.meta?T.custo:null),R(T.meta&&temRec?T.rec:null),R(T.meta&&temRec?T.recCasa-T.custo:null)].forEach((x,j)=>poe(corpo.querySelector('tr:last-child').cells[j+1],x));
  // quadro por etapa: quanto cada pessoa precisa vender e quanto custa
  const linhas=QP_ET.map(([i,nome])=>{
    const meta=T.et[i],vd=qpNum(get(cod,'vd'+i))||ref[i],nec=meta&&vd&&T.dias?qpNec(T.cd[i],T.dias):null,n=hoje[i];
    // com a equipe atual; sem ninguém hoje, mostra com a necessária
    const q=n||nec,pessoa=i===2?null:custo.pessoa[i]||null;
    return{nome:b==='Uniasselvi'&&i===1?'Interno':nome,meta,nec,n,q,custo:nec!=null&&pessoa?nec*pessoa*T.fm:null}});
  const soma=k=>linhas.reduce((t,l)=>t+(l[k]||0),0);
  linhas.push({nome:'Total',meta:T.meta,nec:linhas.some(l=>l.nec!=null)?soma('nec'):null,n:temHoje,q:temHoje,custo:T.meta?soma('custo')+custo.gestao*T.fm:null});
  const html=linhas.map((l,x)=>`<tr class="${x===3?'fw-bold':''}">${[l.nome,int(l.meta||null),int(l.nec),int(l.n),l.nec==null?'—':sinal(l.nec-l.n),l.q&&l.meta?um(l.meta/l.q/T.dias):'—',l.q&&l.meta?int(l.meta/l.q/T.dias*21):'—',l.q&&l.meta?int(l.meta/l.q):'—',R(l.custo)].map((v,j)=>`<td class="${j?'text-end':''}">${v}</td>`).join('')}</tr>`).join('');
  const et=box.querySelector('.qp-et');if(et.dataset.h!==html){et.dataset.h=html;et.innerHTML=html}
  const partes=[`Consultores hoje: ${int(temHoje)}`,`${int(T.dias)} dias úteis`];
  if(T.meta){partes.push(`CAC da equipe da casa (custo por matrícula): ${R(T.meta-T.et[2]>0?T.custo/(T.meta-T.et[2]):null)}`);if(T.orc)partes.push(`Orçado menos realizado: ${R(T.orc-T.custo)}`)}
  poe(box.querySelector('.qp-resumo'),partes.join(' · '));
  const h1=qpHoras(p.h1e??'08:30',p.h1s,p.h1i),h2=qpHoras(p.h2e,p.h2s,p.h2i);
  const lista=p.turnos==='Os dois períodos'?[['Jornada',h1!=null&&h2!=null?h1+h2:null]]:[['1º período',h1],['2º período',h2]];
  poe(box.querySelector('.qp-hora'),lista.filter(x=>x[1]!=null).map(([t,h])=>`${t}: ${qpQtd(h)}h por dia, ${qpQtd(h*5)}h por semana${h*5>42?' (acima do teto de 42h)':h>6?' (acima de 6h/36h, se for teleatendimento)':' (dentro dos limites)'}`).join(' · ')||'Preencha entrada e saída para conferir a jornada.');
}
// bloco de premissas no topo de "Premissas"
function qpPremissas(){
  const n=document.getElementById('notas');if(!n||n.querySelector(':scope>.qp-prem'))return;
  n.insertAdjacentHTML('afterbegin',`<div class="qp-prem card mb-3"><div class="card-body"><h6 class="fw-bold">Premissas atualizadas em 28/12/2026 (valem sobre o texto abaixo)</h6><ul class="mb-0">
<li>Dias úteis: os do processo cadastrado na aba Planejamento.</li>
<li>Comissão, premiação e outros variáveis: campos de cada cargo na aba Custo da equipe. Assistentes começam com R$ 4,80 por venda e premiações de 1.000 (30%), 1.500 (60%) e 2.000 (100%), que se somam.</li>
<li>Comissão do assistente sobre as vendas dele; de supervisor, analista e gerente sobre as vendas da equipe da casa.</li>
<li>Cenários consideram que todos os ocupantes do cargo recebem a premiação da meta atingida.</li>
<li>Analista Sênior atende as duas bandeiras: custo dividido 50% para cada.</li>
${QP_VIGOR.map(l=>`<li>${l}</li>`).join('')}
<li>Comissão calculada com DSR, 13º, férias e encargos. Premiação e outros variáveis sem encargos. Terceiro fora dos cenários, sem valor de contrato.</li></ul></div></div>`);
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
// custo mensal de UMA pessoa com tudo que o empregador paga; comissão e premiação previstas a 100% da meta
function qpCustoPessoa(v,x,P,cargo){
  if(!(v.sal>0))return null;
  const k=n=>(n||0)/100,e=k(P.inss+P.rat+P.terc+P.fgts),r={sal:v.sal};
  for(const c of['he','bon','med','ali','vt'])r[c]=(v[c]??cargo(c))||0;
  r.pre=v.pre??(x?.meses?x.pre/x.meses:0);
  const com=x?.meses?(v.com??x.com)*x.vendas/x.meses:0,comT=com*qpFator(),zero={...r,he:0,bon:0,pre:0,med:0,ali:0,vt:0};
  const linhas=[['Salário',r.sal],['13º salário',r.sal*k(P.p13)],['Férias + 1/3',r.sal*k(P.pf)],['INSS, RAT, Sistema S e FGTS',r.sal*(1+k(P.p13)+k(P.pf))*e],
    ['Hora extra com reflexos',qpPessoaMes({...zero,he:r.he},P)-qpPessoaMes(zero,P)],['Bonificação',qpPessoaMes({...zero,bon:r.bon},P)-qpPessoaMes(zero,P)],
    ['Comissão prevista',com],['DSR, 13º, férias e encargos da comissão',comT-com],['Premiação prevista',qpPessoaMes({...zero,pre:r.pre},P)-qpPessoaMes(zero,P)],
    ['Assist. médica, alimentação e transporte',r.med+r.ali+r.vt]];
  return{linhas,mes:qpPessoaMes(r,P)+comT};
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
      const k=e.dataset.k;e.readOnly=false;e.parentElement.querySelector('.qp-media')?.remove();for(const x of['data-k','data-b','data-i','id'])e.removeAttribute(x);e.dataset.s=k;
    }
    // a lista de pessoas (qp-pn) precisa ficar colada na linha do analista: o quadro a acha por nextElementSibling
    const pn=an.nextElementSibling;(pn?.classList.contains('qp-pn')?pn:an).after(tr);qpSeniorValores(tr);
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
    v.venda*=qpFator();
    return{nome,n:pessoas(i),sal:qpSalario(b,i),mes:fixo[i],fixo:fixo[i]*meses,com:v.venda,prem:v.meta,out:v.mes+v.pct,base}});
  const soma=(l,k)=>l.reduce((a,x)=>a+x[k],0),tot=x=>x.fixo+x.com+x.prem+x.out;
  const tabela=(cab,linhas)=>`<div class="table-responsive"><table class="table table-sm tbl-pro mb-2"><thead><tr>${cab.map((c,i)=>`<th class="${i?'text-end':''}">${c}</th>`).join('')}</tr></thead><tbody>${linhas.map(l=>`<tr>${l.map((c,i)=>`<td class="${i?'text-end':''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  // previsto por pessoa a 100% da meta: a ficha de cada um lê daqui
  const l100=de(100);(window.qpPrev=window.qpPrev||{})[b]=Object.fromEntries(nomes.map(([i],k)=>{const p=pessoas(i);
    return[i,{vendas:p?l100[k].base/p:0,com:qpComissao(b,i),pre:qpCampoDe(b,i).reduce((a,f)=>a+(f.tipo==='meta'&&f.marco<=100?f.valor:0),0),meses}]}));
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
      const F=qpFator(),cv=mes?qpComissao(b,i===0||(u&&i===1)?3:4)*F:0,dir=meta&&mes?mes*meses/meta+cv:0,full=meta&&mes?(mes+rat)*meses/meta+cv+apoio*F:0;
      return `<tr><td>${n}</td><td class="text-end">${R(mes)}</td><td class="text-end">${R(cv)}</td><td class="text-end">${R(dir)}</td><td class="text-end fw-bold">${R(full)}</td><td class="text-end">${R(tk)}</td><td class="text-end">${full&&tk?(tk/full).toLocaleString('pt-BR',{maximumFractionDigits:1})+'x':'—'}</td></tr>`}).join('');
    const html=qpCenarios(b,num,inp,meses)+`<div class="card mb-3"><div class="card-body"><h6 class="fw-bold">Capacity · custo de uma venda (processo, ${dias} dias úteis)</h6><div class="table-responsive"><table class="table table-sm tbl-pro mb-1"><thead><tr><th>Etapa</th>${['Custo da equipe/mês','Comissão por venda','Custo direto por venda','Com gestão por venda','Ticket por venda','Ticket ÷ custo'].map(t=>`<th class="text-end">${t}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div><div class="small text-muted">Custo real com encargos, da aba Custo da equipe; meta, ticket e dias, da aba Planejamento. Gestão (${R(gestao)}/mês) rateada por pessoa entre ${u?'a equipe interna':'EAD e Presencial'}. Terceiro sem valor de contrato aparece como —. Inclui comissão por venda com DSR e encargos (a do apoio só na coluna com gestão); premiações estão nos cenários.</div></div></div>`;
    let box=g.querySelector(':scope>.qp-cap');
    if(!box){box=document.createElement('div');box.className='qp-cap';g.querySelector(':scope>.band').after(box)}
    if(box.dataset.h!==html){box.dataset.h=html;box.innerHTML=html}
    const pl=i=>qpNum(document.querySelector(`#p-custo input[data-b="${QP_B.indexOf(b)}"][data-i="${QP_RH[b][i]}"][data-k="plan"]`)?.value);
    const nome=u?{1:'Interno'}:{0:'EAD',1:'Presencial'},pessoa={},com={};
    for(const i of u?[1]:[0,1]){pessoa[i]=num(nome[i],1)?num(nome[i],6)/num(nome[i],1):0;com[i]=(qpComissao(b,!u&&i?4:3)+apoio)*qpFator()}
    qpPlanoCalcula(b,s,{pessoa,com,gestao},{0:pl(0),1:pl(1),2:pl(2)});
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
