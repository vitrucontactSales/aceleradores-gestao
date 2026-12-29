// Painel diário da VP (Sede + HAG). Valores ficam na tabela painel_vp (RLS: admin e gerente); nada de número aqui.
function PainelVP(el,io){
const B={UniCesumar:{cor:'#124E78',c2:'#246BF7',ini:2,sede:'portal',conv:'sede'},Uniasselvi:{cor:'#000000',c2:'#FFEA00',ini:1,sede:'manual',conv:'total'}};
const h=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nf=(v,d=0)=>Number.isFinite(v)?v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}):'–';
const soma=(l,k)=>l.reduce((a,x)=>a+x[k],0);
// arredonda 0,5 para o par, como na apresentação
const par=v=>Math.abs(v%1-.5)<1e-9?2*Math.round(v/2):Math.round(v);
const dia=iso=>new Date(iso+'T12:00:00Z'),br=iso=>iso.slice(8)+'/'+iso.slice(5,7);
const $=s=>el.querySelector(s);
const hoje=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});
let mes=hoje.slice(0,7),doc={marcas:{}},sp={},R=null;

const cfg=m=>(doc.marcas[m]??={meta:0,procMeta:0,procBase:0,folgas:'25',lanc:{}});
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
    m.proj=c.proj||Math.round(m.t+ritmo*m.restam);
    m.nec=m.gap/m.taxa;m.proc=c.procBase+m.t;
    let ac=0,acE=0,ant=null;
    const semanas=[];
    for(const x of L){if(!semanas.length||dia(x.d).getUTCDay()===b.ini)semanas.push([]);semanas.at(-1).push(x)}
    m.S=semanas.map(s=>{
      const futura=s[0].d>ref,meta=par(esp(s.map(x=>x.d).filter(d=>futura||d<=ref))),v=s.filter(x=>x.d<=ref),t=soma(v,'t');
      ac+=futura?0:t;acE+=meta;
      const o={ini:s[0].d,fim:s.at(-1).d,hag:soma(v,'hag'),meta,acE,futura,parcial:!futura&&s.at(-1).d>ref,t:futura?NaN:t,ac:futura?NaN:ac,conv:futura?NaN:soma(v,'conv'),taxa:futura?NaN:taxa(v),wow:!futura&&ant?t/ant-1:NaN};
      if(!futura)ant=t;return o;
    });
  }
  const tot=k=>M.reduce((a,m)=>a+m[k],0);
  R={ref,M,t:tot('t'),meta:M.reduce((a,m)=>a+m.c.meta,0),convs:tot('convs'),proc:tot('proc'),proj:tot('proj')};
  R.taxa=R.convs?M.reduce((a,m)=>a+(m.convs?m.taxa*m.convs:0),0)/R.convs:NaN;
}

