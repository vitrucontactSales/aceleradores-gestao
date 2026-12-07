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

/* Conferência da planilha da terceira × BI (Topo) × Acelerador × OmniChat. Roda no navegador; só guarda nome do consultor, datas, contagens e o nº do candidato das duplicadas. */
const nzT=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/\s+/g,' ').trim();
/* abas = {nome:[[célula]]} com datas em número de série do Excel ou texto dd/mm/aaaa */
function lerTerceira(abas){
  const out=[],iso=v=>{
    if(typeof v==='number')return v>0?new Date((Math.floor(v)-25569)*864e5).toISOString().slice(0,10):'';
    const m=String(v??'').match(/^\s*(\d\d?)\/(\d\d?)\/(\d{4})/);
    return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:'';
  };
  for(const [nome,L] of Object.entries(abas)){
    if(!/^UNICESUMAR GRADUA/.test(nzT(nome))||!L.length)continue;
    const cab=L[0].map(nzT),col=n=>cab.findIndex(h=>h.startsWith(n)),d=col('DATA'),r=col('RESPONSAVEL'),k=col('CANDIDATO');
    if(d<0||r<0||k<0)throw new Error(`Aba "${nome}": faltam as colunas Data, Responsavel ou Candidato.`);
    for(const l of L.slice(1)){
      const data=iso(l[d]),cons=String(l[r]??'').replace(/\s+/g,' ').trim();
      if(data&&cons)out.push({d:data,c:cons,id:String(l[k]??'').trim()});
    }
  }
  return out;
}
/* matriculas = portal_matriculas ativas; topo = linhas do BI; omni = linhas do OmniChat */
function conferirTerceira(vendas,matriculas,topo,omni,c){
  const L=vendas.filter(v=>v.d>=c.inicio&&v.d<=c.fim).sort((a,b)=>a.d.localeCompare(b.d));
  if(!L.length)throw new Error('Nenhuma venda no período do processo. Confira se é a planilha certa.');
  /* interno = consultor cuja maioria das matrículas no Acelerador tem gestor */
  const cont={};
  for(const m of matriculas){const o=cont[nzT(m.consultor)]??={},g=String(m.gestor||'').trim()?1:0;o[g]=(o[g]||0)+1}
  const interno=n=>{const o=cont[nzT(n)];return !!o&&(o[1]||0)>(o[0]||0)};
  const acel=new Map(),bi=new Map();
  for(const m of matriculas)if(interno(m.consultor))acel.set(String(m.candidato||'').trim(),m.consultor);
  for(const t of topo)if(t.mat)bi.set(String(t.id).trim(),t.nome);
  const vistos=new Map(),nomes=new Map(),cons=new Map(),diario=new Map(),dup=[];
  for(const v of L){
    const nome=nomes.get(nzT(v.c))??nomes.set(nzT(v.c),v.c).get(nzT(v.c)),ok=/^20275\d{6}$/.test(v.id);
    let tipo='inval',outro='';
    if(ok){
      if(vistos.has(v.id)){tipo='repetida';outro=vistos.get(v.id)}
      else if(acel.has(v.id)){tipo='interna';outro=acel.get(v.id)+' (Acelerador)'}
      else if(bi.has(v.id)&&interno(bi.get(v.id))){tipo='interna';outro=bi.get(v.id)+' (BI)'}
      else tipo=bi.has(v.id)?'bi':'nao';
      if(!vistos.has(v.id))vistos.set(v.id,nome);
    }
    const o=cons.get(nome)??cons.set(nome,{nome,planilha:0,repetida:0,interna:0,bi:0,nao:0,inval:0,omni:null}).get(nome);
    o.planilha++;o[tipo]++;
    if(tipo==='repetida'||tipo==='interna')dup.push([v.d,nome,v.id,tipo,outro]);
    else diario.set(v.d+'|'+nome,(diario.get(v.d+'|'+nome)||0)+1);
  }
  /* OmniChat: só filas de graduação; login ligado quando casa com um único nome. ponytail: cópia da regra de relatorio.html, unificar se ela mudar */
  const data=L.at(-1).d,grad=q=>/GRADUA?[CÇ][AÃ]O|ENFERMAGEM|MEDICINA/i.test(q)&&!/P[ÓO]S[ -]?(GRADU|H[IÍ]B)/i.test(q);
  const liga=login=>{
    const t=nzT(String(login).replace(/^ext\./i,'').replace(/[._-]+/g,' ')).split(' ');
    const m=[...cons.keys()].filter(n=>{const w=nzT(n).split(' ');return t.length>1&&t.every(p=>w.includes(p)||w.some((a,i)=>w.slice(i+1).some(b=>p===a[0]+b)))});
    return m.length===1?cons.get(m[0]):null;
  };
  for(const [d,fila,,login,,v] of omni){
    if(d<c.inicio||d>data||!login)continue;
    const o=liga(login);
    if(o)o.omni=(o.omni||0)+(grad(fila)?v:0);
  }
  const lista=[...cons.values()].sort((a,b)=>b.planilha-a.planilha),soma=k=>lista.reduce((s,x)=>s+x[k],0);
  return {
    data,
    consultores:lista.map(x=>[x.nome,x.planilha-x.repetida-x.interna]),
    diario:[...diario].map(([k,n])=>[...k.split('|'),n]),
    conf:{linhas:L.length,repetida:soma('repetida'),interna:soma('interna'),bi:soma('bi'),nao:soma('nao'),inval:soma('inval'),
      biAte:topo.reduce((a,t)=>t.date>a?t.date:a,''),cons:lista,dup}
  };
}
