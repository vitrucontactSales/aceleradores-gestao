/* Metas Fechamento: bônus por processo. Nomes, salários e valores de regra NÃO ficam aqui:
   vêm de quadro_processos (RLS: só admin e gerente), linhas __fechamento e __vendas (publicada pelo Painel de Vendas). */
function MetasFechamento(box){
const T='Todas',E='Excedentes',ANT='Processo anterior',SEG={EAD:'0',Presencial:'1',Terceiro:'2'};
const sec=document.createElement('section');sec.id='mf';sec.hidden=true;box.after(sec);
let F,V,P=[],Q={},proc,s='EAD',modo=false,pl='plan';
const q=()=>Auth.client.from('quadro_processos'),ok=r=>{if(r.error)throw r.error;return r.data};
const brl=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),int=v=>v.toLocaleString('pt-BR'),sum=a=>a.reduce((x,y)=>x+y,0),pc=v=>v.toFixed(1).replace('.',',')+'%';
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=v=>+String(v??'').replace(/\./g,'').replace(',','.')||0;
const key=n=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/(.)\1/g,'$1').split(' ').slice(0,2).join(' ');
const faixa=(t,x)=>[...t].sort((a,b)=>a[0]-b[0]).filter(f=>x>=f[0]).pop()?.[1]||0;
function mat(L,I){const C=F.cfg;if(!I)return 0;if(C.v.teto>0)L=Math.min(L,Math.floor(I*C.v.teto/100));
  const lim=f=>Math.floor(I*f[0]/100),base=faixa(C.mat.filter(f=>f[2]===T),L/I*100),ex=C.mat.filter(f=>f[2]===E&&L>lim(f)).sort((a,b)=>a[0]-b[0]);
  return base*(ex.length?lim(ex[0]):L)+sum(ex.map((f,i)=>f[1]*((ex[i+1]?lim(ex[i+1]):L)-lim(f))))}
function calc(x){const C=F.cfg,L=x.topo+x.ac,m=mat(L,x.mi),bc=x.sal*faixa(C.conv,x.q?x.topo/x.q*100:0)/100,br=x.rd===''?0:x.sal*faixa(C.reg,x.rd)/100,bq=x.nota===''?0:x.sal*faixa(C.qual,x.nota)/100;return{...x,L,m,bc,br,bq,tot:m+bc+br+bq}}
const doProc=()=>P.find(p=>p.nome===proc)?.dados||{};
const metaSeg=k=>num(doProc()[JSON.stringify({i:SEG[k],k:'meta'})]);
function consultores(k){
  const t=[...box.querySelectorAll('table')].find(t=>/Consultores necess/i.test(t.rows[0]?.innerText||''));
  const r=[...(t?.rows||[])].find(r=>r.cells[0]?.innerText.trim()===k);
  return num(r?.cells[2]?.innerText)||F.cfg.n[k];
}
function nomeFaixa(l,f){const p=l.find(x=>x[0]>f[0]);return p?`Faixa de ${f[0]}% até ${p[0]}%`:`Faixa de ${f[0]}% ou mais`}
function faixaDe(L,I){const C=F.cfg;if(!I)return'Sem meta';if(C.v.teto>0)L=Math.min(L,Math.floor(I*C.v.teto/100));
  const l=C.mat.filter(f=>f[2]===T).sort((a,b)=>a[0]-b[0]),f=l.filter(f=>L/I*100>=f[0]).pop(),x=C.mat.filter(f=>f[2]===E&&L>Math.floor(I*f[0]/100)).sort((a,b)=>a[0]-b[0]).pop();
  return(f?`${nomeFaixa(l,f)} · ${brl(f[1])} por matrícula`:'Abaixo da 1ª faixa')+(x?` · ${brl(x[1])} no que passa de ${x[0]}%`:'')}