const DECK=`section{padding:88px 128px 128px;background:#FAFAF7;color:#14213D;font-family:'Inter',Arial,sans-serif;display:flex;flex-direction:column;gap:28px}
section.dark{background:#14213D;color:#FAFAF7;justify-content:center;gap:32px}
h1,h2,h3,.num{font-family:'Space Grotesk',Arial,sans-serif;margin:0}
h1{font-size:96px;line-height:1.05}
h2{font-size:52px;line-height:1.15;color:#124E78}
h3{font-size:36px}
p{margin:0;font-size:28px;line-height:1.4}
.eyebrow{font-weight:600;font-size:28px;color:#4A5568}
.dark .eyebrow{color:#F2B632}
.row{display:flex;gap:32px}
.col{flex:1;display:flex;flex-direction:column;gap:20px}
.card{flex:1;box-sizing:border-box;background:#EDEFF4;border-radius:16px;padding:24px 32px;display:flex;flex-direction:column;gap:8px;border-top:8px solid #124E78}
.card .num{font-size:64px;font-weight:700;line-height:1.05}
.card.ua{border-top-color:#FFEA00}
table{width:100%;border-collapse:collapse;font-size:28px}
th,td{text-align:left;padding:13px 18px;border-bottom:2px solid #D5D9E2}
th{background:#124E78;color:#FFFFFF}
th.ua{background:#111111;color:#FFEA00}
.bars{display:flex;align-items:flex-end;gap:20px;height:250px}
.bar{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px}
.bar div{width:100%;background:#124E78;border-radius:6px 6px 0 0}
.bar.ua div{background:#FFEA00;border:2px solid #111111;box-sizing:border-box}
.bar p{font-size:24px;white-space:nowrap}
.foot{position:absolute;left:128px;bottom:44px;width:1664px;font-size:24px;color:#4A5568}
section.tight{gap:18px;padding-top:64px}
section.tight th,section.tight td{padding:9px 18px}
section .lb{margin:0;font-size:24px;line-height:1.1;white-space:nowrap}
section.tight .col table{font-size:24px}
section.tight .col th,section.tight .col td{padding:7px 8px}
section.tight .col .card{padding:14px 18px;gap:4px}
section.tight .col .card p{font-size:24px}
section.tight .col .card .num{font-size:48px}
th.ua,section.tight th.ua{background:#FFEA00;color:#FFFFFF}
.card.ua,section.tight .col .card.ua{border-top-color:#FFEA00}
.col h3.ua{color:#111111;border-bottom:6px solid #FFEA00;padding-bottom:6px}
.col h3.uc{color:#124E78;border-bottom:6px solid #246BF7;padding-bottom:6px}
.pill{border-radius:6px;padding:2px 8px;font-weight:600}
.brand{flex:1;box-sizing:border-box;border-radius:16px;padding:28px 40px;display:flex;flex-wrap:wrap;gap:12px 32px;background:#124E78;color:#FFFFFF;border-bottom:14px solid #246BF7}
.brand.ua{background:#FFEA00;border-bottom-color:#FFEA00}
.brand h3{width:100%}
.brand .kpi{flex:1;display:flex;flex-direction:column;gap:4px}
.brand .kpi p{font-size:24px}
.brand .kpi .num{font-size:56px;font-weight:700}
.uc-n{color:#124E78;font-weight:600}
.ua-n{color:#111111;font-weight:600}
h2 .uc-n,h2 .ua-n{font-weight:700}
.card.fill-uc{background:#124E78;color:#FFFFFF;border-top:0;border-bottom:10px solid #246BF7}
.card.fill-ua{background:#FFEA00;color:#FFFFFF;border-top:0;border-bottom:10px solid #FFEA00}
section.tight .col .card{background:#124E78;color:#FFFFFF;border-top:0;border-bottom:10px solid #246BF7}
section.tight .col .card.ua{background:#FFEA00;border-bottom-color:#FFEA00}
th.ua,section.tight th.ua{background:#000000;color:#FFEA00}
.brand.ua,.card.fill-ua,section.tight .col .card.ua{background:#FFEA00;color:#111111;border-bottom-color:#000000}
.card.ua,section.tight .col .card.ua{border-top-color:#000000}
.ua-n{background:#FFEA00;padding:0 6px;border-radius:4px}
.pill.ua-pill{background:#FFEA00;color:#111111}
body{margin:0;background:#edf1f2}
section{width:1920px;height:1080px;box-sizing:border-box;position:relative;overflow:hidden;margin:0 0 32px}
@page{size:1920px 1080px;margin:0}
@media print{*{-webkit-print-color-adjust:exact;print-color-adjust:exact}html body{zoom:1!important;background:#fff}section{margin:0;break-after:page}}`;
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const sinal=(v,d=0)=>(v>0?'+':v<0?'−':'')+nf(Math.abs(v),d);
const varia=v=>Number.isFinite(v)?sinal(Math.round(v*100))+'%':'';
const tabela=(cab,linhas,ua)=>`<table><tr>${cab.map(c=>`<th${ua?' class="ua"':''}>${c}</th>`).join('')}</tr>${linhas.map(l=>`<tr>${l.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;

function grafico(m){
  const ua=m.nome==='Uniasselvi',cor=ua?'#111111':m.b.cor,linha=ua?'#C9B500':m.b.c2,V=m.S.filter(s=>!s.futura);
  const P=V.map(s=>({real:s.ac,esp:s.acE,data:br(s.parcial?R.ref:s.fim)}));
  if(m.restam)P.push({proj:m.proj,esp:m.c.meta,data:br(dias().at(-1))});
  const top=Math.max(m.c.meta,m.proj,...V.map(s=>s.ac),1)*1.077,y=v=>Math.round(270-v/top*240),x=i=>Math.round(P.length>1?60+i*688/(P.length-1):404);
  const rot=(i,t,txt,st)=>`<p class="lb" style="position:absolute;left:${x(i)-60}px;top:${t}px;width:120px;text-align:center;${st}">${txt}</p>`;
  return`<div style="position:relative;width:808px;height:310px"><svg width="808" height="310" viewBox="0 0 808 310" style="position:absolute;left:0;top:0"><line x1="0" y1="270" x2="808" y2="270" stroke="#D5D9E2" stroke-width="2"/>${P.map((p,i)=>p.proj===undefined?`<rect x="${x(i)-44}" y="${y(p.real)}" width="88" height="${270-y(p.real)}" rx="6" fill="${cor}"/>`:`<rect x="${x(i)-43}" y="${y(p.proj)}" width="86" height="${270-y(p.proj)}" rx="6" fill="none" stroke="${cor}" stroke-width="3" stroke-dasharray="8 6"/>`).join('')}<polyline points="${P.map((p,i)=>x(i)+','+y(p.esp)).join(' ')}" fill="none" stroke="${linha}" stroke-width="5"/>${P.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.esp)}" r="7" fill="#FFFFFF" stroke="${linha}" stroke-width="4"/>`).join('')}</svg>${P.map((p,i)=>
    rot(i,y(p.esp)-44,`<span class="pill${ua?' ua-pill':''}"${ua?'':` style="background:${linha}"`}>${nf(p.esp)}</span>`,'color:#FFFFFF')+
    (p.proj===undefined?rot(i,240,nf(p.real),'color:#FFFFFF;font-weight:700'):rot(i,240,'≈ '+nf(p.proj),'color:#14213D;font-weight:600'))+
    rot(i,278,p.data,'color:#4A5568')).join('')}</div>`;
}
// por que caiu/subiu: últimas duas semanas cheias (efeito conversas pela conversão anterior; efeito conversão pelas conversas atuais)
function variacao(m){
  const[a,b]=m.S.filter(s=>!s.futura&&!s.parcial).slice(-2),uc=m.b.sede==='portal';
  if(!b)return'<p>Ainda não há duas semanas completas no mês.</p>';
  const d=b.t-a.t,ef=(b.conv-a.conv)*a.taxa,ec=(b.taxa-a.taxa)*b.conv,dc=b.conv/a.conv-1;
  return tabela([`Por que ${d<0?'caiu':'subiu'} na última semana`,'Matrículas'],[[`Variação total (${nf(a.t)} → ${nf(b.t)})`,`<b>${sinal(d)}</b>`],
    [`${dc<0?'Menos':'Mais'} conversas${uc?' na sede':''} (${varia(dc)})`,Number.isFinite(ef)?sinal(Math.round(ef)):'–'],
    [`Conversão${uc?' da sede':''} (${pct(a.taxa,uc?2:1)} → ${pct(b.taxa,uc?2:1)})`,Number.isFinite(ec)?sinal(Math.round(ec)):'–'],
    ...(uc?[[`HAG (${nf(a.hag)} → ${nf(b.hag)}), sem conversas na base`,sinal(b.hag-a.hag)]]:[])],!uc);
}
const pct=(v,d=1)=>Number.isFinite(v)?nf(v*100,d)+'%':'–';

function slides(){
  calcula();
  const[uc,ua]=R.M,T=doc.textos||{},nMes=MESES[+mes.slice(5)-1],Mes=nMes[0].toUpperCase()+nMes.slice(1),ate=br(R.ref);
  const marcas=t=>t.replace(/UniCesumar/g,'<span class="uc-n">UniCesumar</span>').replace(/Uniasselvi/g,'<span class="ua-n">Uniasselvi</span>');
  const V={pct:pct(R.t/R.meta,0),data:ate,mes:nMes,Mes,ucEsp:pct(uc.t/uc.esp,0),uaEsp:pct(ua.t/ua.esp,0),ucPct:pct(uc.t/uc.c.meta,0),uaPct:pct(ua.t/ua.c.meta,0)};
  const txt=(k,padrao)=>marcas(h(T[k]||padrao).replace(/\{(\w+)\}/g,(a,v)=>V[v]??a));
  const card=(t,n,s,cls='')=>`<div class="card ${cls}"><h3>${t}</h3><p class="num">${n}</p><p>${s}</p></div>`;
  const linhaTxt=(r,k)=>`<tr><td><b>${r}</b></td><td>${h(uc.c[k])||'–'}</td><td>${h(ua.c[k])||'–'}</td></tr>`;
  const marca=m=>`<div class="brand ${m===uc?'uc':'ua'}"><h3>${m.nome}</h3>${[['Acumulado','proc',R.proc],[Mes,'t',R.t],['Conversas','convs',R.convs]].map(([r,k,tot])=>`<div class="kpi"><p>${r}</p><p class="num">${nf(m[k])}</p><p>${pct(m[k]/tot)} da Vitru</p></div>`).join('')}</div>`;
  const coluna=m=>{
    const u=m===ua,th=u?' class="ua"':'',ant=m.c.anoAnt;
    return`<div class="col">${tabela([m.nome,'Resultado'],[['Matrículas no processo',`${nf(m.proc)} (${pct(m.proc/m.c.procMeta)} de ${nf(m.c.procMeta)})`],[`Matrículas em ${nMes}`,`<b>${nf(m.t)}</b>`],['Sede · HAG',`${nf(m.sede)} · ${nf(m.hag)}`],['Conversas atendidas',nf(m.convs)],[u?'Conversão':'Conversão da sede',pct(m.taxa,2)],['Parte do resultado Vitru no mês',pct(m.t/R.t)],[`Gap de ${nMes}`,`<b>${nf(m.gap)}</b>`]],u)}${ant?`<p>Contra ${nMes} de ${+mes.slice(0,4)-1}: ${sinal((m.t/ant-1)*100,1)}% (${nf(ant)} → ${nf(m.t)}).</p>`:''}</div>`};
  const semana=m=>{
    const u=m===ua,L=m.S.filter(s=>!s.futura);let ant=null;
    const linhas=L.map(s=>{const l=[s.parcial?(br(s.ini)===br(R.ref)?s.ini.slice(8):s.ini.slice(8)+'–'+R.ref.slice(8))+'*':s.ini.slice(8)+'–'+s.fim.slice(8),nf(s.meta),nf(s.t),s.parcial?'':varia(s.wow),nf(s.conv),s.parcial||!ant?'':varia(s.conv/ant-1),pct(s.taxa,u?1:2)];ant=s.conv;return l});
    return`<div class="col" style="gap:12px"><h3 class="${u?'ua':'uc'}">${m.nome} (${u?'segunda a domingo':'terça a segunda'})</h3>${grafico(m)}${tabela(['Semana','Meta','Real','Var.','Conversas','Var.','Conv.'],linhas,u)}</div>`};
  const diag=m=>{
    const u=m===ua,cl=u?'ua':'';
    return`<div class="col" style="gap:14px"><h3 class="${u?'ua':'uc'}">${m.nome}: ${h(m.c.sub)||'diagnóstico'}</h3>${variacao(m)}<div class="row" style="gap:16px"><div class="card ${cl}"><p>Gap de ${nMes}</p><p class="num">${nf(m.gap)}</p><p>≈ ${nf(m.nec/1000,1)} mil conv.</p></div><div class="card ${cl}"><p>Fecha em</p><p class="num">≈ ${nf(m.proj)}</p><p>${pct(m.proj/m.c.meta,0)} de ${nf(m.c.meta)}</p></div><div class="card ${cl}"><p>${h(m.c.janRot)||'Próximo mês'}</p><p class="num">${h(m.c.jan)||'–'}</p><p>${h(m.c.janSub)}</p></div></div>${tabela(['Ação proposta','Alvo'],String(m.c.acoes||'').split('\n').filter(l=>l.trim()).map(l=>{const[a,...b]=l.split('|');return[h(a.trim()),h(b.join('|').trim())]}),u)}</div>`};
  return[
  `<section class="dark"><p class="eyebrow">Vitru · Contact Sales · Sede + HAG</p><h1>${txt('capa','Resultados de {mes} e plano de recuperação')}</h1></section>`,
  `<section><h2>${txt('leitura','{Mes} está em {pct} da meta')}</h2><div class="row">${card('Vitru em '+nMes,nf(R.t),`${pct(R.t/R.meta)} de ${nf(R.meta)} · faltam ${nf(Math.max(R.meta-R.t,0))}`)}${R.M.map(m=>card(m.nome,pct(m.t/m.c.meta),`${nf(m.t)} de ${nf(m.c.meta)} · faltam ${nf(m.gap)}`,m===uc?'fill-uc':'fill-ua')).join('')}${card('Tendência de fechamento','≈ '+nf(Math.round(R.proj/10)*10),`cerca de ${pct(R.proj/R.meta,0)} da meta`)}</div><table><tr><th></th><th>UniCesumar</th><th class="ua">Uniasselvi</th></tr>${linhaTxt('Destaque','destaque')}${linhaTxt('Ofensor','ofensor')}${linhaTxt('Oportunidade','oportunidade')}${linhaTxt('Ação principal','principal')}</table><p class="foot">Parcial em ${ate}. Tendência é estimativa: realizado mais os dias restantes no ritmo das últimas semanas.</p></section>`,
  `<section><p class="eyebrow">Visão consolidada · Vitru Contact Sales</p><h2>${txt('vitru','Resultado consolidado de {mes}')}</h2><div class="row">${card('Acumulado no processo',nf(R.proc),'matrículas até '+ate)}${card(Mes,nf(R.t),'matrículas, sede + HAG')}${card('Conversas em '+nMes,nf(R.convs),'ativas e receptivas')}${card('Conversão',pct(R.taxa,2),`${nf(R.taxa*R.convs)} ÷ ${nf(R.convs)} (ver nota)`)}</div><div class="row">${marca(uc)}${marca(ua)}</div><p class="foot">${txt('notaVitru','Conversão: UniCesumar só sede.')}</p></section>`,
  `<section><p class="eyebrow">Visão por bandeira</p><h2>${txt('bandeiras','UniCesumar em {ucPct} e Uniasselvi em {uaPct} da meta')}</h2><div class="row">${coluna(uc)}${coluna(ua)}</div><p class="foot">${txt('notaBandeiras','{Mes} até {data}. Conversões não são comparáveis entre bandeiras: bases e regras diferentes.')}</p></section>`,
  `<section class="tight"><p class="eyebrow">Evolução semanal · ${nMes} · matrículas acumuladas, sede + HAG</p><h2>${txt('semanas','UniCesumar em {ucEsp} e Uniasselvi em {uaEsp} do esperado até {data}')}</h2><p class="leg"><b>Barras:</b> onde estamos (acumulado) · <b>Linha:</b> esperado (meta acumulada) · <b>Barra vazada:</b> projeção</p><div class="row" style="gap:48px">${semana(uc)}${semana(ua)}</div><p class="foot">${txt('notaSemanas','* Parcial. UniCesumar: conversas e conversão só da sede.')}</p></section>`,
  `<section class="tight"><p class="eyebrow">Diagnóstico e plano de ação</p><h2>${txt('plano','Diagnóstico e plano de ação')}</h2><div class="row" style="gap:48px">${diag(uc)}${diag(ua)}</div><p class="foot">${txt('notaPlano','Projeções e alvos são estimativas a validar.')}</p></section>`].join('');
}

const quadro=()=>$('#pv-saida iframe');
function ajusta(){const f=quadro();if(!f?.contentDocument?.body||!f.clientWidth)return;const b=f.contentDocument.body;b.style.zoom=f.clientWidth/1920;f.style.height=f.clientWidth/1920*(b.querySelectorAll('section').length*1112)+'px'}
// apresentação num iframe: o CSS dela não se mistura com o do portal e o PDF imprime só as páginas
function painel(){
  let f=quadro();
  if(!f){$('#pv-saida').innerHTML='<iframe title="Apresentação para a VP" style="width:100%;border:0;margin-top:20px"></iframe>';f=quadro();new ResizeObserver(ajusta).observe(f)}
  f.onload=ajusta;
  f.srcdoc=`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Contact Sales ${mes} VP</title><link rel="stylesheet" crossorigin="anonymous" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap"><style>${DECK}</style></head><body>${slides()}</body></html>`;
}

