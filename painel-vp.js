// Painel diário da VP (Sede + HAG). Valores ficam na tabela painel_vp (RLS: admin e gerente); nada de número aqui.
function PainelVP(el,io){
const B={UniCesumar:{cor:'#124E78',c2:'#246BF7',ini:2,sede:'portal',conv:'sede'},Uniasselvi:{cor:'#000000',c2:'#FFEA00',ini:1,sede:'manual',conv:'total'}};
const h=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nf=(v,d=0)=>Number.isFinite(v)?v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}):'–';
const pc=v=>Number.isFinite(v)?nf(v*100,1)+'%':'–';
const soma=(l,k)=>l.reduce((a,x)=>a+x[k],0);
const dia=iso=>new Date(iso+'T12:00:00Z'),br=iso=>iso.slice(8)+'/'+iso.slice(5,7);
const $=s=>el.querySelector(s);
const hoje=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});
let mes=hoje.slice(0,7),doc={marcas:{}},sp={},R=null;

const cfg=m=>(doc.marcas[m]??={meta:0,procMeta:0,procBase:0,folgas:'25',diag:'',plano:'',lanc:{}});
const dias=()=>{const[a,m]=mes.split('-').map(Number);return Array.from({length:new Date(Date.UTC(a,m,0)).getUTCDate()},(_,i)=>mes+'-'+String(i+1).padStart(2,'0'))};
const uteis=c=>{const f=new Set(String(c.folgas).split(/\D+/).filter(Boolean).map(Number));return dias().filter(d=>dia(d).getUTCDay()%6&&!f.has(+d.slice(8)))};

function calcula(){
  const M=Object.entries(B).map(([nome,b])=>{
    const c=cfg(nome);
    const L=dias().map(d=>{const x=c.lanc[d]||{},sede=b.sede==='portal'?sp[d]||0:x.sede||0,hag=x.hag||0;return{d,sede,hag,conv:x.conv||0,t:sede+hag}});
    return{nome,b,c,L};
  });
  const ref=M.flatMap(m=>m.L.filter(x=>x.t||x.conv).map(x=>x.d)).sort().pop()||dias()[0];
  for(const m of M){
    const{c,L,b}=m,U=uteis(c),ate=L.filter(x=>x.d<=ref),feitos=U.filter(d=>d<=ref),ult=feitos.slice(-5);
    const esp=l=>U.length?c.meta*l.filter(d=>U.includes(d)).length/U.length:0;
    // conversão: só matrículas até o último dia que tem conversas
    const fimConv=ate.filter(x=>x.conv).pop()?.d||'',k=b.conv==='sede'?'sede':'t';
    const taxa=l=>{const cv=soma(l,'conv');return cv?soma(l.filter(x=>x.d<=fimConv),k)/cv:NaN};
    Object.assign(m,{sede:soma(ate,'sede'),hag:soma(ate,'hag'),t:soma(ate,'t'),convs:soma(ate,'conv'),taxa:taxa(ate),esp:esp(feitos.concat())});
    m.gap=Math.max(c.meta-m.t,0);m.restam=U.length-feitos.length;
    const ritmo=ult.length?soma(ate.filter(x=>x.d>=ult[0]),'t')/ult.length:0;
    m.proj=Math.round(m.t+ritmo*m.restam);
    m.nec=m.gap/m.taxa;m.proc=c.procBase+m.t;
    m.diasConv=U.filter(d=>d<ref).length;m.convAnt=soma(ate.filter(x=>x.d<ref),'conv');m.ult=L.at(-1).d;
    let ac=0,acE=0,ant=null;
    const semanas=[];
    for(const x of L){if(!semanas.length||dia(x.d).getUTCDay()===b.ini)semanas.push([]);semanas.at(-1).push(x)}
    m.fim=semanas.filter(s=>s[0].d<=ref).map(s=>s.at(-1).d>ref?ref:s.at(-1).d);
    m.S=semanas.map(s=>{
      const futura=s[0].d>ref,meta=esp(s.map(x=>x.d).filter(d=>futura||d<=ref)),v=s.filter(x=>x.d<=ref),t=soma(v,'t');
      ac+=futura?0:t;acE+=meta;
      const o={rot:br(s[0].d)+' a '+br(s.at(-1).d),meta,acE,futura,parcial:!futura&&s.at(-1).d>ref,t:futura?NaN:t,ac:futura?NaN:ac,conv:futura?NaN:soma(v,'conv'),hag:soma(v,'hag'),taxa:futura?NaN:taxa(v),wow:!futura&&ant?t/ant-1:NaN};
      if(!futura)ant=t;return o;
    });
  }
  const tot=k=>M.reduce((a,m)=>a+m[k],0);
  R={ref,M,t:tot('t'),meta:M.reduce((a,m)=>a+m.c.meta,0),convs:tot('convs'),proc:tot('proc'),proj:tot('proj')};
  R.taxa=R.convs?M.reduce((a,m)=>a+(m.convs?m.taxa*m.convs:0),0)/R.convs:NaN;
}