function faixaSup(at){const l=[...F.cfg.sup].sort((a,b)=>a[0]-b[0]),f=l.filter(f=>at>=f[0]).pop();return f?`${nomeFaixa(l,f)} · ${brl(f[1])}`:'Abaixo da 1ª faixa'}
function linhas(){
  if(proc===ANT)return F.ant.map(([nome,g,sal,dias,mi,topo,ac,qq,reg,nota])=>calc({nome,g,sal,mi,topo,ac,q:qq,rd:reg/dias,nota}));
  if(!V[proc])return[];
  const plano=metaSeg('EAD')&&Math.ceil(metaSeg('EAD')/consultores('EAD'));
  return V[proc].linhas.filter(l=>l[5]||l[2]||l[3]).map(([nome,g,ac,topo,qq,meta])=>{const m=F.man[proc+'|'+nome]||{},sal=F.sal[key(nome)];
    return calc({nome,g:g.split(' ')[0],ac,topo,q:qq,mi:F.cfg.v.metaPlano&&meta?plano:meta,sal:sal||F.cfg.v.salPad,semSal:!sal,rd:m.rd??'',nota:m.nota??''})});
}
const inp=(p,v)=>`<input type="number" min="0" step="any" data-p="${p}" value="${v}">`;
const campo=(t,h)=>`<label><span>${t}</span>${h}</label>`;
const cartao=(t,h)=>`<div class="ct"><div class="ct-t">${t}</div><div class="ct-c">${h}</div></div>`;
const valor=(t,v)=>`<div class="vl"><span>${t}</span><b>${v}</b></div>`;
const FAIXAS={mat:['Matrícula',['A partir de % da meta','R$ por matrícula','Vale para']],conv:['Conversão',['A partir de %','% do salário']],reg:['Registros por dia',['Média a partir de','% do salário']],qual:['Qualidade',['Nota a partir de','% do salário']],sup:['Supervisor: meta da equipe',['A partir de %','R$']]};
const OUTROS={teto:'Teto % (0 = sem teto)',alvo:'Valor alvo do PBV (R$)',peso:'Analista: peso × salário',salPad:'Salário padrão (R$)',supReg:'Sup.: registros (R$)',supFeed:'Sup.: feedback (R$)',supIQ:'Sup.: volume IQ (R$)',supAbs:'Sup.: absenteísmo (R$)',supTeto:'Sup.: teto (R$)'};
function config(){const C=F.cfg;
  sec.querySelector('.cfg').innerHTML=Object.entries(FAIXAS).map(([k,[t,h]])=>cartao(t,C[k].map((r,i)=>`<div class="fx">${h.map((n,j)=>campo(n,j===2?`<select data-p="${k}.${i}.2">${[T,E].map(o=>`<option ${o===r[2]?'selected':''}>${o}</option>`).join('')}</select>`:inp(`${k}.${i}.${j}`,r[j]))).join('')}<button data-del="${k}.${i}" aria-label="Remover faixa">×</button></div>`).join('')+`<button data-add="${k}">+ faixa</button>`)).join('')
    +cartao('Outros valores',`<div class="fx">${Object.entries(OUTROS).map(([k,t])=>campo(t,inp('v.'+k,C.v[k]))).join('')}</div>`);
}
function draw(){
  sec.querySelector('.pl').hidden=!modo;sec.querySelector('.mi').hidden=modo;sec.querySelector('.band').textContent='Unicesumar · Metas Fechamento '+(modo?'· por mês':'do processo');
  sec.querySelectorAll('[data-mo],[data-s],[data-pl]').forEach(b=>{const d=b.dataset;b.className=(d.mo!==undefined?!!d.mo===modo:d.s?d.s===s:d.pl===pl)?'on':''});
  if(modo&&proc===ANT)proc=P.at(-1)?.nome||ANT;
  const C=F.cfg,abertos=new Set([...sec.querySelectorAll('.saida details[open]')].map(d=>d.dataset.n));
  sec.querySelector('#mfP').innerHTML=[...P.map(p=>p.nome),...(modo?[]:[ANT])].map(p=>`<option ${p===proc?'selected':''}>${esc(p)}</option>`).join('');
  sec.querySelector('#mfM').value=C.v.metaPlano?'1':'0';
  if(modo)return drawMes();
  const R=linhas().sort((a,b)=>b.tot-a.tot);let h='';
  const meta=proc===ANT?0:metaSeg(s),n=consultores(s);
  if(meta&&n){const I=Math.ceil(meta/n);h+=`<h3>Cenários · meta ${int(meta)} · ${n} consultores · ${I} por consultor</h3><div class="cens">`+[30,60,100,120,150].map(p=>{const L=Math.floor(I*p/100);return cartao(p+'%',`<div class="vls">${valor('Vendas por consultor',L)}${valor('Matrícula por consultor',brl(mat(L,I)))}${valor('Vendas do segmento',int(Math.round(meta*p/100)))}${valor('Matrícula da equipe',brl(mat(L,I)*n))}</div>`)}).join('')+'</div>'}
  if(s==='EAD'&&R.length){
    const t=k=>sum(R.map(x=>x[k])),tot=t('tot'),a=C.v.alvo;
    h+=cartao('Total',`<div class="vls">${valor('PBV consultores',brl(tot))}${valor('Vendas',int(t('L')))}${valor('Topo',int(t('topo')))}${valor('Acelerador',int(t('ac')))}${a>0?valor(tot>a?'Acima do alvo':'Sobra do alvo',brl(Math.abs(a-tot))):''}</div>`);
    h+=`<h3>Consultores (${R.length})</h3>`+(proc===ANT?'':`<p class="mut">Vendas do Painel de Vendas em ${new Date(V[proc].em).toLocaleString('pt-BR')}. * salário padrão.</p>`)+R.map(x=>{
      const ed=(f,v)=>proc===ANT?`<b>${f==='rd'?v.toFixed(1):v}</b>`:`<input type="number" min="0" step="any" data-man="${f}" data-n="${esc(x.nome)}" value="${v}">`;
      return `<details data-n="${esc(x.nome)}" ${abertos.has(x.nome)?'open':''}><summary><b>${esc(x.nome)}${x.semSal?' *':''}</b><span><small>Gestor</small>${esc(x.g)}</span><span><small>Vendas / meta</small>${x.L} / ${x.mi}</span><span><small>Atingimento</small>${x.mi?pc(x.L/x.mi*100):'—'}</span><span><small>Faixa de pagamento</small>${faixaDe(x.L,x.mi)}</span><span><small>PBV total</small><b>${brl(x.tot)}</b></span></summary><div class="vls">${valor('Topo',x.topo)}${valor('Acelerador',x.ac)}${valor('Matrícula',brl(x.m))}${valor('Conversão',brl(x.bc))}${valor('Registros',brl(x.br))}${valor('Qualidade',brl(x.bq))}${campo('Registros por dia',ed('rd',x.rd))}${campo('Nota de qualidade',ed('nota',x.nota))}</div></details>`}).join('');
    const gs=[...new Set(R.map(x=>x.g))].filter(Boolean);
    h+='<h3>Supervisores</h3>'+gs.map(g=>{const e=R.filter(x=>x.g===g&&x.mi),at=proc===ANT?F.supAnt[g]||0:e.length?sum(e.map(x=>x.L/x.mi*100))/e.length:0,m=faixa(C.sup,at);
      return cartao(esc(g),`<div class="vls">${valor('Atingimento da equipe',pc(at))}${valor('Faixa de pagamento',faixaSup(at))}${valor('Matrícula',brl(m))}${valor('Total',brl(Math.min(m+C.v.supReg+C.v.supFeed+C.v.supIQ+C.v.supAbs,C.v.supTeto)))}</div>`)}).join('');
    h+='<h3>Analistas</h3>'+F.analistas.map(([nm,sal])=>cartao(esc(nm),`<div class="vls">${valor('Como recebe','Salário × '+C.v.peso.toLocaleString('pt-BR'))}${valor('Salário base',brl(sal))}${valor('Bônus',brl(sal*C.v.peso))}</div>`)).join('');
  } else h+=`<p class="mut">${s==='EAD'?'Sem vendas deste processo: abra o Painel de Vendas sem filtros para publicá-las.':'Ainda sem vendas por consultor neste segmento.'}</p>`;
  sec.querySelector('.saida').innerHTML=h;
}
function pessoas(){const C=['Coordenador de Vendas','Supervisor de Vendas','Analista de Vendas','Assistente EAD','Assistente Presencial','Consultor Terceiro'];
  return C.map((nome,i)=>{const v=k=>box.querySelector(`#p-custo input[data-b="0"][data-i="${i}"][data-k="${k}"]`)?.value;return{nome,plan:num(v('plan')),real:num(v('real'))}})}
