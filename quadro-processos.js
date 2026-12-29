/* Vários processos por bandeira na aba "Necessário": cada processo = cópia dos campos digitáveis (datas, meta, ticket, consultores, feriados...).
   Grava em quadro_processos (RLS: admin e gerente). window.QP_STORE permite demonstrar sem banco. */
// aceita "596.08" (valor de input number) e "1.234,56" (texto em pt-BR)
function qpNum(x){const t=String(x??'');return +(t.includes(',')?t.replace(/\./g,'').replace(',','.'):t)||0}
// vendas que ficam sem cobertura quando há menos consultores que o planejado, mantida a média planejada
function qpPerda(meta,plan,real){return plan>real?meta*(plan-real)/plan:0}
// dias trabalhados: segunda a sexta (ou a sábado), menos os feriados da bandeira (mesma regra do quadro)
function qpUteis(ini,fim,feriados,sab){
  const f=new Set(feriados.split(/[\s,;]+/)),l=[];
  if(ini&&fim)for(let t=Date.parse(ini);t<=Date.parse(fim);t+=864e5){const d=new Date(t),w=d.getUTCDay(),iso=d.toISOString().slice(0,10);if(w&&w<(sab?7:6)&&!f.has(iso))l.push(iso)}
  return l;
}
function qpDias(...a){return qpUteis(...a).length}
// marcos configuráveis, gravados como "30;60=2027-01-20;100" (percentual e, opcional, data ajustada). Só números e datas ISO passam
function qpCfg(cfg){
  const m=new Map();
  for(const s of String(cfg||'').split(';')){const r=s.match(/^(\d{1,3})(?:=(\d{4}-\d\d-\d\d))?$/);if(r&&+r[1]>=1&&+r[1]<=100)m.set(+r[1],r[2]||'')}
  return m.size?[...m].sort((x,y)=>x[0]-y[0]).slice(0,8):[[30,''],[60,''],[100,'']];
}
// venda acumulada por marco; data automática = ritmo igual por dia trabalhado; metas = [EAD, Terceiro, Presencial]
function qpMarcos(ini,fim,feriados,metas,band,cfg,eq){
  const sx=qpUteis(ini,fim,feriados),sb=qpUteis(ini,fim,feriados,true);
  if(!sx.length)return '';
  const br=d=>d.split('-').reverse().join('/'),n0=x=>x.toLocaleString('pt-BR'),ritmo=(t,d)=>d?n0(Math.ceil(t/d)):'-';
  const [cor,letra]=band==='Uniasselvi'?['#ffea00','#000']:['#124e78','#fff'],lista=qpCfg(cfg);
  // Terceiro fica fora da bonificação: só entra com a marca "+t" (caixa "Incluir Terceiro")
  const terc=String(cfg||'').includes('+t'),etapas=['EAD','Terceiro','Presencial'],usa=i=>terc||i!==1,hoje=new Date().toLocaleDateString('sv-SE');
  const porCons=[],cards=lista.map(([p,data])=>{
    const manual=data>=ini&&data<=fim,n=l=>manual?l.filter(d=>d<=data).length:Math.ceil(l.length*p/100);
    const a=n(sx),b=n(sb),ate=manual?data:sx[a-1],ateSab=manual?data:sb[b-1],v=metas.map((m,i)=>usa(i)?Math.round(m*p/100):0),tot=v[0]+v[1]+v[2];
    const selo=ate<hoje?' <span class="badge bg-danger align-middle" style="font-size:.75rem">Vencido</span>':'';
    if(eq)porCons.push(qpCardConsultor(p,ate,v,eq.map((x,i)=>usa(i)?x:[0,0]),a,b,cor,letra,ini,fim,manual,etapas.map((t,i)=>[t,i]).filter(([,i])=>usa(i)),selo));
    return `<div class="rounded-3 shadow-sm overflow-hidden bg-white" style="border:2px solid ${cor}">
      <div class="d-flex justify-content-between align-items-center gap-2 px-3 py-2" style="background:${cor};color:${letra}"><span class="fs-2 fw-bold">${p}%${selo}</span><label class="small text-end" style="color:inherit">vender até<input type="date" class="form-control form-control-sm fw-bold qp-mdata" data-p="${p}" value="${ate}" min="${ini}" max="${fim}"></label></div>
      <div class="p-3"><div class="fs-2 fw-bold lh-1">${n0(tot)}</div><div class="small text-muted mb-2">vendas acumuladas${manual?` · data ajustada <button type="button" class="btn btn-link btn-sm p-0 align-baseline qp-auto" data-p="${p}">voltar à automática</button>`:''}</div>
      ${etapas.map((t,i)=>usa(i)?`<div class="d-flex justify-content-between border-top py-1"><span>${t}</span><b>${n0(v[i])}</b></div>`:'').join('')}
      <div class="small bg-light rounded p-2 mt-2">${n0(tot)} vendas ÷ ${a} dias (seg–sex) = <b>${ritmo(tot,a)} por dia</b><span class="d-block text-muted">com sábado: ${b} dias, ${ritmo(tot,b)} por dia, até ${br(ateSab)}</span></div></div></div>`;
  });
  const atalho=t=>`<button type="button" class="btn btn-sm btn-outline-secondary qp-atalho" data-v="${t}">${t.replace(/;/g,' · ')}%</button>`;
  return `<div class="d-flex flex-wrap gap-2 align-items-center mt-3 mb-2"><h6 class="fw-bold mb-0 me-2">Marcos do processo (vendas acumuladas)</h6>${atalho('30;60;100')}${atalho('25;50;75;100')}<label class="small d-flex align-items-center gap-1">Percentuais<input class="form-control form-control-sm qp-pct" value="${lista.map(x=>x[0]).join(', ')}" style="width:11rem"></label><label class="small d-flex align-items-center gap-1"><input type="checkbox" class="form-check-input mt-0 qp-terc"${terc?' checked':''}>Incluir Terceiro</label></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px">${cards.join('')}</div>`+(eq?`<h6 class="fw-bold mt-3">Marcos por consultor (vendas acumuladas de cada um)</h6><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px">${porCons.join('')}</div>`:'');
}
// quanto cada consultor precisa vender até o marco; eq = [[planejado, real]] de EAD, Terceiro e Presencial
function qpCardConsultor(p,ate,v,eq,a,b,cor,letra,ini,fim,manual,etapas,selo){
  const soma=l=>l.reduce((t,x)=>t+x,0),tot=soma(v),pl=soma(eq.map(x=>x[0])),re=soma(eq.map(x=>x[1]));
  const cada=(x,n)=>n?Math.ceil(x/n).toLocaleString('pt-BR'):'-',dia=(n,d)=>n&&d?(tot/n/d).toLocaleString('pt-BR',{maximumFractionDigits:1}):'-';
  const linha=(t,x,y,c='')=>`<div class="d-flex border-top py-1 ${c}"><span class="flex-fill">${t}</span><span class="text-end" style="width:5.5rem">${x}</span><b class="text-end" style="width:4rem">${y}</b></div>`;
  return `<div class="rounded-3 shadow-sm overflow-hidden bg-white" style="border:2px solid ${cor}">
    <div class="d-flex justify-content-between align-items-center px-3 py-2" style="background:${cor};color:${letra}"><span class="fs-2 fw-bold">${p}%${selo}</span><label class="small text-end" style="color:inherit">até<input type="date" class="form-control form-control-sm fw-bold qp-mdata" data-p="${p}" value="${ate}" min="${ini}" max="${fim}"></label></div>
    <div class="p-3"><div class="fw-bold lh-1" style="font-size:3.2rem">${dia(re,a)}</div><div class="fw-bold">vendas por dia, por consultor</div><div class="small text-muted mb-2">${cada(tot,re)} vendas de cada um até a data, com os ${re} atuais${manual?` · data ajustada <button type="button" class="btn btn-link btn-sm p-0 align-baseline qp-auto" data-p="${p}">voltar à automática</button>`:''}</div>
    ${linha('Etapa','Planejado','Real','small text-muted')}${etapas.map(([t,i])=>linha(t,cada(v[i],eq[i][0]),cada(v[i],eq[i][1]))).join('')}${linha('Média geral',cada(tot,pl),cada(tot,re),'fw-bold')}
    <div class="small bg-light rounded p-2 mt-2">Por dia (seg–sex): <b>${dia(re,a)} real</b> · ${dia(pl,a)} planejado<span class="d-block text-muted">com sábado: ${dia(re,b)} real · ${dia(pl,b)} planejado</span></div></div></div>`;
}
// domingo de Páscoa (algoritmo de Meeus/Butcher)
function qpPascoa(y){const a=y%19,b=Math.floor(y/100),c=y%100,h=(19*a+b-(b>>2)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30,l=(32+2*(b%4)+2*(c>>2)-h-c%4)%7,m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114;return Date.UTC(y,Math.floor(n/31)-1,n%31+1)}
// feriados nacionais e de Maringá. Aniversário (Lei 5.719/2002): 2ª segunda de maio, salvo se 10/05 for domingo
function qpFeriados(y){
  const iso=t=>new Date(t).toISOString().slice(0,10),p=qpPascoa(y),mai=new Date(Date.UTC(y,4,1)).getUTCDay();
  const aniv=new Date(Date.UTC(y,4,10)).getUTCDay()?Date.UTC(y,4,1+(8-mai)%7+7):Date.UTC(y,4,10);
  const f=Object.fromEntries([['01-01','Confraternização'],['04-21','Tiradentes'],['05-01','Trabalho'],['08-15','N. Sra. da Glória (Maringá)'],['09-07','Independência'],['10-12','N. Sra. Aparecida'],['11-02','Finados'],['11-15','República'],['11-20','Consciência Negra'],['12-25','Natal']].map(([d,n])=>[`${y}-${d}`,n]));
  f[iso(p-2*864e5)]='Sexta-feira Santa';f[iso(p+60*864e5)]='Corpus Christi (Maringá)';f[iso(aniv)]='Aniversário de Maringá';
  return f;
}
// calendário por bandeira: os feriados continuam gravados no campo de texto do quadro (escondido), que alimenta as contas
function qpCalendario(q,col){
  const txt=col.querySelector('textarea.sim-in');if(!txt)return;
  (txt.closest('.card')||txt.parentElement).classList.add('d-none');
  const periodo=()=>['ini','fim'].map(k=>col.querySelector(`.sim-in[data-i="0"][data-k="${k}"]`)?.value||'');
  const marcados=()=>new Set(txt.value.split(/[\s,;]+/).filter(Boolean));
  const gravar=s=>{txt.value=[...s].sort().join('\n');txt.dispatchEvent(new Event('input',{bubbles:true}))};
  const oficiais=(ini,fim)=>{const o={};for(let y=+ini.slice(0,4);y<=+fim.slice(0,4);y++)Object.assign(o,qpFeriados(y));return o};
  const cal=document.createElement('details');cal.className='qp-cal mt-3';cal.open=true;
  cal.innerHTML=`<summary class="fw-bold fs-5">Calendário e dias úteis</summary><style>.qp-meses{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}.qp-mes{border:1px solid #dde3ea;border-radius:12px;padding:10px;background:#fff}.qp-sem{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}.qp-nm::first-letter{text-transform:uppercase}.qp-d{border:0;border-radius:6px;background:#198754;color:#fff;font-weight:700;font-size:.85rem;padding:4px 0}.qp-d.sab{background:#9ec5fe;color:#052c65}.qp-d.dom{background:#e9ecef;color:#495057}.qp-d.of{background:#dc3545;color:#fff}.qp-d.man{background:#ffc107;color:#000}.qp-d.fora{opacity:.3}</style>
    <div class="d-flex flex-wrap gap-3 align-items-center my-2"><select class="form-select form-select-sm w-auto" aria-label="Período do calendário"><option value="">Período do processo</option><option>2026</option><option>2027</option><option>2028</option></select><b class="qp-res"></b>
    <span class="small text-muted">Verde: dia útil · Azul: sábado · Cinza: domingo · Vermelho: feriado · Amarelo: folga marcada por você (clique ou arraste nos dias)</span></div><div class="qp-meses"></div>`;
  q.querySelector('.qp-geral').parentElement.after(cal);
  const sel=cal.querySelector('select'),grade=cal.querySelector('.qp-meses'),res=cal.querySelector('.qp-res');
  const pintar=()=>{
    const [pi,pf]=periodo(),[ini,fim]=sel.value?[sel.value+'-01-01',sel.value+'-12-31']:[pi,pf];
    if(!ini||!fim||ini>fim){grade.textContent='Informe a data inicial e a final.';res.textContent='';return}
    const of=oficiais(ini,fim),man=marcados(),todos=[...man,...Object.keys(of)].join(' ');
    const meses=[];
    for(let d=new Date(ini.slice(0,7)+'-01');d.toISOString().slice(0,7)<=fim.slice(0,7);d.setUTCMonth(d.getUTCMonth()+1)){
      const y=d.getUTCFullYear(),m=d.getUTCMonth(),ult=new Date(Date.UTC(y,m+1,0)).getUTCDate(),mm=d.toISOString().slice(0,8);
      let h='<span></span>'.repeat(d.getUTCDay());
      for(let k=1;k<=ult;k++){const iso=mm+String(k).padStart(2,'0'),w=new Date(iso).getUTCDay();
        h+=`<button type="button" class="qp-d${w===6?' sab':w?'':' dom'}${of[iso]?' of':man.has(iso)?' man':''}${iso<ini||iso>fim?' fora':''}" data-d="${iso}" title="${of[iso]||''}" aria-pressed="${!!(of[iso]||man.has(iso))}">${k}</button>`}
      const a=mm+'01'>ini?mm+'01':ini,z=mm+ult<fim?mm+ult:fim;
      meses.push(`<div class="qp-mes"><div class="fw-bold qp-nm">${d.toLocaleDateString('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'})}</div><div class="qp-sem small text-muted">${[...'DSTQQSS'].map(x=>`<span>${x}</span>`).join('')}</div><div class="qp-sem">${h}</div><div class="small mt-1"><b>${qpDias(a,z,todos)}</b> dias seg–sex · <b>${qpDias(a,z,todos,true)}</b> com sábado</div></div>`);
    }
    grade.innerHTML=meses.join('');
    res.textContent=`${qpDias(ini,fim,todos)} dias seg–sex · ${qpDias(ini,fim,todos,true)} com sábado`;
  };
  // feriados oficiais do período entram sozinhos nas contas do quadro
  const completar=()=>{const [i,f]=periodo();if(!i||!f||i>f)return;const s=marcados(),n=s.size;Object.keys(oficiais(i,f)).filter(d=>d>=i&&d<=f).forEach(d=>s.add(d));if(s.size>n)gravar(s)};
  sel.onchange=pintar;
  col.addEventListener('input',e=>{if(e.target.matches('.sim-in')){completar();pintar()}});
  qpSelecao(cal,col);
  completar();pintar();
}
// clicar e arrastar no calendário: conta os dias do intervalo; nada muda até escolher uma ação
function qpSelecao(cal,col){
  const grade=cal.querySelector('.qp-meses'),txt=col.querySelector('textarea.sim-in');
  grade.insertAdjacentHTML('beforebegin','<style>.qp-meses .qp-d{user-select:none;touch-action:none}.qp-meses .qp-d.marc{outline:3px solid #fd7e14;outline-offset:-1px}</style>');
  // barra depois do calendário: se ficasse antes, empurraria os dias no meio do arraste
  grade.insertAdjacentHTML('afterend','<div class="qp-barra d-none alert alert-warning py-2 mt-2 position-sticky bottom-0 d-flex flex-wrap gap-2 align-items-center"><b role="status"></b><button type="button" class="btn btn-sm btn-primary">Usar como período do processo</button><button type="button" class="btn btn-sm btn-warning">Marcar / desmarcar folga</button><button type="button" class="btn btn-sm btn-outline-secondary">Limpar</button></div>');
  const barra=cal.querySelector('.qp-barra'),res=barra.querySelector('b'),[usar,folga,limpar]=barra.querySelectorAll('button');
  let a='',z='',arrastando=false;
  const faixa=()=>[a,z].sort(),dias=()=>{const [i,f]=faixa();return[...grade.querySelectorAll('.qp-d')].filter(b=>b.dataset.d>=i&&b.dataset.d<=f)};
  const br=d=>d.split('-').reverse().join('/'),dia=e=>e.target.closest('.qp-d')?.dataset.d;
  const pintar=()=>{
    grade.querySelectorAll('.marc').forEach(b=>b.classList.remove('marc'));
    barra.classList.toggle('d-none',!a);if(!a)return;
    const l=dias(),uteis=l.filter(b=>!b.matches('.dom,.of,.man')),ss=uteis.filter(b=>!b.matches('.sab'));
    l.forEach(b=>b.classList.add('marc'));
    res.textContent=`${br(faixa()[0])} a ${br(faixa()[1])}: ${ss.length} dias seg–sex · ${uteis.length} com sábado`;
  };
  const escolher=(d,estender)=>{if(!d)return;if(!estender||!a)a=d;z=d;pintar()};
  grade.onpointerdown=e=>{if(!dia(e))return;e.preventDefault();e.target.releasePointerCapture?.(e.pointerId);arrastando=true;escolher(dia(e),e.shiftKey)};
  grade.onpointerover=e=>{if(arrastando)escolher(dia(e),true)};
  addEventListener('pointerup',()=>arrastando=false);addEventListener('pointercancel',()=>arrastando=false);
  grade.onclick=e=>{if(!e.detail)escolher(dia(e),e.shiftKey)}; // teclado: Enter escolhe, Shift+Enter estende
  usar.onclick=()=>{const v=faixa(),campos=['ini','fim'].flatMap((k,n)=>[...col.querySelectorAll(`.sim-in[data-i][data-k="${k}"]`)].map(e=>(e.value=v[n],e)));a='';campos.forEach(e=>e.dispatchEvent(new Event('input',{bubbles:true})));pintar()};
  folga.onclick=()=>{
    const l=dias().filter(b=>!b.matches('.dom,.of')),tirar=l.every(b=>b.matches('.man')),s=new Set(txt.value.split(/[\s,;]+/).filter(Boolean));
    l.forEach(b=>tirar?s.delete(b.dataset.d):s.add(b.dataset.d));txt.value=[...s].sort().join('\n');txt.dispatchEvent(new Event('input',{bubbles:true}));
  };
  limpar.onclick=()=>{a='';pintar()};
  new MutationObserver(pintar).observe(grade,{childList:true});
}
// ticket x salário no processo, por etapa. Meses = dias úteis / 21 (mesma base do "Custo por venda" do quadro)
// linhas do quadro "Custo da equipe" que correspondem a cada etapa (b = bandeira)
const QP_RH={Unicesumar:{b:0,0:3,1:4,2:5},Uniasselvi:{b:1,1:3,2:4}};
// custo mensal por consultor = salário + comissão (bonificação) + premiação; 21 dias úteis por mês
function qpRetorno(meta,consultores,ticket,salario,dias,bon=0,pre=0){
  const vendas=consultores?meta/consultores:0,receita=vendas*ticket,mes=salario+bon+pre,sal=mes*dias/21;
  const vendasDia=dias?vendas/dias:0,por=x=>vendas?x*dias/21/vendas:0;
  return {vendas,receita,sal,vendasDia,valorDia:vendasDia*ticket,equilibrio:ticket?mes/21/ticket:0,salDia:mes/21,vezes:sal?receita/sal:0,porVenda:por(mes),porSal:por(salario),porBon:por(bon),porPre:por(pre),receitaEquipe:meta*ticket,salEquipe:sal*consultores};
}
// ticket na tabela "Resultado" e cards de retorno logo abaixo (o quadro redesenha a tabela a cada mudança)
function qpTicketResultado(col){
  const tb=[...col.querySelectorAll('table')].find(t=>/Consultores necessários.*\(ticket\)/s.test(t.rows[0]?.textContent));
  if(!tb||tb.querySelector('.qp-tkc'))return;
  const linha={EAD:0,Presencial:1,Terceiro:2},v=(i,k)=>qpNum(col.querySelector(`.sim-in[data-i="${i}"][data-k="${k}"]`)?.value);
  const rs=(x,c=0)=>x?x.toLocaleString('pt-BR',{style:'currency',currency:'BRL',minimumFractionDigits:c,maximumFractionDigits:c}):'R$ 0,00',n1=x=>x?x.toLocaleString('pt-BR',{maximumFractionDigits:1}):'-';
  const ehU=/uniasselvi/i.test(col.querySelector(':scope>.band')?.textContent),[cor,letra]=ehU?['#ffea00','#000']:['#124e78','#fff'],rh=QP_RH[ehU?'Uniasselvi':'Unicesumar'];
  // comissão (bon) e premiação (pre) vêm da aba Custo da equipe, em R$/mês por consultor
  const custo=(i,k)=>qpNum(document.querySelector(`#p-custo input[data-k="${k}"][data-b="${rh.b}"][data-i="${rh[i]}"]`)?.value);
  const cards=[],casa={receitaEquipe:0,salEquipe:0};
  [...tb.rows].forEach((tr,n)=>{
    const nome=tr.cells[0].textContent.trim(),i=linha[nome],dias=qpNum(tr.cells[1]?.textContent),c=tr.insertCell(1);c.className='qp-tkc text-end';
    if(!n){c.textContent='Ticket médio';c.classList.add('fw-bold');return}
    if(i===undefined)return;
    const tk=v(i,'tk');c.textContent=rs(tk,2);
    const r=qpRetorno(v(i,'meta'),v(i,'hc'),tk,v(i,'sal'),dias,custo(i,'bon'),custo(i,'pre'));
    if(r.sal){casa.receitaEquipe+=r.receitaEquipe;casa.salEquipe+=r.salEquipe}
    cards.push(qpCardRetorno(nome,cor,letra,r.sal?{total:rs(r.porVenda,2),sal:rs(r.porSal,2),bon:rs(r.porBon,2),pre:rs(r.porPre,2),sobra:rs(tk-r.porVenda,2)}:null,rs(tk,2),r.porVenda?tk/r.porVenda:0,[n1(r.vendasDia),rs(r.valorDia,2),rs(r.salDia,2),n1(r.equilibrio)],rs(r.receitaEquipe),r.sal?rs(r.salEquipe):'',n1));
  });
  cards.push(qpCardRetorno('Total com custo',cor,letra,null,'',casa.salEquipe?casa.receitaEquipe/casa.salEquipe:0,null,rs(casa.receitaEquipe),rs(casa.salEquipe),n1));
  tb.insertAdjacentHTML('afterend',`<div class="qp-ret mt-3"><div class="fw-bold text-dark">Uma venda: custo do consultor x ticket médio do curso</div><div class="small text-muted mb-2">Custo = salário + comissão + premiação (R$/mês por consultor, da aba Custo da equipe) ÷ 21 dias úteis</div><div class="d-flex gap-3 overflow-auto pb-2">${cards.join('')}</div></div>`);
}
function qpCardRetorno(nome,cor,letra,c,ticket,vezes,dia,rec,sal,n1){
  const ok=vezes>=1,bloco=(t,x,f)=>`<div class="flex-fill text-center p-2 rounded" style="background:${f}"><div class="small fw-bold">${t}</div><div class="fw-bold lh-1 fs-4">${x}</div></div>`,l=(t,x)=>`<span class="d-flex justify-content-between"><span>${t}</span><b>${x}</b></span>`;
  return `<div class="rounded-3 shadow-sm overflow-hidden bg-white" style="border:2px solid ${cor};flex:1 0 17rem">
    <div class="px-3 py-2 fs-5 fw-bold" style="background:${cor};color:${letra}">${nome}</div>
    <div class="p-3">${c?`<div class="d-flex gap-2 mb-2">${bloco('Custo de 1 venda',c.total,'#fde8e8')}${bloco('Ticket de 1 venda',ticket,'#e3f6e8')}</div>
    <div class="small mb-2">${l('Salário',c.sal)}${l('Comissão',c.bon)}${l('Premiação',c.pre)}${l('Sobra por venda',c.sobra)}</div>
    <div class="mb-2"><span class="badge fs-6 ${ok?'bg-success':'bg-danger'}">${vezes?n1(vezes)+'x · ':''}${ok?'Ticket cobre o custo':'Custo maior que o ticket'}</span></div>`:nome==='Total com custo'?(vezes?`<div class="mb-2"><span class="badge fs-6 ${ok?'bg-success':'bg-danger'}">${n1(vezes)}x · ${ok?'Ticket cobre o custo':'Custo maior que o ticket'}</span></div>`:''):`<div class="text-center p-2 rounded mb-2" style="background:#e3f6e8"><div class="small fw-bold">Ticket de 1 venda</div><div class="fw-bold lh-1 fs-4">${ticket}</div></div><div class="small text-muted mb-2">Sem salário: contrato do terceiro não entra por consultor</div>`}
    ${dia?`<div class="small bg-light rounded p-2 mb-2">Por dia, por consultor: vende <b>${dia[0]}</b> → <b>${dia[1]}</b> de ticket · custo <b>${dia[2]}</b>${c?`<span class="d-block text-muted">Para pagar o custo bastam ${dia[3]} venda/dia</span>`:''}</div>`:''}
    <div class="small text-muted">Equipe: ticket ${rec}${sal?` · custo ${sal}`:''}</div></div></div>`;
}
// divide o total entre EAD e Terceiro na proporção das metas atuais; sem metas, dos consultores
function qpRateio(total,metas,hc){
  const p=metas[0]+metas[1]?metas:hc,s=p[0]+p[1],a=s?Math.round(total*p[0]/s):total;
  return [a,total-a];
}
function qpResumo(dados,hoje){
  const v=k=>Object.entries(dados).filter(([c])=>JSON.parse(c).k===k).map(([,x])=>x).filter(Boolean);
  const ini=v('ini').sort()[0]||'',fim=v('fim').sort().pop()||'';
  const meta=v('meta').reduce((s,x)=>s+qpNum(x),0);
  const sit=!ini||!fim?'sem datas':hoje<ini?'futuro':hoje>fim?'encerrado':'em andamento · '+Math.round((Date.parse(hoje)-Date.parse(ini))/(Date.parse(fim)-Date.parse(ini)||1)*100)+'% do período';
  return {ini,fim,meta,sit};
}
async function QuadroProcessos(box){
  const T=()=>Auth.client.from('quadro_processos'),ok=r=>{if(r.error)throw r.error;return r.data};
  const db=window.QP_STORE||{
    listar:async b=>ok(await T().select('nome,dados').eq('bandeira',b).not('nome','in','(__equipe,__leis,__comissao,__campos,__fechamento,__vendas)')),
    salvar:async(b,nome,dados)=>ok(await T().upsert({bandeira:b,nome,dados,atualizado_em:new Date().toISOString()})),
    excluir:async(b,nome)=>ok(await T().delete().eq('bandeira',b).eq('nome',nome))};
  const br=d=>d?d.split('-').reverse().join('/'):'-',n0=x=>x.toLocaleString('pt-BR');
  // linhas do quadro: data-i 0=EAD, 1=Presencial, 2=Terceiro
  const ETAPAS=[[0,'EAD'],[2,'Terceiro'],[1,'Presencial']];
  // consultores "Real" da aba Custo da equipe: b = bandeira; para cada etapa, a linha do nível
  const RH=QP_RH;
  for(const col of box.querySelectorAll('#p-sim .col-xl-6')){
    const band=col.querySelector(':scope>.band');if(!band)continue;
    const b=/uniasselvi/i.test(band.textContent)?'Uniasselvi':'Unicesumar';
    // .qp-cfg guarda os marcos do processo junto com os campos do quadro, sem interferir nas contas dele
    col.insertAdjacentHTML('beforeend','<input type="hidden" class="qp-cfg" data-k="marcos">');
    const cfg=col.querySelector('.qp-cfg'),campos=()=>[...col.querySelectorAll('.sim-in,.qp-cfg')];
    const ler=()=>Object.fromEntries(campos().map(e=>[JSON.stringify({...e.dataset}),e.value]));
    const aplicar=d=>Object.entries(d).forEach(([k,v])=>{const e=campos().find(x=>JSON.stringify({...x.dataset})===k);if(e&&e.value!==v){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}});
    band.insertAdjacentHTML('afterend',`<div class="card mb-3 qp"><div class="card-body">
      <button type="button" class="btn btn-success fw-bold mb-2">+ Novo processo</button>
      <div class="d-flex flex-wrap gap-2 align-items-center"><b>Processo</b><select class="form-select form-select-sm w-auto" aria-label="Processo ${b}"></select>
      <input class="form-control form-control-sm w-auto" maxlength="20" placeholder="Nome (ex.: ${b==='Unicesumar'?'522027':'27.2'})" aria-label="Nome do processo ${b}">
      <button type="button" class="btn btn-sm btn-primary">Salvar</button><button type="button" class="btn btn-sm btn-outline-danger">Excluir</button><span class="small" role="status"></span></div>
      <div class="d-flex flex-wrap gap-3 align-items-end mt-3">${[['ini','Data inicial'],['fim','Data final']].map(([k,t])=>`<label class="small">${t}<input type="date" class="form-control form-control-sm qp-data" data-c="${k}"></label>`).join('')}<span class="fw-bold qp-dias"></span>
      <label class="small">Total EAD + Terceiro<input type="number" min="0" class="form-control form-control-sm qp-tot" data-g="ead"></label>
      <label class="small">Total Presencial<input type="number" min="0" class="form-control form-control-sm qp-tot" data-g="pres"></label>
      ${[['0','Ticket médio EAD (R$)'],['1','Ticket médio Presencial (R$)']].map(([i,t])=>`<label class="small">${t}<input type="number" min="0" step="0.01" class="form-control form-control-sm qp-tk" data-i="${i}"></label>`).join('')}
      <span class="fw-bold fs-5 qp-geral"></span></div>
      <div class="table-responsive mt-2"><table class="table table-sm align-middle mb-0"><thead><tr><th>Etapa<th>Meta de vendas<th>Consultor planejado<th>Consultor real<th>Falta de consultor<th>Vendas/dia da equipe<th>Por consultor no processo: planejado<th>Por consultor no processo: real<th>Por consultor por dia: planejado<th>Por consultor por dia: real<th>Vendas perdidas</thead><tbody class="qp-calc">${ETAPAS.map(([i,t])=>(i===1?'<tr class="qp-sub table-secondary fw-bold"><th>EAD + Terceiro'+'<td>'.repeat(10):'')+`<tr data-i="${i}"><th>${t}<td><input type="number" min="0" class="form-control form-control-sm" data-c="meta" aria-label="Meta ${t}" style="min-width:6rem"><td><td><input type="number" min="0" class="form-control form-control-sm" style="min-width:4.5rem" data-c="hc" readonly title="Vem da aba Custo da equipe (Real)" aria-label="Consultores ${t}">${'<td>'.repeat(7)}`).join('')}</tbody><tfoot><tr class="fw-bold"><th>Total${'<td>'.repeat(10)}</tfoot></table></div>
      <div class="table-responsive qp-marcos"></div>
      <div class="table-responsive mt-2"><table class="table table-sm mb-0"><thead><tr><th>Processo<th>Início<th>Fim<th>Meta total<th>Situação</thead><tbody></tbody></table></div></div></div>`);
    const q=col.querySelector('.qp'),sel=q.querySelector('select'),nome=q.querySelector('input'),[bn,bs,bx]=q.querySelectorAll('button'),datas=[...q.querySelectorAll('.qp-data')],linhas=[...q.querySelectorAll('.qp-calc tr[data-i]')],sub=q.querySelector('.qp-sub'),[tEad,tPres]=q.querySelectorAll('.qp-tot'),geral=q.querySelector('.qp-geral'),pe=q.querySelector('tfoot tr'),dias=q.querySelector('.qp-dias'),msg=q.querySelector('[role=status]'),tb=q.querySelector('tbody:not(.qp-calc)');
    let lista=[];
    // código do processo na Unicesumar: só números (512027)
    const cod=n=>b==='Unicesumar'?n.replace(/\D/g,''):n;
    // o bloco é um espelho dos campos do quadro: lê deles e grava neles (nada duplicado no banco)
    const campo=(i,k)=>col.querySelector(`.sim-in[data-i="${i}"][data-k="${k}"]`);
    const gravar=(i,k,v)=>{const e=campo(i,k);if(e){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}};
    const por=(a,d)=>d?a/d:0,f1=x=>x?x.toLocaleString('pt-BR',{maximumFractionDigits:1}):'-';
    const rh=RH[b],custo=(i,k)=>box.querySelector(`#p-custo input[data-k="${k}"][data-b="${rh.b}"][data-i="${rh[i]}"]`);
    // ticket do EAD vale também para o Terceiro (mesmo curso)
    const tks=[...q.querySelectorAll('.qp-tk')];
    tks.forEach(e=>e.oninput=()=>(e.dataset.i==='0'?[0,2]:[1]).forEach(i=>gravar(i,'tk',e.value)));
    const pintar=()=>{
      const por_ = (e,v)=>{if(e!==document.activeElement)e.value=v};
      datas.forEach(e=>por_(e,campo(0,e.dataset.c)?.value??''));
      tks.forEach(e=>por_(e,campo(e.dataset.i,'tk')?.value??''));
      const fer=col.querySelector('textarea.sim-in')?.value??'',n=qpDias(datas[0].value,datas[1].value,fer),ns=qpDias(datas[0].value,datas[1].value,fer,true);
      dias.textContent=`${n} dias (seg–sex) · ${ns} com sábado`;
      const g={};
      // colunas 2 em diante; nas linhas de etapa, meta (1) e real (3) são campos
      const mostrar=(tr,[m,pl,h,v])=>{
        const c=tr.cells,d=pl?pl-h:0;
        if(!tr.dataset.i){c[1].textContent=n0(m);c[3].textContent=n0(h)}
        c[2].textContent=pl?n0(pl):'-';c[4].textContent=d>0?'Faltam '+n0(d):d<0?'Sobram '+n0(-d):pl?'0':'-';c[4].className=d>0?'text-danger fw-bold':'';
        [por(m,pl),por(m,h)].forEach((x,i)=>c[6+i].textContent=f1(x));
        // por dia: valor seg–sex em cima, contando sábado embaixo
        [[5,m],[8,por(m,pl)],[9,por(m,h)]].forEach(([j,x])=>c[j].innerHTML=`${f1(por(x,n))}<small class="d-block text-muted">c/ sáb: ${f1(por(x,ns))}</small>`);
        c[10].textContent=v?n0(Math.round(v)):'-';c[10].className=v?'text-danger':'';
      };
      linhas.forEach(tr=>{
        const [em,eh]=tr.querySelectorAll('input'),i=+tr.dataset.i;por_(em,campo(i,'meta')?.value??'');por_(eh,campo(i,'hc')?.value??'');
        const m=qpNum(em.value),h=qpNum(eh.value),pl=i in rh?qpNum(custo(i,'plan')?.value):0,v=qpPerda(m,pl,h);
        g[i]=[m,pl,h,v];mostrar(tr,g[i]);
      });
      // totais somam as perdas de cada etapa: sobra numa não cobre falta em outra
      const soma=(...l)=>l[0].map((_,k)=>l.reduce((t,x)=>t+x[k],0)),ead=soma(g[0],g[2]),tudo=soma(ead,g[1]);
      q.querySelector('.qp-marcos').innerHTML=qpMarcos(datas[0].value,datas[1].value,fer,[g[0][0],g[2][0],g[1][0]],b,cfg.value,[g[0],g[2],g[1]].map(x=>[x[1],x[2]]));
      mostrar(sub,ead);mostrar(pe,tudo);por_(tEad,ead[0]||'');por_(tPres,g[1][0]||'');
      geral.textContent=`Total do processo: ${n0(tudo[0])}`+(tudo[3]?` · Perda: ${n0(Math.round(tudo[3]))} vendas`:'');
    };
    const marcos=q.querySelector('.qp-marcos'),salvarCfg=(l,terc=cfg.value.includes('+t'))=>{cfg.value=l.filter(([p])=>p>=1&&p<=100).map(([p,d])=>d?p+'='+d:p).join(';')+(terc?';+t':'');pintar()};
    marcos.onclick=e=>{const t=e.target;
      if(t.matches('.qp-atalho'))salvarCfg(t.dataset.v.split(';').map(p=>[+p,'']));
      if(t.matches('.qp-auto'))salvarCfg(qpCfg(cfg.value).map(([p,d])=>[p,p===+t.dataset.p?'':d]))};
    marcos.onchange=e=>{const t=e.target,l=qpCfg(cfg.value);
      if(t.matches('.qp-terc'))salvarCfg(l,t.checked);
      if(t.matches('.qp-pct')){const antes=new Map(l);salvarCfg(t.value.split(/\D+/).filter(Boolean).map(p=>[+p,antes.get(+p)||'']))}
      // ignora data incompleta ou fora do período (o navegador dispara enquanto o ano é digitado)
      if(t.matches('.qp-mdata')&&t.value>=t.min&&t.value<=t.max)salvarCfg(l.map(([p,d])=>[p,p===+t.dataset.p?t.value:d]))};
    const meta=i=>qpNum(campo(i,'meta')?.value),hc=i=>qpNum(campo(i,'hc')?.value);
    tEad.onchange=()=>{const [a,t]=qpRateio(+tEad.value||0,[meta(0),meta(2)],[hc(0),hc(2)]);gravar(0,'meta',a);gravar(2,'meta',t)};
    tPres.onchange=()=>gravar(1,'meta',+tPres.value||0);
    const ligar=()=>ETAPAS.forEach(([i])=>{const v=i in rh?custo(i,'real')?.value:'0';if(v!==undefined&&campo(i,'hc')?.value!==v)gravar(i,'hc',v)});
    box.querySelector('#p-custo')?.addEventListener('input',e=>{if(e.target.dataset.k==='real')ligar();if(e.target.dataset.k==='plan')pintar()});
    datas.forEach(e=>e.onchange=()=>ETAPAS.forEach(([i])=>gravar(i,e.dataset.c,e.value)));
    linhas.forEach(tr=>tr.querySelectorAll('input').forEach(e=>e.oninput=()=>gravar(tr.dataset.i,e.dataset.c,e.value)));
    col.addEventListener('input',e=>{if(e.target.matches('.sim-in'))pintar()});
    const abrir=n=>{const p=lista.find(x=>x.nome===n);sel.value=p?n:'';nome.value=p?cod(n):'';cfg.value='';if(p)aplicar(p.dados);ligar();pintar()};
    const carregar=async atual=>{
      const hoje=new Date().toLocaleDateString('sv-SE');
      lista=(await db.listar(b)).map(p=>({...p,...qpResumo(p.dados,hoje)})).sort((x,y)=>x.ini.localeCompare(y.ini));
      sel.replaceChildren(new Option('— novo —',''),...lista.map(p=>new Option(cod(p.nome),p.nome)));
      tb.replaceChildren(...lista.map(p=>{const tr=document.createElement('tr');tr.style.cursor='pointer';tr.onclick=()=>abrir(p.nome);
        for(const t of [cod(p.nome),br(p.ini),br(p.fim),n0(p.meta),p.sit])tr.insertCell().textContent=t;return tr}));
      col.qpLista=lista;
      abrir(atual??(lista.find(p=>p.sit.startsWith('em andamento'))||lista[0])?.nome);
    };
    const tentar=async(f,txt)=>{try{await f();msg.textContent=txt}catch(e){console.warn('processos',e);msg.textContent='Falha: '+(e.message||e)}};
    bn.onclick=()=>{abrir('');ETAPAS.forEach(([i])=>gravar(i,'meta',''));pintar();msg.textContent='Novo: preencha o nome, as datas e as metas e clique em Salvar.';nome.focus()};
    sel.onchange=()=>{abrir(sel.value);msg.textContent=''};
    bs.onclick=()=>{const n=cod(nome.value.trim()),velho=sel.value;if(!n)return msg.textContent='Informe o nome do processo.';tentar(async()=>{await db.salvar(b,n,ler());if(velho&&velho!==n&&cod(velho)===n)await db.excluir(b,velho);await carregar(n)},'Salvo.')};
    bx.onclick=()=>{const n=sel.value;if(n&&confirm('Excluir o processo '+cod(n)+' da '+b+'?'))tentar(async()=>{await db.excluir(b,n);await carregar()},'Excluído.')};
    qpCalendario(q,col);
    new MutationObserver(()=>qpTicketResultado(col)).observe(col,{childList:true,subtree:true});qpTicketResultado(col);
    box.querySelector('#p-custo')?.addEventListener('input',()=>{col.querySelectorAll('.qp-ret,.qp-tkc').forEach(x=>x.remove());qpTicketResultado(col)});
    await tentar(()=>carregar(),'');
  }
  qpAbas(box);
  qpCusto(box);
  qpGeral(box);
  qpEquipe(box);
  qpPeriodo(box);
  qpRotulos(box);
  qpLeis(box);
}
// aba "Custo da equipe": premissas fixas no topo, uma aba por bandeira e cada nível num card.
// Só CSS e rótulos: os campos e as contas do quadro não mudam.
function qpCusto(box){
  const p=box.querySelector('#p-custo'),w=p?.firstElementChild;if(!w||p.dataset.qp)return;p.dataset.qp=1;
  const blocos=[...w.querySelectorAll(':scope>div.mb-4')].filter(d=>d.querySelector(':scope>.band'));if(!blocos.length)return;
  const nomes=blocos.map(d=>/uniasselvi/i.test(d.querySelector('.band').textContent)?'Uniasselvi':'Unicesumar'),cor={Unicesumar:['#124e78','#fff'],Uniasselvi:['#ffea00','#000']};
  document.head.insertAdjacentHTML('beforeend',`<style>#p-custo .qp-ent{border:0;background:transparent}
#p-custo .qp-ent thead{display:none}
#p-custo .qp-ent tbody{display:grid;grid-template-columns:1fr;gap:12px}
#p-custo .qp-ent tr{display:flex;flex-wrap:wrap;align-items:flex-end;gap:.5rem .75rem;padding:.75rem .75rem .75rem 0;border:2px solid var(--qc);border-radius:.75rem;overflow:hidden;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.12)}
#p-custo .qp-ent tr,#p-custo .qp-ent td{min-width:0}
#p-custo .qp-ent td{display:block;border:0;padding:0 .75rem;background:transparent;box-shadow:none;white-space:normal;overflow-wrap:anywhere}
#p-custo .qp-ent td{flex:1 1 6.5rem}
#p-custo .qp-ent td:first-child{flex:0 0 11rem;align-self:stretch;margin:-.75rem 0;padding:.75rem;display:flex;flex-direction:column;justify-content:center;background:var(--qc);color:var(--ql);font-size:1.3rem}
#p-custo .qp-ent td:nth-child(4){flex:1.3 1 8rem}
@media(max-width:768px){#p-custo .qp-ent tr{padding-left:.75rem}#p-custo .qp-ent td:first-child{flex:0 0 100%;margin:-.75rem -.75rem 0;padding:.5rem .75rem}}
#p-custo .qp-ent td:first-child *{color:inherit!important}
#p-custo .qp-ent td+td::before{content:attr(data-label);display:block;font-size:1rem;font-weight:700;color:#222;margin-bottom:.2rem;line-height:1.2;white-space:normal}
#p-custo .qp-ent input{width:100%;min-width:0!important;max-width:8.5rem;height:2.1rem;font-size:1.2rem;font-weight:600;padding:.1rem .4rem}
#p-custo .tbl-pro td{font-size:.92rem}
#p-custo .tbl-pro th{font-size:.82rem}
#p-custo .card.mb-2,#p-custo .band{zoom:.7}
#p-sim table th,#p-custo .res table th,#p-geral table th{font-size:.82rem}
#p-custo .res{background:#fff;border:2px solid var(--qc);border-radius:.75rem;padding:.75rem;box-shadow:0 1px 3px rgba(0,0,0,.12)}
#p-custo>div>.card.mb-3 .card-body{padding:.5rem .75rem!important}
#p-custo>div>.card.mb-3 .row{display:grid;grid-template-columns:repeat(auto-fill,minmax(7.5rem,1fr));gap:.3rem .6rem;margin:0}
#p-custo>div>.card.mb-3 .row>*{width:auto;max-width:none;flex:none;padding:0;margin:0;min-width:0}
#p-custo>div>.card.mb-3 .row input{width:100%;min-width:0!important}
#p-custo>div>.card.mb-3 .form-label{font-size:.8rem;line-height:1.15;margin:0 0 .1rem!important;min-height:1.8rem}
#p-custo>div>.card.mb-3 .row input{font-size:.95rem}
#p-custo>div>.card.mb-3 .form-check,#p-custo>div>.card.mb-3 label.small{font-size:.85rem}</style>`);
  blocos.forEach((d,i)=>{d.style.setProperty('--qc',cor[nomes[i]][0]);d.style.setProperty('--ql',cor[nomes[i]][1]);d.style.gridColumn='1/-1';d.style.zoom=1});
  const rotular=()=>p.querySelectorAll('table').forEach(t=>{
    if(!/^Nível/.test(t.tHead?.rows[0].cells[0].textContent.trim()||''))return;
    t.classList.add('qp-ent');const h=[...t.tHead.rows[0].cells].map(c=>c.textContent.trim());
    t.querySelectorAll('tbody tr').forEach(tr=>[...tr.cells].forEach((c,i)=>c.dataset.label=h[i]))});
  rotular();new MutationObserver(rotular).observe(p,{childList:true,subtree:true});
  blocos[0].insertAdjacentHTML('beforebegin',`<div class="d-flex gap-2 mb-3" role="tablist">${nomes.map(n=>`<button type="button" role="tab" class="btn btn-lg fw-bold px-4" data-b="${n}">${n}</button>`).join('')}</div>`);
  const bts=[...blocos[0].previousElementSibling.children];
  const abrir=n=>{
    blocos.forEach((d,i)=>d.classList.toggle('d-none',nomes[i]!==n));
    bts.forEach(b=>{const on=b.dataset.b===n,[f,t]=on?cor[n]:['#fff','#333'];b.setAttribute('aria-selected',on);Object.assign(b.style,{background:f,color:t,border:'2px solid '+(on?f:'#ccc')})});
    try{sessionStorage.setItem('qp_aba',n)}catch(e){}
  };
  bts.forEach(b=>b.onclick=()=>abrir(b.dataset.b));
  // o aviso de preenchimento vira um ícone ⓘ na faixa de cada bandeira
  const nota=w.querySelector(':scope>.alert');
  if(nota){nota.id='qp-nota2';nota.popover='auto';nota.style.cssText='position:fixed;max-width:40rem';
    blocos.forEach(d=>d.querySelector('.band').insertAdjacentHTML('afterbegin','<button type="button" popovertarget="qp-nota2" aria-label="Como preencher" title="Como preencher" class="btn btn-light btn-sm rounded-circle fw-bold" style="float:left;margin-right:auto;width:2rem;height:2rem;background:#fff;color:#000;border:2px solid #333">i</button>'))}
  let ult;try{ult=sessionStorage.getItem('qp_aba')}catch(e){}
  abrir(nomes.includes(ult)?ult:nomes[0]);
}
// aba "Pessoas e custo": uma aba por bandeira em largura inteira (sem o zoom reduzido) e tabelas com letra legível
function qpGeral(box){
  const root=box.querySelector('#p-geral>.row');if(!root||root.dataset.qp)return;root.dataset.qp=1;
  const cols=[...root.children].filter(c=>c.querySelector(':scope>.band'));if(!cols.length)return;
  const nomes=cols.map(c=>/uniasselvi/i.test(c.querySelector('.band').textContent)?'Uniasselvi':'Unicesumar'),cor={Unicesumar:['#124e78','#fff'],Uniasselvi:['#ffea00','#000']};
  document.head.insertAdjacentHTML('beforeend',`<style>#p-geral .tbl-pro td{font-size:.95rem}
#p-geral .tbl-pro th{font-size:.82rem}
#p-geral .col-bnd>.card{border-radius:.75rem;box-shadow:0 1px 3px rgba(0,0,0,.12)}
#p-geral .col-bnd>.card .small,#p-geral .col-bnd>.card .text-muted{font-size:.85rem!important}
#p-geral .kpi-label{font-size:1rem!important}</style>`);
  root.insertAdjacentHTML('beforebegin',`<div class="d-flex gap-2 mb-3" role="tablist">${nomes.map(n=>`<button type="button" role="tab" class="btn btn-lg fw-bold px-4" data-b="${n}">${n}</button>`).join('')}</div>`);
  const bts=[...root.previousElementSibling.children];
  const abrir=n=>{
    cols.forEach((c,i)=>{c.classList.toggle('d-none',nomes[i]!==n);c.style.zoom=1;c.style.flex='0 0 100%';c.style.maxWidth='100%'});
    bts.forEach(b=>{const on=b.dataset.b===n,[f,t]=on?cor[n]:['#fff','#333'];b.setAttribute('aria-selected',on);Object.assign(b.style,{background:f,color:t,border:'2px solid '+(on?f:'#ccc')})});
    try{sessionStorage.setItem('qp_aba',n)}catch(e){}
  };
  bts.forEach(b=>b.onclick=()=>abrir(b.dataset.b));
  let ult;try{ult=sessionStorage.getItem('qp_aba')}catch(e){}
  abrir(nomes.includes(ult)?ult:nomes[0]);
}
// uma aba por bandeira (largura inteira, sem zoom); a escolha vale até fechar o navegador
function qpAbas(box){
  const root=box.querySelector('#sim-root'),cols=[...root.children].filter(c=>c.querySelector(':scope>.band'));
  const nomes=cols.map(c=>/uniasselvi/i.test(c.querySelector('.band').textContent)?'Uniasselvi':'Unicesumar');
  root.insertAdjacentHTML('beforebegin',`<div class="d-flex gap-2 mb-3" role="tablist">${nomes.map(n=>`<button type="button" role="tab" class="btn btn-lg fw-bold px-4" data-b="${n}">${n}</button>`).join('')}</div>`);
  const bts=[...root.previousElementSibling.children],cor={Unicesumar:['#124e78','#fff'],Uniasselvi:['#ffea00','#000']};
  const abrir=n=>{
    cols.forEach((c,i)=>{c.classList.toggle('d-none',nomes[i]!==n);c.style.zoom=1});
    bts.forEach(b=>{const on=b.dataset.b===n,[f,t]=on?cor[n]:['#fff','#333'];b.setAttribute('aria-selected',on);Object.assign(b.style,{background:f,color:t,border:'2px solid '+(on?f:'#ccc')})});
    try{sessionStorage.setItem('qp_aba',n)}catch(e){}
  };
  bts.forEach(b=>b.onclick=()=>abrir(b.dataset.b));
  // o aviso grande vira um ícone ⓘ na faixa de cada bandeira (popover nativo: fecha com Esc ou clique fora)
  const nota=box.querySelector('#p-sim>.alert');
  if(nota){nota.id='qp-nota';nota.popover='auto';nota.style.cssText='position:fixed;max-width:40rem';
    cols.forEach(c=>c.querySelector(':scope>.band').insertAdjacentHTML('afterbegin','<button type="button" popovertarget="qp-nota" aria-label="Sobre esta visão" title="Sobre esta visão" class="btn btn-light btn-sm rounded-circle fw-bold" style="float:left;margin-right:auto;width:2rem;height:2rem;background:#fff;color:#000;border:2px solid #333">i</button>'))}
  let ult;try{ult=sessionStorage.getItem('qp_aba')}catch(e){}
  abrir(nomes.includes(ult)?ult:nomes[0]);
}
// Equipe e férias: cada nível (menos Terceiro) abre uma lista de pessoas com admissão e férias planejadas.
// Férias a vencer (CLT): período aquisitivo de 12 meses a partir da admissão; limite para tirar = +12 meses.
function qpFeriasCalc(adm,per,hoje){
  const iso=d=>d.toISOString().slice(0,10),mais=(s,a)=>{const d=new Date(s+'T00:00:00Z');d.setUTCFullYear(d.getUTCFullYear()+a);return iso(d)},
    dias=(i,f)=>Math.round((Date.parse(f)-Date.parse(i))/864e5)+1;
  if(!adm)return [];
  const fimH=(+hoje.slice(0,4)+1)+'-12-31',out=[];
  for(let k=1;k<=60;k++){
    const aq=mais(adm,k),lim=iso(new Date(Date.parse(mais(adm,k+1))-864e5));
    if(aq>fimH)break;if(lim<mais(hoje,-1))continue;
    const tirados=per.filter(([i,f])=>i&&f&&f>=i&&i>=aq&&i<=lim).reduce((s,[i,f])=>s+dias(i,f),0);
    out.push({aq,lim,tirados,ok:tirados>=30,vencida:tirados<30&&lim<hoje});
  }
  return out;
}
function qpEquipe(box,opt={}){
  const p=box.querySelector('#p-custo');if(!p||p.dataset.qpEq)return;p.dataset.qpEq=1;
  const hoje=opt.hoje||new Date().toISOString().slice(0,10),br=d=>d?d.split('-').reverse().join('/'):'-';
  const NIV=['Gerente','Supervisor','Analista','Consultor EAD','Consultor Presencial','Consultor Interno (presencial)'];
  const store=opt.store||{
    async carregar(b){const r=await Auth.client.from('quadro_processos').select('dados').eq('bandeira',b).eq('nome','__equipe');if(r.error)throw r.error;return r.data[0]?.dados||{}},
    async salvar(b,d){const r=await Auth.client.from('quadro_processos').upsert({bandeira:b,nome:'__equipe',dados:d,atualizado_em:new Date().toISOString()});if(r.error)throw r.error}};
  document.head.insertAdjacentHTML('beforeend',`<style>
#p-custo .qp-car{border:0;background:transparent;color:inherit;font-size:1.1rem;font-weight:700;padding:0;text-align:left;cursor:pointer}
#p-custo .qp-car::before{content:"\\25B8";display:inline-block;width:1.2rem;transition:transform .15s}
#p-custo .qp-car[aria-expanded=true]::before{transform:rotate(90deg)}
#p-custo .qp-ent tr.qp-abre{border-bottom-left-radius:0;border-bottom-right-radius:0}
#p-custo .qp-ent tr.qp-pn{margin-top:-12px;border-top:0;border-radius:0 0 .75rem .75rem;padding:0;box-shadow:0 1px 3px rgba(0,0,0,.12)}
#p-custo .qp-ent tr.qp-pn td:first-child{flex:1 1 100%;align-self:auto;margin:0;padding:.75rem 1rem;display:block;background:#fff;color:#222;font-size:1rem}
#p-custo .qp-ent tr.qp-pn[hidden]{display:none}
#p-custo .qp-pn *{box-sizing:border-box}
#p-custo .qp-barra{display:flex;flex-wrap:wrap;gap:.75rem;align-items:center;justify-content:space-between;margin-bottom:.75rem}
#p-custo .qp-barra span{font-size:1.1rem;font-weight:700}
#p-custo .qp-pn input{height:2.8rem;font-size:1.2rem;padding:.25rem .6rem;border:1px solid #b8c2cc;border-radius:.5rem;background:#fff;color:#222;width:100%;max-width:none;min-width:0}
#p-custo .qp-pn input:focus-visible,#p-custo .qp-pn summary:focus-visible,#p-custo .qp-pn button:focus-visible{outline:3px solid #1d6fd8;outline-offset:1px}
#p-custo .qp-pn .qp-busca{max-width:22rem}
#p-custo .qp-pessoa{border:1px solid #d5dde5;border-radius:.6rem;margin-bottom:.5rem;background:#fff}
#p-custo .qp-pessoa[hidden]{display:none}
#p-custo .qp-pessoa[open]{border:2px solid var(--qc,#124e78);box-shadow:0 2px 8px rgba(0,0,0,.12)}
#p-custo .qp-pessoa>summary{display:grid;grid-template-columns:1.2rem minmax(0,2.2fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) minmax(0,2fr);gap:1rem;align-items:center;padding:.75rem 1rem;cursor:pointer;list-style:none;font-size:1.15rem}
#p-custo .qp-pessoa>summary::-webkit-details-marker{display:none}
#p-custo .qp-pessoa>summary::before{content:"\\25B8";transition:transform .15s}
#p-custo .qp-pessoa[open]>summary::before{transform:rotate(90deg)}
#p-custo .qp-pessoa>summary:hover{background:#f2f6fa}
#p-custo .qp-pessoa>summary b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#p-custo .qp-pessoa>summary small{display:block;font-size:.85rem;color:#5a6673}
#p-custo .qp-corpo{display:grid;grid-template-columns:repeat(auto-fit,minmax(32rem,1fr));gap:1rem;padding:1rem;border-top:1px solid #d5dde5;background:#f7f9fb}
#p-custo .qp-grupo{background:#fff;border:1px solid #e2e8ee;border-radius:.6rem;padding:.75rem 1rem}
#p-custo .qp-grupo h6{font-size:1.1rem;font-weight:700;color:var(--qc,#124e78);margin:0 0 .6rem}
#p-custo .qp-campos2{display:grid;grid-template-columns:1fr 1fr;gap:.75rem}
#p-custo .qp-pn label{display:flex;flex-direction:column;justify-content:flex-end;gap:.25rem;font-size:1.05rem;font-weight:600;margin:0}
#p-custo .qp-din{display:flex;align-items:center;gap:.4rem}
#p-custo .qp-din span{color:#5a6673;font-weight:600;flex:none;white-space:nowrap}
#p-custo .qp-din input{text-align:right}
#p-custo .qp-pn .btn{font-size:1.1rem;font-weight:700;padding:.5rem 1.1rem;white-space:nowrap}
#p-custo .qp-pn .chip{display:inline-flex;gap:.5rem;align-items:center;background:#eef3f8;border-radius:1rem;padding:.25rem .4rem .25rem .8rem;margin:0 .4rem .5rem 0;font-size:1.05rem}
#p-custo .qp-pn .chip button{border:0;background:transparent;font-size:1.2rem;font-weight:700;cursor:pointer;color:#a00}
#p-custo .qp-pn .st{justify-self:start;font-weight:700;font-size:1rem;border-radius:1rem;padding:.2rem .8rem;background:#eef1f4}
#p-custo .qp-pn .st.ok{color:#14632d;background:#e3f4e8}#p-custo .qp-pn .st.av{color:#7a4b00;background:#fff1d6}#p-custo .qp-pn .st.vc{color:#8f0018;background:#fde4e8}
#p-custo .qp-medias{display:flex;flex-wrap:wrap;gap:.5rem 2rem;align-items:flex-end;background:#f2f6fa;border-radius:.6rem;padding:.75rem 1rem;margin-bottom:.75rem}
#p-custo .qp-medias p{margin:0}#p-custo .qp-medias small{display:block}#p-custo .qp-medias b{font-size:1.4rem}
#p-custo .qp-custo{grid-column:1/-1}#p-custo .qp-custo p{display:flex;justify-content:space-between;gap:1rem;margin:0;padding:.3rem 0;border-bottom:1px solid #eef1f4;font-size:1.1rem}
#p-custo .qp-custo p:nth-last-child(-n+2){font-size:1.35rem;color:var(--qc,#124e78)}
#p-custo .qp-pn label{position:relative}#p-custo .qp-pn label>.qp-lei{position:absolute;top:0;right:0}
#p-custo .qp-rodape{grid-column:1/-1;text-align:right}
#p-custo .qp-pn summary.qp-excel{font-size:1.1rem}
@media(max-width:800px){#p-custo .qp-pessoa>summary{grid-template-columns:1.2rem 1fr}#p-custo .qp-pessoa>summary>*:not(b){grid-column:2}#p-custo .qp-corpo{grid-template-columns:1fr}#p-custo .qp-campos2{grid-template-columns:1fr}}
#p-custo .qp-res{background:#fff;border:2px solid var(--qc);border-radius:.75rem;padding:.75rem 1rem;margin-bottom:1rem}
#p-custo .qp-res summary{cursor:pointer;font-size:1.1rem;font-weight:700;list-style:none}
#p-custo .qp-res summary::-webkit-details-marker{display:none}
#p-custo .qp-res summary::before{content:"\\25B8";display:inline-block;width:1.2rem;transition:transform .15s}
#p-custo .qp-res details[open]>summary::before{transform:rotate(90deg)}
#p-custo .qp-res summary+table{margin-top:.5rem}
#p-custo .qp-res table{width:100%;border-collapse:collapse}
#p-custo .qp-res th,#p-custo .qp-res td{font-size:.95rem;padding:.25rem .5rem;border-bottom:1px solid #e5e5e5;text-align:left}
</style>`);
  const el=(t,a={},...k)=>{const e=document.createElement(t);for(const[x,v]of Object.entries(a))x in e?e[x]=v:e.setAttribute(x,v);e.append(...k);return e};
  const D={},abertos=new Set(),tm={};
  const bandeira=tr=>/uniasselvi/i.test(tr.closest('div.mb-4')?.querySelector('.band')?.textContent)?'Uniasselvi':'Unicesumar';
  const msg=el('div',{className:'small fw-bold',style:'position:fixed;right:1rem;bottom:1rem;background:#fff;border:1px solid #ccc;border-radius:.5rem;padding:.4rem .8rem;display:none;z-index:9'});document.body.append(msg);
  const aviso=(t,erro)=>{msg.textContent=t;msg.style.color=erro?'#b00020':'#1b7a3a';msg.style.display='block';clearTimeout(msg._t);msg._t=setTimeout(()=>msg.style.display='none',2500)};
  const gravar=b=>{clearTimeout(tm[b]);tm[b]=setTimeout(async()=>{try{await store.salvar(b,D[b]);aviso('Equipe salva.')}catch(e){aviso('Não foi possível salvar: '+(e.message||e),1)}},700)};
  const situ=(pe)=>{
    const c=qpFeriasCalc(pe.adm,pe.f,hoje);if(!pe.adm)return['Informe a admissão',''];
    const pend=c.filter(x=>!x.ok);
    if(!c.length)return['Ainda sem direito','ok'];
    if(!pend.length)return['Férias programadas','ok'];
    const x=pend[0];return x.vencida?['Vencida — limite era '+br(x.lim),'vc']:['Tirar entre '+br(x.aq>hoje?x.aq:hoje)+' e '+br(x.lim),'av'];
  };
  const resumo=(b)=>{
    const alvo=document.querySelector(`#p-custo .qp-res[data-b="${b}"]`);if(!alvo)return;
    const ano=+hoje.slice(0,4),linhas=[];
    for(const n of NIV)(D[b][n]||[]).forEach(pe=>qpFeriasCalc(pe.adm,pe.f,hoje).filter(x=>!x.ok).forEach(x=>linhas.push({n,nome:pe.n||'(sem nome)',x})));
    linhas.sort((a,c)=>a.x.lim.localeCompare(c.x.lim));
    const tb=el('tbody');
    for(const y of [ano,ano+1]){
      const ls=linhas.filter(l=>+l.x.lim.slice(0,4)===y||(y===ano&&l.x.vencida));
      tb.append(el('tr',{},el('th',{colSpan:4,style:'background:#f5f7fa'},`${y} — ${ls.length} a tirar`)));
      ls.forEach(l=>tb.append(el('tr',{},el('td',{},l.nome),el('td',{},l.n),el('td',{},'Período aquisitivo completo em '+br(l.x.aq)),el('td',{className:l.x.vencida?'st vc':'st av'},(l.x.vencida?'Vencida, limite ':'Limite ')+br(l.x.lim)))));
    }
    const aberto=alvo.querySelector('details')?.open;
    alvo.replaceChildren(el('details',{open:!!aberto},el('summary',{},'Planejamento de férias — a tirar em '+ano+' e '+(ano+1)),el('table',{},tb)));
  };
  // valores por pessoa: o campo do cargo passa a mostrar a média de quem está preenchido (1 pessoa = valor real)
  const CAMPOS=[['sal','Salário'],['bon','Bonificação'],['pre','Premiação'],['he','Hora extra (h/dia)'],['med','Assist. médica'],['ali','Alimentação'],['vt','Transporte'],['com','Comissão (R$/venda)']];
  // a ordem do CAMPOS é a das colunas coladas do Excel; a da tela está em GRUPOS
  const media=(b,n)=>{
    const tr=document.querySelector(`#p-custo tr[data-qpn="${b}|${n}"]`);if(!tr)return;
    for(const[k]of CAMPOS){
      const e=tr.querySelector(`input[data-k="${k}"]`);if(!e)continue;
      const l=(D[b]?.[n]||[]).map(x=>x.v?.[k]).filter(v=>v!=null);let s=e.parentElement.querySelector('.qp-media');
      if(!l.length){if(s){s.remove();e.readOnly=false}continue}
      const m=l.reduce((a,v)=>a+v,0)/l.length,t=e.type==='number'?String(+m.toFixed(2)):m.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
      if(!s){s=el('small',{className:'qp-media',style:'display:block;font-weight:700'});e.after(s)}
      e.readOnly=true;s.textContent=l.length>1?'média de '+l.length:'valor real';
      if(e.value!==t){e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}))}
    }
  };
  // linhas coladas do Excel: Nome, Admissão, Salário, Bonificação, Premiação, Hora extra, Médica, Alimentação, Transporte, Comissão
  const colar=(lista,texto)=>{
    let q=0;
    for(const linha of texto.split(/\r?\n/).slice(0,300)){
      const c=linha.split(/\t|;/).map(x=>x.trim()),nome=(c[0]||'').slice(0,80);if(!nome||/^nome$/i.test(nome))continue;
      let pe=lista.find(x=>x.n.trim().toLowerCase()===nome.toLowerCase());
      if(!pe)lista.push(pe={n:nome,adm:'',f:[]});
      const d=(c[1]||'').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);if(d)pe.adm=`${d[3]}-${d[2]}-${d[1]}`;
      CAMPOS.forEach(([k],i)=>{const t=(c[i+2]||'').replace(/[R$\s]/g,'');if(!t)return;const v=Number(t.includes(',')?t.replace(/\./g,'').replace(',','.'):t);if(v>=0)(pe.v=pe.v||{})[k]=v});
      q++;
    }
    return q;
  };
  const abertas=new WeakSet(),R$=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  const GRUPOS=[['Remuneração',['sal','com','pre','bon']],['Benefícios e jornada',['med','ali','vt','he']]];
  const painel=(b,n)=>{
    const lista=D[b][n]=D[b][n]||[],tr=document.querySelector(`#p-custo tr[data-qpn="${b}|${n}"]`),real=+tr?.cells[1]?.querySelector('input')?.value||0;
    const pn=tr.nextElementSibling,corpoLista=el('div',{className:'qp-pes'}),total=el('span'),
      contar=()=>total.textContent=`${lista.length} cadastrada(s) · Real no quadro: ${real}`;
    const idx={Gerente:0,Supervisor:1,Analista:2,'Consultor Presencial':4}[n]??3,previsto=()=>window.qpPrev?.[b]?.[idx];
    const custo=pe=>qpCustoPessoa(pe.v||{},previsto(),qpPremissasCusto(),k=>qpNum(tr.querySelector(`input[data-k="${k}"]`)?.value));
    const medias=el('div',{className:'qp-medias'}),somar=()=>{const l=lista.map(pe=>[pe.v?.sal,custo(pe)]).filter(x=>x[1]),t=l.reduce((a,x)=>a+x[1].mes,0),q=l.length||1;
      medias.replaceChildren(...[['Média de salário',l.reduce((a,x)=>a+x[0],0)/q],['Custo médio por pessoa/mês',t/q],['Custo de todos/mês',t],['Custo de todos/ano',t*12]].map(([k,v])=>el('p',{},el('small',{},k),el('b',{},R$(v)))),
        el('small',{},`${l.length} de ${lista.length} com salário preenchido`))};
    const salva=()=>{gravar(b);resumo(b);media(b,n);contar();somar()};
    const semAcento=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const busca=el('input',{type:'search',className:'qp-busca',placeholder:'Buscar por nome','aria-label':'Buscar por nome',oninput:()=>filtrar()}),
      filtrar=()=>{const q=semAcento(busca.value.trim());[...corpoLista.children].forEach((c,i)=>c.hidden=!semAcento(lista[i].n).includes(q))};
    const grupo=(t,...k)=>el('div',{className:'qp-grupo'},el('h6',{},t),...k);
    const linha=(pe,i)=>{
      const titulo=el('b'),rAdm=el('span'),rSal=el('span'),rCus=el('span'),st=el('span',{className:'st'}),chips=el('div'),
        resumir=()=>{titulo.textContent=pe.n||'(sem nome)';
          rAdm.replaceChildren(el('small',{},'Admissão'),br(pe.adm));
          rSal.replaceChildren(el('small',{},'Salário'),pe.v?.sal!=null?pe.v.sal.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'-')},
        pintar=()=>{const[t,c]=situ(pe);st.textContent=t;st.className='st '+c;
          chips.replaceChildren(...pe.f.map(([a,f],j)=>el('span',{className:'chip'},br(a)+' a '+br(f),el('button',{type:'button',title:'Remover período','aria-label':'Remover período',onclick:()=>{pe.f.splice(j,1);pintar();salva()}},'×'))))};
      const ini=el('input',{type:'date'}),fim=el('input',{type:'date'}),
        add=el('button',{type:'button',className:'btn btn-sm btn-outline-primary',onclick:()=>{if(!ini.value||!fim.value||fim.value<ini.value)return aviso('Informe início e fim válidos.',1);pe.f.push([ini.value,fim.value]);pe.f.sort((x,y)=>x[0].localeCompare(y[0]));ini.value=fim.value='';pintar();salva()}},'+ Férias');
      const previsto=()=>window.qpPrev?.[b]?.[{Gerente:0,Supervisor:1,Analista:2,'Consultor Presencial':4}[n]??3];
      const prev=el('div',{className:'qp-grupo qp-custo'}),prever=()=>{const c=custo(pe);
        prev.replaceChildren(el('h6',{},'Custo desta pessoa (previsto a 100% da meta)'),...(c?[...c.linhas,['Total por mês',c.mes],['Total por ano (12 meses)',c.mes*12]].map(([t,v])=>el('p',{},el('span',{'data-lei':LINHA[t]},t),el('b',{},R$(v)))):[el('p',{},'Preencha o salário para calcular.')]));
        rCus.replaceChildren(el('small',{},'Custo/mês'),c?R$(c.mes):'-')};
      const LINHA={'Salário':'sal','13º salário':'p13','Férias + 1/3':'pf','INSS, RAT, Sistema S e FGTS':'cenc','Hora extra com reflexos':'hep','Bonificação':'bon','Comissão prevista':'com','DSR, 13º, férias e encargos da comissão':'ccomx','Premiação prevista':'pre','Assist. médica, alimentação e transporte':'cben','Total por mês':'ctot','Total por ano (12 meses)':'cano'};
      const nome=el('input',{value:pe.n,maxLength:80,oninput:()=>{pe.n=nome.value;resumir();salva()}}),
        adm=el('input',{type:'date',value:pe.adm,onchange:()=>{pe.adm=adm.value;resumir();pintar();salva()}});
      const campo=k=>{
        const x=previsto(),regra=k==='com'?x?.com:k==='pre'&&x?.meses?x.pre/x.meses:0;
        const fmt=()=>pe.v?.[k]!=null?pe.v[k].toLocaleString('pt-BR',{minimumFractionDigits:k==='he'?0:2,maximumFractionDigits:2}):'';
        const i2=el('input',{type:'text',inputMode:'decimal',value:fmt(),placeholder:k==='he'?'0':(regra||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}),onchange:()=>i2.value=fmt(),oninput:()=>{
          let x=i2.value.trim();if(/^\d{1,3}(\.\d{3})+$/.test(x))x=x.replace(/\./g,'');
          const v=/^\d[\d.,]*$/.test(x)?qpNum(x):NaN;pe.v=pe.v||{};if(v>=0)pe.v[k]=v;else delete pe.v[k];resumir();prever();salva()}});
        i2.dataset.lei=k==='he'?'hep':k;
        return el('label',{},CAMPOS.find(c=>c[0]===k)[1]+(k==='pre'?' (R$/mês)':''),k==='he'?i2:el('div',{className:'qp-din'},el('span',{},'R$'),i2));
      };
      const remover=el('button',{type:'button',className:'btn btn-sm btn-outline-danger',onclick:()=>{if(confirm('Remover '+(pe.n||'esta pessoa')+'?')){lista.splice(i,1);redesenhar();salva()}}},'Remover pessoa');
      adm.dataset.lei='adm';ini.dataset.lei=fim.dataset.lei='fer';
      resumir();pintar();prever();
      return el('details',{className:'qp-pessoa',open:abertas.has(pe),ontoggle:e=>{if(!e.target.open)return abertas.delete(pe);abertas.add(pe);prever()}},
        el('summary',{},titulo,rAdm,rSal,rCus,st),
        el('div',{className:'qp-corpo'},
          grupo('Cadastro',el('div',{className:'qp-campos2'},el('label',{},'Nome',nome),el('label',{},'Admissão',adm))),
          grupo('Férias planejadas',chips,el('div',{className:'qp-campos2'},el('label',{},'Início',ini),el('label',{},'Fim',fim)),el('div',{style:'margin-top:.75rem'},add)),
          ...GRUPOS.map(([t,ks],g)=>grupo(t,el('div',{className:'qp-campos2'},...ks.map(campo)))),prev,
          el('div',{className:'qp-rodape'},remover)));
    };
    const redesenhar=()=>{corpoLista.replaceChildren(...lista.map(linha));filtrar()};redesenhar();contar();somar();
    const novo=el('button',{type:'button',className:'btn btn-sm btn-primary',onclick:()=>{const pe={n:'',adm:'',f:[]};lista.push(pe);abertas.add(pe);busca.value='';redesenhar();salva();corpoLista.lastElementChild.querySelector('input').focus()}},'+ Pessoa');
    const area=el('textarea',{rows:4,style:'width:100%',placeholder:'Nome | Admissão (dd/mm/aaaa) | Salário | Bonificação | Premiação | Hora extra | Médica | Alimentação | Transporte | Comissão'}),
      importar=el('button',{type:'button',className:'btn btn-sm btn-outline-primary mt-1',onclick:()=>{const q=colar(lista,area.value);if(!q)return aviso('Nada para importar.',1);area.value='';redesenhar();salva();aviso(q+' pessoa(s) importada(s).')}},'Importar'),
      doExcel=el('details',{className:'mt-2'},el('summary',{className:'qp-excel',style:'cursor:pointer;font-weight:700'},'Colar do Excel'),area,importar);
    pn.cells[0].replaceChildren(el('div',{className:'qp-barra'},total,busca,novo),medias,corpoLista,doExcel);
  };
  const anexar=()=>{
    p.querySelectorAll('table.qp-ent tbody tr').forEach(tr=>{
      if(tr.classList.contains('qp-pn')||tr.dataset.qpn||!tr.querySelector('input'))return;
      const t0=tr.cells[0].textContent.trim().split(/\s{2,}|\n/)[0].trim().replace(/Consultor Terceiro.*/,'Consultor Terceiro'),n=QP_REV.get(t0)||t0,b=bandeira(tr);
      if(!NIV.includes(n)){return}
      tr.dataset.qpn=b+'|'+n;
      const bt=el('button',{type:'button',className:'qp-car','aria-expanded':'false',title:'Ver pessoas e férias'},n),pn=el('tr',{className:'qp-pn',hidden:true},el('td',{colSpan:20}));
      tr.cells[0].replaceChildren(bt);tr.after(pn);
      const abre=on=>{bt.setAttribute('aria-expanded',on);pn.hidden=!on;tr.classList.toggle('qp-abre',on);if(on){abertos.add(tr.dataset.qpn);painel(b,n)}else abertos.delete(tr.dataset.qpn)};
      bt.onclick=()=>abre(bt.getAttribute('aria-expanded')!=='true');
      if(abertos.has(tr.dataset.qpn))abre(true);
      media(b,n);
    });
  };
  (async()=>{
    for(const b of['Unicesumar','Uniasselvi']){
      try{D[b]=await store.carregar(b)}catch(e){D[b]={};aviso('Não foi possível carregar a equipe: '+(e.message||e),1)}
      const bloco=[...p.querySelectorAll('div.mb-4')].find(d=>d.querySelector(':scope>.band')&&(/uniasselvi/i.test(d.querySelector('.band').textContent)?'Uniasselvi':'Unicesumar')===b);
      if(bloco&&!bloco.querySelector('.qp-res')){const r=el('div',{className:'qp-res','data-b':b});let a=bloco.querySelector('table.qp-ent')||bloco.querySelector(':scope>.band');while(a.parentElement&&a.parentElement!==bloco)a=a.parentElement;a.after(r)}
      resumo(b);
    }
    anexar();new MutationObserver(()=>anexar()).observe(p,{childList:true,subtree:true});
    p.addEventListener('click',e=>{if(/Restaurar/.test(e.target.textContent))setTimeout(()=>p.querySelectorAll('tr[data-qpn]').forEach(tr=>media(...tr.dataset.qpn.split('|'))),100)});
  })();
}
// Cargos como a folha chama (só o texto exibido; as chaves dos dados continuam as mesmas).
const QP_ROT=[['Gerente','Coordenador de Vendas'],['Supervisor','Supervisor de Vendas'],['Analista','Analista de Vendas'],['Consultor EAD','Assistente de Vendas EAD'],['Consultor Presencial','Assistente de Vendas Presencial'],['Consultor Interno (presencial)','Assistente de Vendas Interno']],QP_REV=new Map(QP_ROT.map(([a,b])=>[b,a]));
function qpRotulos(box){
  const m=new Map(QP_ROT),rel=()=>{const w=document.createTreeWalker(box,NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();){const t=n.nodeValue.trim();if(m.has(t))n.nodeValue=n.nodeValue.replace(t,m.get(t))}};
  rel();new MutationObserver(rel).observe(box,{childList:true,subtree:true,characterData:true});
}
// Comparativo do custo por nível: botões Dia | Mês | Ano, uma tabela por vez.
function qpPeriodo(box){
  const p=box.querySelector('#p-custo');if(!p||p.dataset.qpPer)return;p.dataset.qpPer=1;
  let sel='mês';const N=[['dia','Dia'],['mês','Mês'],['ano','Ano']];
  document.head.insertAdjacentHTML('beforeend','<style>#p-custo .qp-per{display:flex;gap:.5rem;margin:.5rem 0 .75rem}#p-custo .qp-per button{border:2px solid var(--qc,#124e78);background:#fff;color:#222;border-radius:.5rem;padding:.25rem 1.1rem;font-size:1rem;font-weight:700;cursor:pointer}#p-custo .qp-per button[aria-pressed=true]{background:var(--qc,#124e78);color:var(--ql,#fff)}</style>');
  const aplicar=()=>p.querySelectorAll('.res').forEach(r=>{
    const hs=[...r.querySelectorAll(':scope>h4')].filter(h=>/^Por (mês|dia|ano)/i.test(h.textContent.trim()));if(hs.length<3)return;
    let bar=r.querySelector(':scope>.qp-per');
    if(!bar){bar=document.createElement('div');bar.className='qp-per';
      N.forEach(([k,t])=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.dataset.k=k;b.onclick=()=>{sel=k;aplicar()};bar.append(b)});hs[0].before(bar)}
    bar.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===sel));
    hs.forEach(h=>{const k=h.textContent.trim().toLowerCase().match(/mês|dia|ano/)[0];h.style.display='none';h.nextElementSibling.style.display=k===sel?'':'none'});
  });
  aplicar();new MutationObserver(aplicar).observe(p,{childList:true,subtree:true});
}
// link do texto oficial (Planalto, Receita e TST) de cada referência; sem link para regra interna
const QP_URLS=[['CF/88','constituicao/constituicao.htm#art7'],['CLT','decreto-lei/del5452compilado.htm'],['4.090','leis/l4090.htm'],['4.749','leis/l4749.htm'],['605/','leis/l0605.htm'],['3.207','leis/l3207.htm'],['6.321','leis/l6321.htm'],['14.442','_ato2019-2022/2022/lei/l14442.htm'],['7.418','leis/l7418compilado.htm'],['10.854','_ato2019-2022/2021/decreto/d10854.htm'],['8.212','leis/l8212cons.htm'],['8.036','leis/l8036consol.htm'],['10.666','leis/2003/l10.666.htm'],['8.029','leis/l8029cons.htm'],['9.424','leis/l9424.htm'],['2.110','https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=126687'],['TST','https://www.tst.jus.br/sumulas']];
function qpUrl(ref){
  const u=QP_URLS.find(([k])=>ref.includes(k))?.[1];if(!u)return '';if(u.startsWith('https:'))return u;
  const art=ref.startsWith('CLT')&&ref.match(/arts?\. (\d+)/)?.[1];
  return 'https://www.planalto.gov.br/ccivil_03/'+u+(!art?'':art==='458'?'#:~:text=Art.%20458':'#art'+art+(art==='59'?'.':''));
}
// Base legal de cada premissa de custo: ⓘ ao lado do campo abre um painel. Textos públicos (lei), sem dado de pessoa.
// Os textos também ficam no banco (quadro_processos, nome='__leis'); o que estiver lá substitui estes padrões.
const QP_LEIS={
p13:{t:'13º salário',base:['CF/88, art. 7º, VIII','Lei 4.090/1962','Lei 4.749/1965'],lei:'Gratificação natalina de 1/12 da remuneração por mês trabalhado (fração de 15 dias ou mais conta como mês). 1/12 equivale a 8,3333% do valor anual.',obs:'Entra também na base do FGTS.'},
pf:{t:'Férias + 1/3',base:['CLT, arts. 129 a 153 (em especial 130, 134, 137 e 145)','CF/88, art. 7º, XVII'],lei:'30 dias de férias após cada 12 meses de contrato, com acréscimo de 1/3. 1/12 × 4/3 equivale a 11,1111%. O pagamento deve sair até 2 dias antes do início (art. 145); férias concedidas fora do prazo são pagas em dobro (art. 137).',obs:''},
inss:{t:'INSS patronal',base:['Lei 8.212/1991, art. 22, I'],lei:'Contribuição da empresa de 20% sobre o total das remunerações pagas aos empregados.',obs:'Regimes especiais (Simples, desoneração) mudam a regra. Validar o enquadramento com o DP.',link:'https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm'},
rat:{t:'RAT (antigo SAT)',base:['Lei 8.212/1991, art. 22, II','Lei 10.666/2003, art. 10 (FAP)'],lei:'Alíquota de 1%, 2% ou 3% sobre a folha, conforme o risco de acidente da atividade da empresa (leve, médio ou grave). O FAP multiplica esse valor por um fator entre 0,5 e 2,0.',obs:'O grau de risco vem do CNAE da empresa. O valor usado aqui deve ser confirmado com o DP.',link:'https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm'},
terc:{t:'Terceiros (outras entidades)',base:['Lei 9.424/1996 (salário-educação)','Lei 8.029/1990 (Sebrae)','IN RFB 2.110/2022, anexos (tabela por código FPAS)'],lei:'Contribuições sobre a folha que o INSS recolhe para outras entidades: salário-educação 2,5%, INCRA 0,2%, Sebrae 0,6% e as do Sistema S, conforme o código FPAS da empresa. O total de 5,8% é o da tabela do FPAS 515 (comércio e serviços).',obs:'Atenção: aqui "Terceiros" são essas contribuições, não o consultor terceirizado. O enquadramento real (FPAS) deve ser confirmado com o DP.'},
fgts:{t:'FGTS',base:['Lei 8.036/1990, art. 15','Lei 8.036/1990, art. 18, §1º (multa)'],lei:'Depósito mensal de 8% da remuneração (inclui o 13º) em conta do trabalhador. A multa de 40% sobre o saldo é à parte e só ocorre na demissão sem justa causa.',obs:'',link:'https://www.planalto.gov.br/ccivil_03/leis/l8036compilada.htm'},
dias:{t:'Dias pagos por mês',base:['Premissa interna (não é fixada em lei)','CLT, art. 64 (mês de 30 dias para o salário-hora)','Lei 605/1949 (repouso remunerado)'],lei:'A lei trata o mês como 30 dias para calcular o salário-hora; domingos e feriados são pagos como repouso remunerado. O valor 21,6667 equivale a 260 dias úteis do ano ÷ 12 e serve para o custo por dia.',obs:'Confirmar com o DP se essa média é a regra interna.'},
div:{t:'Divisor da hora (h/mês)',base:['CF/88, art. 7º, XIII','CLT, art. 64','TST, Súmula 431 (40 h semanais, divisor 200)'],lei:'Salário-hora = salário mensal ÷ (30 × horas da jornada diária). Na prática: 44 h semanais usa 220, 40 h usa 200 e 6 h por dia usa 180.',obs:'O valor 150 equivale a uma jornada de 5 h por dia (30 × 5). Conferir se bate com o contrato.'},
he:{t:'Adicional de hora extra',base:['CF/88, art. 7º, XVI','CLT, art. 59, §1º'],lei:'A hora extra é paga com adicional de no mínimo 50% sobre a hora normal. O limite é de 2 horas extras por dia (art. 59).',obs:'Convenção coletiva pode fixar adicional maior.'},
dsr:{t:'Reflexo da hora extra no DSR',base:['Lei 605/1949, art. 7º','TST, Súmula 172'],lei:'A hora extra habitual reflete no descanso semanal remunerado. O percentual depende da quantidade de dias úteis, domingos e feriados do mês.',obs:'O 20% é uma premissa de cálculo do sistema.'},
dfer:{t:'Dias de férias por pessoa',base:['CLT, art. 130 (duração)','CLT, art. 134, §1º (fracionamento)'],lei:'30 dias corridos, reduzidos por faltas injustificadas no período aquisitivo (24, 18 ou 12 dias). Podem ser divididos em até 3 períodos, desde que um tenha no mínimo 14 dias e os outros no mínimo 5, com concordância do empregado.',obs:''}
};
// fórmula de cada campo de premissa e da ficha da pessoa (chave = data-p ou data-lei)
const QP_FORMULAS={p13:'Salário × 8,3333% (1/12) por mês',pf:'Salário × 11,1111% (1/12 + 1/3) por mês',inss:'(Salário + 13º + férias) × % do INSS',rat:'(Salário + 13º + férias) × % do RAT',terc:'(Salário + 13º + férias) × % de Terceiros',fgts:'(Salário + 13º + férias) × % do FGTS',he:'Salário ÷ divisor × (1 + adicional) × horas por dia × dias × (1 + DSR)',dsr:'Valor variável × % de DSR'};
for(const[k,f]of Object.entries(QP_FORMULAS))QP_LEIS[k].f=f;
Object.assign(QP_LEIS,{
sal:{t:'Salário base',f:'Valor mensal informado (folha). É a base do 13º, das férias, dos encargos e do desconto do vale-transporte.',base:['CLT, art. 457, §1º'],lei:'Integram o salário o valor fixo, as gratificações legais e as comissões.'},
com:{t:'Comissão',f:'Comissão/mês = R$ por venda × vendas da pessoa a 100% da meta ÷ meses do processo',base:['CLT, art. 457, §1º','CLT, art. 466','Lei 3.207/1957 (vendedores)'],lei:'A comissão é salário: gera reflexos em descanso semanal, férias, 13º e FGTS.'},
ccomx:{t:'Reflexos da comissão',f:'Comissão × (1 + DSR%) × (1 + 13º% + férias%) × (1 + encargos%) − comissão',base:['Lei 605/1949','TST, Súmula 27','CLT, art. 457, §1º'],lei:'O comissionista tem direito ao descanso semanal remunerado sobre as comissões, que também entram em férias, 13º e encargos.'},
pre:{t:'Premiação',f:'Prêmio/mês = soma dos prêmios dos marcos (30%, 60% e 100%) ÷ meses do processo. Com a premissa de encargos marcada: × (1 + INSS + RAT + Terceiros + FGTS).',base:['CLT, art. 457, §§2º e 4º'],lei:'Prêmio por desempenho acima do esperado não integra a remuneração nem a base de encargos trabalhistas e previdenciários.',obs:'Se a premissa de encargos sobre premiação estiver marcada, o sistema cobra encargos que a CLT dispensa. Confirmar com o DP.'},
bon:{t:'Bonificação',f:'Valor mensal informado. Com a premissa de encargos marcada: × (1 + 13º + férias) × (1 + encargos).',base:['CLT, art. 457, §§1º e 2º'],lei:'Gratificações legais integram o salário; prêmios e abonos não. O tratamento depende da natureza do pagamento.',obs:'Confirmar com o DP como a bonificação é paga.'},
med:{t:'Assistência médica',f:'Valor mensal pago pela empresa, sem encargos',base:['CLT, art. 458, §2º, IV e §5º'],lei:'Assistência médica e odontológica não é salário nem base de contribuição previdenciária.'},
ali:{t:'Alimentação',f:'R$ 450,00 por funcionário por mês (regra informada pela empresa), sem encargos',base:['CLT, art. 457, §2º','Lei 6.321/1976 (PAT)','Lei 14.442/2022'],lei:'O auxílio-alimentação não pago em dinheiro não integra a remuneração nem a base de encargos.'},
vt:{t:'Vale-transporte (parte da empresa)',f:'Custo do mês (R$ 5,80 × 2 passagens × 21 dias = R$ 243,60) − 6% do salário base. Se der negativo, é zero.',base:['Lei 7.418/1985, art. 4º, parágrafo único','Decreto 10.854/2021, art. 114'],lei:'O empregado paga até 6% do salário básico, sem adicionais; a empresa paga o que exceder.',obs:'O valor gravado não se recalcula sozinho quando mudam o salário ou a passagem.'},
hep:{t:'Hora extra da pessoa',f:'Salário ÷ divisor × (1 + adicional) × horas por dia × dias × (1 + DSR), mais 13º, férias e encargos',base:['CF/88, art. 7º, XVI','CLT, art. 59, §1º','Lei 605/1949, art. 7º'],lei:'Adicional mínimo de 50% sobre a hora normal, com reflexo no descanso semanal.'},
adm:{t:'Admissão e direito a férias',f:'Cada 12 meses desde a admissão geram 30 dias, a tirar nos 12 meses seguintes',base:['CLT, arts. 130 e 134'],lei:'Férias fora do prazo são pagas em dobro (art. 137).'},
fer:{t:'Férias planejadas',f:'Dias do período = fim − início + 1',base:['CLT, art. 134, §1º'],lei:'Até 3 períodos: um com 14 dias ou mais e os outros com 5 ou mais.'},
cenc:{t:'INSS, RAT, Sistema S e FGTS',f:'(Salário + 13º + férias) × (INSS% + RAT% + Terceiros% + FGTS%)',base:['Lei 8.212/1991, art. 22, I e II','Lei 8.036/1990, art. 15','IN RFB 2.110/2022'],lei:'Contribuições da empresa sobre a folha e depósito do FGTS.'},
cben:{t:'Benefícios',f:'Assistência médica + alimentação + vale-transporte (parte da empresa)',base:['CLT, arts. 457, §2º e 458, §2º','Lei 7.418/1985'],lei:'Benefícios sem natureza salarial não geram encargos.'},
ctot:{t:'Total por mês',f:'Soma de todas as linhas acima',base:['Cálculo do sistema'],lei:'Previsão a 100% da meta. Não inclui rescisão (multa de 40% do FGTS e aviso prévio).'},
cano:{t:'Total por ano',f:'Total por mês × 12',base:['Cálculo do sistema'],lei:'Projeção que repete o mês previsto por 12 meses.'}
});
//FIM_LEIS
function qpLeis(box){
  const p=box.querySelector('#p-custo');if(!p||p.dataset.qpLei)return;p.dataset.qpLei=1;
  let L={...QP_LEIS};
  Auth.client.from('quadro_processos').select('dados').eq('bandeira','Unicesumar').eq('nome','__leis').then(r=>{if(!r.error&&r.data?.[0]?.dados)for(const[k,v]of Object.entries(r.data[0].dados))L[k]={...L[k],...v}},()=>{});
  const pop=document.createElement('div');pop.popover='auto';
  pop.style.cssText='position:fixed;inset:0;margin:auto;width:min(36rem,92vw);height:fit-content;max-height:85vh;overflow:auto;border:2px solid #333;border-radius:.75rem;padding:1rem 1.25rem;font-size:1rem;color:#111;background:#fff';
  document.body.append(pop);
  const el=(tag,txt,css)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(css)e.style.cssText=css;return e};
  const abrir=(k,valor)=>{const d=L[k];if(!d)return;pop.replaceChildren(
    el('h5',d.t,'margin:0 0 .5rem;font-weight:700'),
    el('div','Base legal','font-weight:700'),
    (u=>{(d.base||[]).forEach(b=>{const li=el('li'),url=qpUrl(b),a=el(url?'a':'span',b+(url?' ↗':''));if(url){a.href=url;a.target='_blank';a.rel='noopener noreferrer'}li.append(a);u.append(li)});return u})(el('ul',null,'margin:.25rem 0 .75rem;padding-left:1.25rem')),
    ...(d.f?[el('div','Fórmula de cálculo','font-weight:700'),el('p',d.f,'margin:.25rem 0 .75rem')]:[]),
    el('div','O que diz a lei','font-weight:700'),el('p',d.lei,'margin:.25rem 0 .75rem'),
    el('div','Valor usado neste sistema','font-weight:700'),el('p',valor,'margin:.25rem 0 .75rem'),
    ...(d.obs?[el('div','Atenção','font-weight:700'),el('p',d.obs,'margin:.25rem 0 .75rem')]:[]),
    ...(/^https:\/\/www\.planalto\.gov\.br\//.test(d.link||'')?[(a=>{a.href=d.link;a.target='_blank';a.rel='noopener';return a})(el('a','Ver o texto da lei no Planalto','display:block;margin-bottom:.75rem'))]:[]),
    el('small','Informativo. '+(k in QP_FORMULAS?'Conferido em fontes oficiais em dezembro de 2026. ':'')+'Validar o enquadramento da empresa com o DP ou o jurídico.','color:#555;display:block'));
    pop.showPopover()};
  const aplicar=()=>p.querySelectorAll('label,span[data-lei]').forEach(l=>{
    if(l.querySelector('.qp-lei'))return;const linha=l.dataset.lei,inp=linha?null:l.querySelector('input')||l.parentElement.querySelector('input');if(!linha&&!inp)return;
    const k=linha||inp.dataset.p||inp.dataset.lei||(/^Dias de férias por pessoa/.test(l.textContent.trim())?'dfer':'');if(!L[k])return;
    const b=el('button','i','margin-left:.4rem;width:1.4rem;height:1.4rem;border-radius:50%;border:2px solid #333;background:#fff;color:#000;font-weight:700;font-size:.8rem;line-height:1;padding:0;cursor:pointer');
    b.type='button';b.className='qp-lei';b.title='Base legal';b.setAttribute('aria-label','Base legal: '+L[k].t);
    b.onclick=e=>{e.preventDefault();e.stopPropagation();abrir(k,l.firstChild.textContent.trim()+': '+(inp?inp.value||inp.placeholder:l.nextElementSibling.textContent))};l.append(b)});
  aplicar();new MutationObserver(aplicar).observe(p,{childList:true,subtree:true});
}
