/* Cálculo e slides da Terceira. Sem números aqui: tudo vem do banco (portal_metas), protegido por login. */
function diasUteis(ini,fim,feriados){
  const out=[],f=new Set(String(feriados).split(/[,;\s]+/));
  for(let t=Date.parse(ini),e=Date.parse(fim);t<=e;t+=864e5){
    const d=new Date(t),iso=d.toISOString().slice(0,10);
    if(d.getUTCDay()%6&&!f.has(iso))out.push(iso);
  }
  return out;
}
function terceiraCalc(c){
  const t=c.terceiraReal,chave=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
  const venderam=new Set(t.consultores.map(l=>chave(l[0])));
  const L=[...t.consultores,...(c.terceiraEquipe||[]).filter(n=>!venderam.has(chave(n))).map(n=>[n,0])];
  const dias=diasUteis(c.inicio,c.fim,c.feriados),n=dias.length,hc=c.hcTerceira,porHC=n*c.diaTerceira;
  const esp=c.diaTerceira*dias.filter(d=>d<=t.data).length,vendas=L.reduce((s,l)=>s+l[1],0),meses={};
  dias.forEach(d=>{const m=meses[d.slice(0,7)]??={dias:0,meta:0};m.dias++;m.meta+=hc*c.diaTerceira});
  const ck=[[.3,c.ck1],[.6,c.ck2],[1,c.fim]].map(([p,ate])=>{
    const cada=Math.ceil(porHC*p-1e-9),rest=dias.filter(d=>d>t.data&&d<=ate).length;
    return {p,ate,cada,rest,meta:cada*hc,falta:Math.max(0,cada*hc-vendas)};
  });
  return {t,L,n,hc,porHC,esp,vendas,ck,meses,meta:porHC*hc};
}
function slidesTerceira(c,bandeira){
  const r=terceiraCalc(c),f=(v,d=0)=>v.toLocaleString('pt-BR',{maximumFractionDigits:d}),data=d=>esc(d.split('-').reverse().join('/'));
  const dia=k=>k.rest&&r.hc?f(k.falta/k.rest/r.hc,1):'—',pct=(a,b)=>b?f(a/b*100,1)+'%':'—';
  const card=(t,n,x,cls='')=>`<div class="card ${cls}"><h3>${t}</h3><p class="num">${n}</p><p>${x}</p></div>`;
  const tabela=(cab,linhas)=>`<table><tr>${cab.map(h=>`<th>${h}</th>`).join('')}</tr>${linhas.map(l=>`<tr>${l.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</table>`;
  const meses=Object.entries(r.meses),maior=Math.max(...meses.map(([,v])=>v.meta));
  return [
    `<section class="dark"><img src="LOGO" alt="${esc(bandeira)}" width="546" height="100"><div style="flex:1"></div><p class="eye">SALES · PROCESSO ${esc(c.processo)}</p><h1>Meta da Terceira<br>${esc(bandeira)} EAD</h1><p class="soft" style="margin-top:32px">De ${data(c.inicio)} a ${data(c.fim)}, de segunda a sexta</p></section>`,
    `<section><p class="eye">A META DO PROCESSO</p><h2>${f(r.meta)} matrículas na Terceira</h2><div class="row">${card('Consultores',f(r.hc),'na operação')}${card('Por consultor',f(c.diaTerceira,1),'vendas por dia útil')}${card('No processo',f(r.porHC),r.n+' dias úteis por consultor','hi')}</div></section>`,
    `<section><p class="eye">CHECKPOINTS · POR CONSULTOR</p><h2>Três datas para acompanhar</h2><div class="row">${r.ck.map(k=>card(k.p*100+'%',f(k.cada),`vendas até ${data(k.ate)}<br>Equipe: ${f(k.meta)}`)).join('')}</div></section>`,
    `<section><p class="eye">MÊS A MÊS</p><h2>Meta da Terceira por mês</h2><div class="barras">${meses.map(([m,v])=>`<div class="col"><p><b>${f(v.meta)}</b></p><div class="bar" style="height:${Math.round(v.meta/maior*380)}px"></div><p>${m.split('-').reverse().join('/')} · ${v.dias} dias</p></div>`).join('')}</div></section>`,
    `<section class="dark"><p class="eye">ONDE ESTAMOS · ${data(c.inicio)} A ${data(r.t.data)}</p><h2>${pct(r.vendas,r.esp*r.hc)} do esperado até aqui</h2><div class="row">${card('Vendas',f(r.vendas),'no processo atual','hi')}${card('Esperado',f(r.esp*r.hc),'até a data','hi')}${card('% da meta total',pct(r.vendas,r.meta),'de '+f(r.meta),'hi')}</div><p class="foot">Atualizado em ${esc(r.t.atualizado||'')}</p></section>`,
    `<section><p class="eye">O QUE FALTA</p><h2>Ritmo necessário</h2>${tabela(['Checkpoint','Data','Meta','Falta','Por consultor / dia'],r.ck.map(k=>[k.p*100+'%',data(k.ate),f(k.meta),f(k.falta),dia(k)]))}</section>`,
    `<section><p class="eye">DESTAQUES</p><h2>Os 8 maiores resultados</h2>${tabela(['Consultor','Vendas','% do esperado'],[...r.L].sort((a,b)=>b[1]-a[1]).slice(0,8).map(([n,v])=>[esc(n),f(v),pct(v,r.esp)])).replace('<table>','<table class="compacta">')}</section>`
  ];
}