function tabela(ms,vend,eq,n,sup){
  if(!ms.length)return'';
  const hoje=new Date().toISOString().slice(0,7),tem=vend.length>0,V2=vend.map(l=>({k:key(l[0]),nome:l[0],g:key(l[1].split(' ')[0]),mes:l[6]}));
  const feito=(l,m)=>tem&&m<=hoje?sum(l.map(x=>x.mes[m]||0)):null,R=[];
  const add=(nome,cargo,f,premio)=>R.push({nome,cargo,premio,c:ms.map(f)});
  const vagas=(lista,qtd,cargo,f,premio)=>{for(let i=lista;i<qtd&&pl==='plan';i++)add('Vaga '+(i-lista+1),cargo,f,premio)};
  const time=x=>({meta:x.me,feito:feito(V2,x.m)});
  (Q.Gerente||[]).forEach(p=>add(p.n,'Gerente',time));
  const S=Q.Supervisor||[];
  S.forEach(p=>{const t=V2.filter(x=>x.g===key(p.n.split(' ')[0]));add(p.n,'Supervisor',x=>t.length?{meta:t.length*x.I,feito:feito(t,x.m)}:{},sup)});
  vagas(S.length,eq[1].plan,'Supervisor',()=>({}),sup);
  const A=Q.Analista||[],med=F.analistas.length?sum(F.analistas.map(a=>a[1]))/F.analistas.length:0,bA=nome=>(F.analistas.find(a=>key(a[0])===key(nome))?.[1]??med)*F.cfg.v.peso;
  A.forEach(p=>add(p.n,'Analista',time,bA(p.n)));
  vagas(A.length,eq[2].plan,'Analista',time,med*F.cfg.v.peso);
  if(s==='Terceiro')add('Equipe terceirizada ('+n+')','Terceiro',x=>({meta:x.me,valor:mat(x.I,x.I)*n}));
  else{
    const cargo='Consultor '+s,C=Q[cargo]||[],usados=new Set();
    const cons=v=>x=>({meta:x.I,valor:mat(x.I,x.I),feito:feito(v,x.m),real:v.length&&x.m<=hoje?mat(feito(v,x.m)||0,x.I):null,fx:v.length&&tem&&x.m<=hoje?faixaDe(feito(v,x.m)||0,x.I):null});
    C.forEach(p=>{const v=V2.filter(x=>x.k===key(p.n));v.forEach(x=>usados.add(x));add(p.n,cargo,v.length||!tem?cons(v):cons([{mes:{}}]))});
    V2.filter(x=>!usados.has(x)).forEach(x=>add(x.nome+' (fora do quadro)',cargo,cons([x])));
    vagas(C.length,n,cargo,x=>({meta:x.I,valor:mat(x.I,x.I)}));
  }
  const cel=c=>c.meta===undefined?'—':`<b>${int(c.meta)}</b>${c.valor!=null?`<small>${brl(c.valor)}</small>`:''}${c.feito!=null?`<small class="ft">feito ${int(c.feito)}${c.real!=null?' · '+brl(c.real):''}</small>`:''}${c.fx?`<small>${c.fx}</small>`:''}`;
  const soma=c=>{const t={};c.forEach(x=>['meta','valor','feito','real'].forEach(k=>{if(x[k]!=null)t[k]=(t[k]||0)+x[k]}));return t};
  const curto=m=>new Date(m+'-15').toLocaleDateString('pt-BR',{month:'short',year:'2-digit'}).replace('. de ','/');
  return `<h3>Todos os funcionários (${R.length})</h3><p class="mut">Em cada mês: meta de vendas, matrícula a 100% e o realizado. O prêmio da liderança é do processo inteiro.</p><div class="tb"><table><thead><tr><th>Funcionário</th><th>Cargo</th>${ms.map(x=>`<th>${curto(x.m)}</th>`).join('')}<th>Total</th><th>Prêmio no processo</th></tr></thead><tbody>${R.map(r=>`<tr><td>${esc(r.nome)}</td><td>${r.cargo}</td>${r.c.map(c=>`<td>${cel(c)}</td>`).join('')}<td>${cel(soma(r.c))}</td><td>${r.premio?brl(r.premio):'—'}</td></tr>`).join('')}</tbody></table></div>`;
}
function drawMes(){
  const C=F.cfg,d=doProc(),g=(k,i)=>d[JSON.stringify(i===undefined?{k}:{i,k})],abertos=new Set([...sec.querySelectorAll('.saida details[open]')].map(x=>x.dataset.n));
  const meta=metaSeg(s),dias=qpUteis(g('ini',SEG[s]),g('fim',SEG[s]),g('fer')||''),eq=pessoas(),n=eq[{EAD:3,Presencial:4,Terceiro:5}[s]][pl]||consultores(s);
  const sai=sec.querySelector('.saida');
  if(!meta||!dias.length||!n){sai.innerHTML='<p class="mut">Informe meta, datas e consultores deste segmento no Planejamento.</p>';return}
  const porMes={};dias.forEach(x=>porMes[x.slice(0,7)]=(porMes[x.slice(0,7)]||0)+1);
  const vend=s==='EAD'?(V[proc]?.linhas||[]).filter(l=>l[6]):[],ms=[];
  let saldo=meta,rest=dias.length,totMat=0;
  const meses=Object.entries(porMes).map(([m,du])=>{
    const aj=F.aj?.[proc+'|'+s+'|'+m],me=aj??Math.round(saldo*du/rest);saldo-=me;rest-=du;
    const I=Math.round(me/n),eqm=mat(I,I)*n;totMat+=eqm;ms.push({m,me,I});
    const feito=sum(vend.map(l=>l[6][m]||0)),nome=new Date(m+'-15').toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
    const cen=[30,60,100,120,150].map(p=>{const L=Math.floor(I*p/100);return cartao(p+'%',`<div class="vls">${valor('Vendas por consultor',L)}${valor('Matrícula por consultor',brl(mat(L,I)))}${valor('Vendas da equipe',int(Math.round(me*p/100)))}${valor('Matrícula da equipe',brl(mat(L,I)*n))}</div>`)}).join('');
    const real=vend.length?`${valor('Realizado',int(feito))}${valor('% da meta',me?pc(feito/me*100):'—')}`:'';
    return `<details data-n="${m}" ${abertos.has(m)?'open':''}><summary><b>${nome}</b><span><small>Dias úteis</small>${du}</span><span><small>Meta da equipe</small>${int(me)}</span><span><small>Meta por consultor</small>${I}</span><span><small>Matrícula da equipe (100%)</small><b>${brl(eqm)}</b></span></summary><div class="vls">${valor('Matrícula por consultor',brl(mat(I,I)))}${real}${campo('Ajustar meta do mês',`<input type="number" min="0" data-aj="${m}" value="${aj??''}" placeholder="${me}">`)}</div><div class="cens">${cen}</div></details>`});
  const sup=Math.min(faixa(C.sup,100)+C.v.supReg+C.v.supFeed+C.v.supIQ+C.v.supAbs,C.v.supTeto);
  sai.innerHTML=cartao('Processo',`<div class="vls">${valor('Meta',int(meta))}${valor('Dias úteis',dias.length)}${valor('Consultores ('+(pl==='plan'?'planejado':'real')+')',n)}${valor('Matrícula da equipe (100%)',brl(totMat))}${saldo?valor(saldo>0?'Meta sem distribuir':'Meta excedida',int(Math.abs(saldo))):''}</div>`)
    +cartao('Equipe',`<div class="vls">${eq.map(c=>valor(c.nome,c[pl])).join('')}</div>`)
    +`<h3>Meses</h3>`+meses.join('')+tabela(ms,vend,eq,n,sup);
}
let t;const salvar=()=>{clearTimeout(t);t=setTimeout(async()=>{const m=sec.querySelector('.msg');try{ok(await q().upsert({bandeira:'Unicesumar',nome:'__fechamento',dados:F,atualizado_em:new Date().toISOString()}));m.textContent='Salvo'}catch(e){m.textContent='Não salvou: '+e.message}},600)};
sec.innerHTML=`<style>#mf{max-width:1240px;margin:0 auto;padding:20px 16px;font-size:1.05rem}#mf[hidden]{display:none}#mf .msg:empty{display:none}#mf [hidden]{display:none!important}
#mf .bar{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;margin-bottom:14px}#mf .bar>label:first-child{width:10rem}#mf .bar .mi select{width:100%}#mf .bar .mi{width:24rem}
#mf .seg{display:flex}#mf .seg button{height:2.8rem;padding:0 1rem;border-radius:0;margin-left:-2px}#mf .seg button:first-child{border-radius:.5rem 0 0 .5rem;margin:0}#mf .seg button:last-child{border-radius:0 .5rem .5rem 0}
#mf .tb{overflow:auto;max-height:70vh;border:2px solid #124e78;border-radius:.75rem;background:#fff}#mf table{border-collapse:collapse;width:100%;margin:0}
#mf th,#mf td{padding:.55rem .7rem;border-bottom:1px solid #d5dde5;text-align:right;white-space:nowrap;vertical-align:top}#mf th{position:sticky;top:0;z-index:1;background:#124e78;color:#fff}
#mf th:first-child,#mf td:first-child{text-align:left;position:sticky;left:0;font-weight:700}#mf td:first-child{background:#fff}#mf th:first-child{z-index:2}#mf td small{display:block;color:#5a6673}#mf td small.ft{color:#0a7a3b;font-weight:700}
#mf .band{background:linear-gradient(90deg,#fff,#0057b8 80%,#00428c);color:#fff;text-align:right;font-weight:700;font-size:1.3rem;padding:14px 24px;border-radius:.5rem;margin-bottom:14px}
#mf h3{font-size:1.25rem;font-weight:700;margin:22px 0 10px;text-transform:none;letter-spacing:normal}
#mf button{border:2px solid #cbd5e1;background:#fff;color:#222;border-radius:.5rem;padding:.55rem 1.4rem;font-size:1.1rem;font-weight:700;cursor:pointer}#mf button.on{background:#124e78;border-color:#124e78;color:#fff}
#mf input,#mf select{width:100%;height:2.8rem;font-size:1.2rem;font-weight:600;padding:.2rem .6rem;border:1px solid #e6d9a8;border-radius:.5rem;background:#fffbeb;color:#222}
#mf label{display:flex;flex-direction:column;justify-content:flex-end;gap:.2rem;font-size:.95rem;font-weight:700;margin:0}
#mf .topo{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;margin-bottom:12px}#mf .topo label{min-width:18rem}
#mf .ct{display:flex;flex-wrap:wrap;border:2px solid #124e78;border-radius:.75rem;overflow:hidden;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.12);margin-bottom:10px}
#mf .ct-t{flex:0 0 11rem;background:#124e78;color:#fff;font-size:1.2rem;font-weight:700;padding:.75rem;display:flex;align-items:center}
#mf .ct-c{flex:1 1 20rem;padding:.75rem}
#mf .fx{display:flex;flex-wrap:wrap;gap:.75rem;align-items:flex-end;margin-bottom:.5rem}#mf .fx label{flex:1 1 10rem}
#mf .vls{display:flex;flex-wrap:wrap;gap:.75rem 2rem;align-items:flex-end}#mf .vl span,#mf summary small{display:block;font-size:.85rem;color:#5a6673;font-weight:600}#mf .vl b{font-size:1.25rem}
#mf .vls label{width:11rem}
#mf details{border:1px solid #d5dde5;border-radius:.6rem;background:#fff;margin-bottom:.5rem}#mf details[open]{border:2px solid #124e78}
#mf summary{display:grid;grid-template-columns:minmax(0,2.4fr) repeat(5,minmax(0,1fr));gap:1rem;align-items:center;padding:.75rem 1rem;cursor:pointer}
#mf details>.vls{padding:1rem;border-top:1px solid #d5dde5;background:#f7f9fb}
#mf .conf>summary{display:block;font-weight:700;font-size:1.2rem}#mf .conf>.cfg{padding:10px}
main{max-width:none!important;margin:0!important}#mf{max-width:none!important;zoom:.9}
#mf .aj dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));gap:.75rem 2rem;margin:0;padding:.25rem 1rem 1rem}#mf .aj dt{font-weight:700;color:#124e78}#mf .aj dd{margin:0}#mf .ex{margin:-4px 0 10px;color:#3d4a57}
#mf .cens{display:grid;grid-template-columns:repeat(auto-fit,minmax(13rem,1fr));gap:10px;margin-bottom:10px}#mf .cens .ct{margin:0;flex-direction:column;flex-wrap:nowrap}#mf .cens .ct-t{flex:0 0 auto;justify-content:center}#mf .cens .ct-c{flex:1}#mf .cens .vls{flex-direction:column;align-items:flex-start}#mf details .cens{padding:10px}
#mf .tb td,#mf .tb th{font-size:1.25rem}#mf .tb td small{font-size:1.05rem}#mf .saida>details>summary{font-size:1.2rem}#mf .saida>details>summary small{font-size:1rem}
#mf .tb td small{white-space:normal;min-width:7rem}#mf .tb td:first-child{white-space:normal;min-width:11rem}
@media(max-width:768px){#mf summary{grid-template-columns:1fr 1fr}#mf .ct-t{flex-basis:100%}}</style>
<div class="band">Unicesumar · Metas Fechamento</div>
<div class="bar">${campo('Processo','<select id="mfP"></select>')}<div class="seg"><button data-mo="">Do processo</button><button data-mo="1">Por mês</button></div><div class="seg">${Object.keys(SEG).map(k=>`<button data-s="${k}">${k}</button>`).join('')}</div><div class="seg pl"><button data-pl="plan">Planejado</button><button data-pl="real">Real</button></div><div class="mi">${campo('Meta individual','<select id="mfM"><option value="0">Painel de Vendas</option><option value="1">Planejamento (meta ÷ consultores)</option></select>')}</div><span class="msg mut" role="status"></span></div>
<details class="conf aj"></details><details class="conf"><summary>Configurar valores</summary><div class="cfg"></div></details><div class="saida"></div>`;
function ajuda(sec){
  const mes=sec.querySelector('[data-mo="1"]').className==='on';
  const G=[['Processo','A campanha de matrículas que está sendo calculada, com data de início e de fim.'],
    ['Do processo','Mostra a campanha inteira, do começo ao fim.'],['Por mês','Divide a meta da campanha pelos dias úteis de cada mês.'],
    ['EAD, Presencial, Terceiro','Os três tipos de equipe: ensino a distância, presencial e empresa parceira.'],
    ['Meta','Quantas vendas precisam ser feitas.'],['Consultor','Quem atende o aluno e faz a venda.'],
    ['Supervisor','Quem cuida de um grupo de consultores.'],['Analista','Quem acompanha os números da equipe toda.'],
    ['Matrícula (R$)','Prêmio em dinheiro pelas matrículas. Quanto mais perto da meta, maior o valor de cada uma.'],
    ['30%, 60%, 100%…','Simulações: quanto se paga se a equipe fizer essa parte da meta.'],
    ...(mes?[['Planejado','Conta a equipe que se pretende ter.'],['Real','Conta a equipe que existe hoje.'],['Feito','Vendas que já aconteceram naquele mês.'],['Vaga','Lugar planejado que ainda não tem pessoa.']]
      :[['Meta individual','A meta de cada consultor: a que está no Painel de Vendas, ou a meta da equipe dividida pelos consultores.'],['Topo e Acelerador','Dois tipos de venda. O total é a soma dos dois.'],['PBV','Total do prêmio da pessoa: matrícula + conversão + registros + qualidade.'],['Conversão','Prêmio pela parte dos interessados qualificados que virou venda.'],['Registros por dia','Média de atendimentos anotados por dia. Também pode gerar prêmio.'],['Qualidade','Nota do atendimento. Também pode gerar prêmio.'],['Atingimento','Quanto da meta já foi feito, em %.']])];
  const d=sec.querySelector('.aj'),x=`<summary>Como ler esta tela</summary><dl>${G.map(([t,v])=>`<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  if(d.dataset.m!==String(mes)){d.innerHTML=x;d.dataset.m=mes}
  const EX={'Cenários':'Cada faixa mostra quanto cada consultor precisa vender e receber se chegar naquela parte da meta.','Consultores':'Uma linha por pessoa. Clique no nome para ver de onde vem cada valor.','Supervisores':'O prêmio depende de quanto a equipe de cada supervisor atingiu da meta.','Analistas':'O prêmio do analista é calculado sobre o salário base.','Meses':'A meta dividida mês a mês. Clique em um mês para ver os detalhes ou mudar a meta.'};
  sec.querySelectorAll('.saida h3').forEach(h=>{const k=Object.keys(EX).find(k=>h.textContent.startsWith(k));if(k&&!h.nextElementSibling?.classList.contains('ex'))h.insertAdjacentHTML('afterend',`<p class="ex">${EX[k]}</p>`)});
}
{const sai=sec.querySelector('.saida'),o=new MutationObserver(()=>{o.disconnect();ajuda(sec);o.observe(sai,{childList:true})});o.observe(sai,{childList:true})}
sec.addEventListener('click',e=>{const d=e.target.dataset;if(!F)return;
  if(d.mo!==undefined){modo=!!d.mo;draw()}
  else if(d.s){s=d.s;draw()}
  else if(d.pl){pl=d.pl;draw()}
  else if(d.add){F.cfg[d.add].push(d.add==='mat'?[0,0,T]:[0,0]);salvar();config();draw()}
  else if(d.del){const[k,i]=d.del.split('.');F.cfg[k].splice(i,1);salvar();config();draw()}});