const NUM=['meta', 'procMeta', 'procBase', 'anoAnt', 'proj'],MARCA=['folgas', 'destaque', 'ofensor', 'oportunidade', 'principal', 'sub', 'jan', 'janRot', 'janSub', 'acoes'],PAG=['capa', 'leitura', 'vitru', 'bandeiras', 'semanas', 'plano', 'notaVitru', 'notaBandeiras', 'notaSemanas', 'notaPlano'];
const campo=(id,rot,extra='')=>`<label>${rot}<input id="${id}" type="number" min="0" step="1" inputmode="numeric" ${extra}></label>`;
function formulario(){
  const d=$('#pv-dia').value;
  for(const[nome,b]of Object.entries(B)){
    const c=cfg(nome),x=c.lanc[d]||{},v=(k,s)=>$(`#pv-${nome}-${k}`).value=s??'';
    v('sede',b.sede==='portal'?sp[d]||0:x.sede);v('hag',x.hag);v('conv',x.conv);
    for(const k of[...NUM,...MARCA])v(k,c[k]||'');
  }
  for(const k of PAG)$('#pv-t-'+k).value=doc.textos?.[k]||'';
}
function lerCampos(alvo,d){
  for(const[nome,b]of Object.entries(B)){
    const c=(alvo.marcas[nome]??={lanc:{}}),val=k=>$(`#pv-${nome}-${k}`).value,num=k=>Math.max(0,Math.round(Number(val(k))||0));
    for(const k of NUM)c[k]=num(k);
    for(const k of MARCA)c[k]=val(k).slice(0,2000);
    const x={};for(const k of b.sede==='portal'?['hag','conv']:['sede','hag','conv'])if(val(k)!=='')x[k]=num(k);
    if(Object.keys(x).length)c.lanc[d]=x;else delete c.lanc[d];
  }
  alvo.textos=Object.fromEntries(PAG.map(k=>[k,$('#pv-t-'+k).value.slice(0,500)]));
}
const aviso=(t,er)=>{const m=$('#pv-msg');m.textContent=t;m.className='msg '+(er?'er':'ok');m.hidden=!t};