function painel(){
  calcula();
  const d=$('#pv-deck');d.innerHTML=SlidesVP(R,mes,doc.ed);ajusta();
}
const ajusta=()=>{const d=$('#pv-deck');if(d?.clientWidth)d.style.setProperty('--z',d.clientWidth/1100)};
const campo=(id,rot,extra='')=>`<label>${rot}<input id="${id}" type="number" min="0" step="1" inputmode="numeric" ${extra}></label>`;
function formulario(){
  const d=$('#pv-dia').value;
  for(const[nome,b]of Object.entries(B)){
    const c=cfg(nome),x=c.lanc[d]||{},v=(k,s)=>$(`#pv-${nome}-${k}`).value=s??'';
    v('sede',b.sede==='portal'?sp[d]||0:x.sede);v('hag',x.hag);v('conv',x.conv);
    for(const k of['meta','procMeta','procBase','folgas','diag','plano'])v(k,c[k]);
  }
}
function lerCampos(alvo,d){
  for(const[nome,b]of Object.entries(B)){
    const c=(alvo.marcas[nome]??={lanc:{}}),val=k=>$(`#pv-${nome}-${k}`).value,num=k=>Math.max(0,Math.round(Number(val(k))||0));
    for(const k of['meta','procMeta','procBase'])c[k]=num(k);
    for(const k of['folgas','diag','plano'])c[k]=val(k).slice(0,2000);
    const x={};for(const k of b.sede==='portal'?['hag','conv']:['sede','hag','conv'])if(val(k)!=='')x[k]=num(k);
    if(Object.keys(x).length)c.lanc[d]=x;else delete c.lanc[d];
  }
}
const aviso=(t,er)=>{const m=$('#pv-msg');m.textContent=t;m.className='msg '+(er?'er':'ok');m.hidden=!t};

async function abrir(){
  aviso('');$('#pv-saida').textContent='Carregando…';$('#pv-deck').textContent='';
  try{
    [doc,sp]=await Promise.all([io.load(mes).then(d=>d||{marcas:{}}),io.sede(mes)]);
    const ds=dias();$('#pv-dia').min=ds[0];$('#pv-dia').max=ds.at(-1);$('#pv-dia').value=hoje<ds[0]?ds[0]:hoje>ds.at(-1)?ds.at(-1):hoje;
    $('#pv-saida').textContent='';formulario();painel();$('#pv-salvar').disabled=false;
  }catch(e){console.warn('painel vp',e);$('#pv-saida').textContent='';$('#pv-salvar').disabled=true;aviso('Painel indisponível: confira se a tabela painel_vp foi criada no Supabase.',1)}
}
async function salvar(){
  const d=$('#pv-dia').value;if(!d.startsWith(mes))return aviso('Escolha um dia do mês selecionado.',1);
  try{
    // relê antes de gravar para não apagar o que outro gestor lançou em outro dia
    const atual=await io.load(mes)||{marcas:{}};lerCampos(atual,d);atual.ed=doc.ed||{};await io.save(mes,atual);
    doc=atual;painel();aviso('Salvo: '+br(d)+'.');
  }catch(e){console.warn(e);aviso('Não salvou. Tente de novo.',1)}
}