sec.addEventListener('change',e=>{const el=e.target,d=el.dataset,v=()=>Math.max(0,+el.value||0);
  if(el.id==='mfP'){proc=el.value;return draw()}
  if(el.id==='mfM')F.cfg.v.metaPlano=+el.value;
  else if(d.aj){F.aj??={};const k=proc+'|'+s+'|'+d.aj;if(el.value==='')delete F.aj[k];else F.aj[k]=Math.round(v())}
  else if(d.man)(F.man[proc+'|'+d.n]??={})[d.man]=el.value===''?'':v();
  else if(d.p){const k=d.p.split('.'),u=k.pop(),o=k.reduce((a,x)=>a[x],F.cfg);o[u]=el.tagName==='SELECT'?el.value:v()}
  else return;
  salvar();draw()});
function atualizarVendas(){
  if(sec.querySelector('iframe'))return;
  const f=document.createElement('iframe'),antes=JSON.stringify(V);let n=0;f.hidden=true;f.src='painel.html';sec.append(f);
  const t=setInterval(async()=>{
    const d=(await q().select('dados').eq('bandeira','Unicesumar').eq('nome','__vendas')).data?.[0]?.dados,mudou=d&&JSON.stringify(d)!==antes;
    if(mudou){V=d;draw()}
    if(mudou||++n>=30){clearInterval(t);f.remove()}
  },3000);
}
return{sec,async abrir(){
  try{
    const rows=ok(await q().select('nome,dados').eq('bandeira','Unicesumar')),de=n=>rows.find(r=>r.nome===n)?.dados;
    F=de('__fechamento');V=de('__vendas')||{};Q=de('__equipe')||{};P=rows.filter(r=>!r.nome.startsWith('__'));
    if(!F)throw new Error('configuração não encontrada');
    proc=P.some(p=>p.nome===proc)||proc===ANT?proc:P.at(-1)?.nome||ANT;config();draw();atualizarVendas();
  }catch(e){sec.querySelector('.saida').textContent='Metas Fechamento indisponível: '+e.message}
}};
}