async function abrir(){
  aviso('');$('#pv-saida').textContent='Carregando…';
  try{
    [doc,sp]=await Promise.all([io.load(mes).then(d=>d||{marcas:{}}),io.sede(mes)]);
    const ds=dias();$('#pv-dia').min=ds[0];$('#pv-dia').max=ds.at(-1);$('#pv-dia').value=hoje<ds[0]?ds[0]:hoje>ds.at(-1)?ds.at(-1):hoje;
    formulario();painel();$('#pv-salvar').disabled=false;
  }catch(e){console.warn('painel vp',e);$('#pv-saida').textContent='';$('#pv-salvar').disabled=true;aviso('Painel indisponível: confira se a tabela painel_vp foi criada no Supabase.',1)}
}
async function salvar(){
  const d=$('#pv-dia').value;if(!d.startsWith(mes))return aviso('Escolha um dia do mês selecionado.',1);
  try{
    // relê antes de gravar para não apagar o que outro gestor lançou em outro dia
    const atual=await io.load(mes)||{marcas:{}};lerCampos(atual,d);await io.save(mes,atual);
    doc=atual;painel();aviso('Salvo: '+br(d)+'.');
  }catch(e){console.warn(e);aviso('Não salvou. Tente de novo.',1)}
}

// PowerPoint: cada página vira uma imagem, idêntica à tela e ao PDF
const lib=(w,nome,src)=>w[nome]?Promise.resolve():new Promise((ok,er)=>{const s=w.document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>er(Error('PowerPoint indisponível sem internet'));w.document.head.append(s)});
async function apresentacao(){
  const w=quadro().contentWindow,b=w.document.body,zoom=b.style.zoom;
  await lib(window,'PptxGenJS','https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js');
  await lib(w,'htmlToImage','https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js');
  const p=new PptxGenJS();p.layout='LAYOUT_WIDE';b.style.zoom=1;
  try{
    await w.document.fonts.ready;
    for(const s of b.querySelectorAll('section'))p.addSlide().addImage({data:await w.htmlToImage.toPng(s,{width:1920,height:1080,style:{margin:0}}),x:0,y:0,w:13.333,h:7.5});
  }finally{b.style.zoom=zoom}
  await p.writeFile({fileName:`Contact Sales ${mes} VP.pptx`});
}