const carregaLib=()=>window.PptxGenJS?Promise.resolve():new Promise((ok,er)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js';s.onload=ok;s.onerror=()=>er(Error('PowerPoint indisponível sem internet'));document.head.append(s)});
function apresentacao(){
  const p=new PptxGenJS();p.layout='LAYOUT_WIDE';
  const slide=(tit,cor='0E3043',txt='FFFFFF')=>{const s=p.addSlide();s.addShape('rect',{x:0,y:0,w:13.33,h:.9,fill:{color:cor}});s.addText(tit,{x:.4,y:.15,w:12.5,h:.6,fontSize:24,bold:true,color:txt});return s};
  const tabela=(s,L,y,o={})=>s.addTable(L.map((l,i)=>l.map(t=>({text:String(t),options:i?{}:{bold:true,fill:{color:'EDF1F2'}}}))),{x:.4,y,w:12.5,fontSize:14,border:{pt:.5,color:'DDE3E6'},...o});
  let s=slide(`Contact Sales · Sede + HAG · ${mes.slice(5)}/${mes.slice(0,4)} · até ${br(R.ref)}`);
  tabela(s,[['','Matrículas','Meta','Atingimento','Gap','Conversas','Conversão','Tendência'],...R.M.map(m=>[m.nome,nf(m.t),nf(m.c.meta),pc(m.t/m.c.meta),nf(m.gap),nf(m.convs),pc(m.taxa),nf(m.proj)]),['Vitru',nf(R.t),nf(R.meta),pc(R.t/R.meta),nf(Math.max(R.meta-R.t,0)),nf(R.convs),pc(R.taxa),nf(R.proj)]],1.3,{fontSize:16,rowH:.55});
  for(const m of R.M){
    const ua=m.nome==='Uniasselvi',faixa=ua?'FFEA00':m.b.cor.slice(1),letra=ua?'000000':'FFFFFF',rot=m.S.map(s=>s.rot);
    s=slide(`${m.nome}: ${pc(m.t/m.c.meta)} da meta · ${nf(m.t)} de ${nf(m.c.meta)}`,faixa,letra);
    s.addChart([{type:p.ChartType.bar,data:[{name:'Realizado acumulado',labels:rot,values:m.S.map(s=>s.futura?0:s.ac)}],options:{barDir:'col',chartColors:[m.b.cor.slice(1)],showValue:true,dataLabelPosition:'inBase',dataLabelColor:'FFFFFF',dataLabelFormatCode:'#,##0;;'}},
      {type:p.ChartType.line,data:[{name:'Esperado',labels:rot,values:m.S.map(s=>Math.round(s.acE))}],options:{chartColors:[ua?'C9A500':m.b.c2.slice(1)],lineSize:3}}],{x:.4,y:1.05,w:12.5,h:3.5,showLegend:true,legendPos:'t'});
    tabela(s,[['Semana','Meta','Realizado','% semana','% acumulado','Conversas','Conversão','Variação'],...m.S.map(s=>[s.rot+(s.parcial?' *':''),nf(s.meta),nf(s.t),pc(s.t/s.meta),pc(s.ac/s.acE),nf(s.conv),pc(s.taxa),pc(s.wow)])],4.65,{fontSize:11,rowH:.3});
    s=slide(`${m.nome}: diagnóstico e plano de ação`,faixa,letra);
    [['Diagnóstico',m.c.diag],['Plano de ação',m.c.plano]].forEach(([t,x],i)=>{s.addText(t,{x:.4+i*6.35,y:1.15,w:6.1,h:.5,fontSize:18,bold:true});s.addText(x||'–',{x:.4+i*6.35,y:1.75,w:6.1,h:5.2,fontSize:15,valign:'top',fit:'shrink'})});
  }
  return p.writeFile({fileName:`Contact Sales ${mes} VP.pptx`});
}

el.id='painel-vp';
el.innerHTML=`<style>
#painel-vp{margin-top:28px;font-size:16px}
#painel-vp label{font-size:15px;margin:0}#painel-vp input,#painel-vp textarea{font-size:18px;margin-top:4px}
#painel-vp button{font-size:17px;padding:13px 22px}#painel-vp summary{font-size:16px;font-weight:600;cursor:pointer;padding:10px 0}
.pv-form h4{margin:14px 0 4px;font-size:16px;color:var(--ink)}
.pv-form{background:var(--surf);border:1px solid var(--line);border-radius:var(--r);padding:18px;overflow:hidden}
.pv-campos{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.pv-leg{font-size:13px;color:var(--mut)}
.pv-tit{font-size:18px!important;text-transform:none!important;letter-spacing:0!important;color:var(--ink)!important;margin:22px 0 12px!important}
.pv-botoes{display:flex;gap:12px;flex-wrap:wrap;margin-top:14px}
${SlidesVP.css}
</style>
<details class="pv-form">
  <summary>Atualizar dados do dia</summary>
  <div class="pv-campos"><label>Mês<input id="pv-mes" type="month" value="${mes}"></label><label>Dia do lançamento<input id="pv-dia" type="date"></label></div>
  ${Object.entries(B).map(([n,b])=>`<h4>${n}</h4><div class="pv-campos">${campo(`pv-${n}-sede`,'Sede (matrículas)',b.sede==='portal'?'readonly title="Vem do portal"':'')}${campo(`pv-${n}-hag`,'HAG (matrículas)')}${campo(`pv-${n}-conv`,'Conversas do dia')}</div>`).join('')}
  <details><summary>Metas, dias sem meta, diagnóstico e plano de ação</summary>
  ${Object.keys(B).map(n=>`<h4>${n}</h4><div class="pv-campos">${campo(`pv-${n}-meta`,'Meta do mês')}${campo(`pv-${n}-procMeta`,'Meta do processo')}${campo(`pv-${n}-procBase`,'Processo antes do mês')}<label>Dias sem meta<input id="pv-${n}-folgas" placeholder="24, 25"></label></div>
  <div class="pv-campos" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr));margin-top:10px"><label>Diagnóstico<textarea id="pv-${n}-diag" rows="4" maxlength="2000"></textarea></label><label>Plano de ação<textarea id="pv-${n}-plano" rows="4" maxlength="2000"></textarea></label></div>`).join('')}
  </details>
</details>
  <div class="pv-botoes"><button id="pv-salvar">Salvar</button><button id="pv-pdf" class="sec">Baixar PDF</button><button id="pv-ppt" class="sec">Baixar PowerPoint</button><button id="pv-auto" class="sec">Voltar textos ao automático</button></div>
<div id="pv-msg" class="msg" role="status" hidden></div>
<p class="pv-leg" style="margin-top:12px">Clique em qualquer texto ou valor dos slides para editar e depois em Salvar.</p>
<div id="pv-saida" role="status"></div><div id="pv-deck"></div>`;
$('#pv-mes').onchange=e=>{if(e.target.value){mes=e.target.value;abrir()}};
$('#pv-dia').onchange=formulario;
$('#pv-salvar').onclick=salvar;
$('#pv-pdf').onclick=()=>window.print();
$('#pv-auto').onclick=()=>{if(confirm('Descartar os textos editados neste mês? Vale depois de Salvar.')){doc.ed={};painel()}};
$('#pv-deck').oninput=e=>{const x=e.target.closest('[data-id]');if(!x)return;doc.ed??={};const v=x.textContent;if(v===x.dataset.auto)delete doc.ed[x.dataset.id];else doc.ed[x.dataset.id]=v.slice(0,300)};
new ResizeObserver(ajusta).observe($('#pv-deck'));
$('#pv-ppt').onclick=async e=>{e.target.disabled=true;try{await carregaLib();await apresentacao()}catch(x){aviso(x.message,1)}e.target.disabled=false};
abrir();
}

// ligação com o portal: tabela painel_vp e sede da UniCesumar (mesma regra do relatório)
PainelVP.portal=()=>{
  const sb=Auth.client;let vendas;
  const um=async c=>{const{data,error}=await sb.from('portal_painel_dados').select('valor').eq('chave',c).single();if(error)throw error;return data.valor};
  const todas=async()=>{
    const cfg=await um('config'),tp=await topoCorrigido((await um('topo')).rows),m=[];
    for(let o=0;;o+=1000){const{data,error}=await sb.from('portal_matriculas').select('id,consultor,gestor,registrado_em,candidato,data_pagamento').is('excluido_em',null).ilike('tipo_curso','Gradua%').order('id').range(o,o+999);if(error)throw error;m.push(...data);if(data.length<1000)break}
    return vendasPortal(m,tp,cfg.alias,await retidasVendas());
  };
  return{
    load:async mes=>{const{data,error}=await sb.from('painel_vp').select('dados').eq('mes',mes).maybeSingle();if(error)throw error;return data?.dados},
    save:async(mes,dados)=>{const{error}=await sb.from('painel_vp').upsert({mes,dados,atualizado_em:new Date().toISOString()});if(error)throw error},
    sede:async mes=>{const s={};for(const x of await(vendas??=todas()))if(x.d.startsWith(mes))s[x.d]=(s[x.d]||0)+x.ac+x.tp;return s}
  };
};