el.id='painel-vp';
el.innerHTML=`<style>
#painel-vp{margin-top:28px;font-size:16px}
#painel-vp label{font-size:15px;margin:0}#painel-vp input,#painel-vp textarea{font-size:18px;margin-top:4px}
#painel-vp button{font-size:17px;padding:13px 22px}#painel-vp summary{font-size:16px;font-weight:600;cursor:pointer;padding:10px 0}
#painel-vp h4{margin:14px 0 4px;font-size:16px;color:var(--ink)}
.pv-form{background:var(--surf);border:1px solid var(--line);border-radius:var(--r);padding:18px}
.pv-campos{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.pv-largos{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;margin-top:10px}
.pv-tit{font-size:18px!important;text-transform:none!important;letter-spacing:0!important;color:var(--ink)!important;margin:0 0 12px!important}
.pv-botoes{display:flex;gap:12px;flex-wrap:wrap;margin-top:14px}
</style>
<div class="pv-form">
  <h2 class="pv-tit">Atualização diária · resultados para a VP</h2>
  <div class="pv-campos"><label>Mês<input id="pv-mes" type="month" value="${mes}"></label><label>Dia do lançamento<input id="pv-dia" type="date"></label></div>
  ${Object.entries(B).map(([n,b])=>`<h4>${n}</h4><div class="pv-campos">${campo(`pv-${n}-sede`,'Sede (matrículas)',b.sede==='portal'?'readonly title="Vem do portal"':'')}${campo(`pv-${n}-hag`,'HAG (matrículas)')}${campo(`pv-${n}-conv`,'Conversas do dia')}</div>`).join('')}
  <details><summary>Metas e textos da apresentação</summary>
  ${Object.keys(B).map(n=>{const t=(k,r)=>`<label>${r}<input id="pv-${n}-${k}" maxlength="300"></label>`;return`<h4>${n}</h4><div class="pv-campos">${campo(`pv-${n}-meta`,'Meta do mês')}${campo(`pv-${n}-procMeta`,'Meta do processo')}${campo(`pv-${n}-procBase`,'Processo antes do mês')}${campo(`pv-${n}-anoAnt`,'Mesmo mês, ano anterior')}${campo(`pv-${n}-proj`,'Projeção (vazio = automática)')}${t('folgas','Dias sem meta')}</div>
  <div class="pv-largos">${t('destaque','Destaque')}${t('ofensor','Ofensor')}${t('oportunidade','Oportunidade')}${t('principal','Ação principal')}${t('sub','Título do diagnóstico')}${t('janRot','Próximo mês: rótulo')}${t('jan','Próximo mês: número')}${t('janSub','Próximo mês: detalhe')}<label>Ações (uma por linha: ação | alvo)<textarea id="pv-${n}-acoes" rows="4" maxlength="2000"></textarea></label></div>`}).join('')}
  <h4>Títulos e notas das páginas (vazio = automático; aceita {Mes}, {mes}, {pct}, {data}, {ucPct}, {uaPct}, {ucEsp}, {uaEsp})</h4>
  <div class="pv-largos">${[['capa','Capa'],['leitura','Leitura executiva'],['vitru','Vitru'],['bandeiras','Bandeiras'],['semanas','Semanas'],['plano','Plano'],['notaVitru','Nota: Vitru'],['notaBandeiras','Nota: Bandeiras'],['notaSemanas','Nota: Semanas'],['notaPlano','Nota: Plano']].map(([k,r])=>`<label>${r}<textarea id="pv-t-${k}" rows="2" maxlength="500"></textarea></label>`).join('')}</div>
  </details>
  <div class="pv-botoes"><button id="pv-salvar">Salvar</button><button id="pv-pdf" class="sec">Baixar PDF</button><button id="pv-ppt" class="sec">Baixar PowerPoint</button></div>
</div>
<div id="pv-msg" class="msg" role="status" hidden></div>
<div id="pv-saida"></div>`;
$('#pv-mes').onchange=e=>{if(e.target.value){mes=e.target.value;abrir()}};
$('#pv-dia').onchange=formulario;
$('#pv-salvar').onclick=salvar;
$('#pv-pdf').onclick=()=>{const w=quadro()?.contentWindow;if(w){w.focus();w.print()}};
$('#pv-ppt').onclick=async e=>{e.target.disabled=true;try{await apresentacao()}catch(x){aviso(x.message,1)}e.target.disabled=false};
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
