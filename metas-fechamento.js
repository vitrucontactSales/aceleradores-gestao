/* Metas Fechamento: bônus por processo. Nomes, salários e valores de regra NÃO ficam aqui:
   vêm de quadro_processos (RLS: só admin e gerente), linhas __fechamento e __vendas (publicada pelo Painel de Vendas). */
function MetasFechamento(box){
const T='Todas',E='Excedentes',ANT='Processo anterior',SEG={EAD:'0',Presencial:'1',Terceiro:'2'};
const sec=document.createElement('section');sec.id='mf';sec.hidden=true;box.after(sec);
let F,V,P=[],proc,s='EAD';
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
  const C=F.cfg,abertos=new Set([...sec.querySelectorAll('.saida details[open]')].map(d=>d.dataset.n));
  sec.querySelector('#mfP').innerHTML=[...P.map(p=>p.nome),ANT].map(p=>`<option ${p===proc?'selected':''}>${esc(p)}</option>`).join('');
  sec.querySelector('#mfM').value=C.v.metaPlano?'1':'0';
  sec.querySelectorAll('[data-s]').forEach(b=>b.className=b.dataset.s===s?'on':'');
  const R=linhas().sort((a,b)=>b.tot-a.tot);let h='';
  const meta=proc===ANT?0:metaSeg(s),n=consultores(s);
  if(meta&&n){const I=Math.ceil(meta/n);h+=`<h3>Cenários · meta ${int(meta)} · ${n} consultores · ${I} por consultor</h3>`+[30,60,100,120,150].map(p=>{const L=Math.floor(I*p/100);return cartao(p+'%',`<div class="vls">${valor('Vendas por consultor',L)}${valor('Matrícula por consultor',brl(mat(L,I)))}${valor('Vendas do segmento',int(Math.round(meta*p/100)))}${valor('Matrícula da equipe',brl(mat(L,I)*n))}</div>`)}).join('')}
  if(s==='EAD'&&R.length){
    const t=k=>sum(R.map(x=>x[k])),tot=t('tot'),a=C.v.alvo;
    h+=cartao('Total',`<div class="vls">${valor('PBV consultores',brl(tot))}${valor('Vendas',int(t('L')))}${valor('Topo',int(t('topo')))}${valor('Acelerador',int(t('ac')))}${a>0?valor(tot>a?'Acima do alvo':'Sobra do alvo',brl(Math.abs(a-tot))):''}</div>`);
    h+=`<h3>Consultores (${R.length})</h3>`+(proc===ANT?'':`<p class="mut">Vendas do Painel de Vendas em ${new Date(V[proc].em).toLocaleString('pt-BR')}. * salário padrão.</p>`)+R.map(x=>{
      const ed=(f,v)=>proc===ANT?`<b>${f==='rd'?v.toFixed(1):v}</b>`:`<input type="number" min="0" step="any" data-man="${f}" data-n="${esc(x.nome)}" value="${v}">`;
      return `<details data-n="${esc(x.nome)}" ${abertos.has(x.nome)?'open':''}><summary><b>${esc(x.nome)}${x.semSal?' *':''}</b><span><small>Gestor</small>${esc(x.g)}</span><span><small>Vendas / meta</small>${x.L} / ${x.mi}</span><span><small>Atingimento</small>${x.mi?pc(x.L/x.mi*100):'—'}</span><span><small>PBV total</small><b>${brl(x.tot)}</b></span></summary><div class="vls">${valor('Topo',x.topo)}${valor('Acelerador',x.ac)}${valor('Matrícula',brl(x.m))}${valor('Conversão',brl(x.bc))}${valor('Registros',brl(x.br))}${valor('Qualidade',brl(x.bq))}${campo('Registros por dia',ed('rd',x.rd))}${campo('Nota de qualidade',ed('nota',x.nota))}</div></details>`}).join('');
    const gs=[...new Set(R.map(x=>x.g))].filter(Boolean);
    h+='<h3>Supervisores</h3>'+gs.map(g=>{const e=R.filter(x=>x.g===g&&x.mi),at=proc===ANT?F.supAnt[g]||0:e.length?sum(e.map(x=>x.L/x.mi*100))/e.length:0,m=faixa(C.sup,at);
      return cartao(esc(g),`<div class="vls">${valor('Atingimento da equipe',pc(at))}${valor('Matrícula',brl(m))}${valor('Total',brl(Math.min(m+C.v.supReg+C.v.supFeed+C.v.supIQ+C.v.supAbs,C.v.supTeto)))}</div>`)}).join('');
    h+='<h3>Analistas</h3>'+F.analistas.map(([nm,sal])=>cartao(esc(nm),`<div class="vls">${valor('Salário base',brl(sal))}${valor('Bônus',brl(sal*C.v.peso))}</div>`)).join('');
  } else h+=`<p class="mut">${s==='EAD'?'Sem vendas deste processo: abra o Painel de Vendas sem filtros para publicá-las.':'Ainda sem vendas por consultor neste segmento.'}</p>`;
  sec.querySelector('.saida').innerHTML=h;
}
let t;const salvar=()=>{clearTimeout(t);t=setTimeout(async()=>{const m=sec.querySelector('.msg');try{ok(await q().upsert({bandeira:'Unicesumar',nome:'__fechamento',dados:F,atualizado_em:new Date().toISOString()}));m.textContent='Salvo'}catch(e){m.textContent='Não salvou: '+e.message}},600)};
sec.innerHTML=`<style>#mf{max-width:1240px;margin:0 auto;padding:20px 16px;font-size:1.05rem}#mf[hidden]{display:none}#mf .msg:empty{display:none}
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
#mf summary{display:grid;grid-template-columns:minmax(0,2.4fr) repeat(4,minmax(0,1fr));gap:1rem;align-items:center;padding:.75rem 1rem;cursor:pointer}
#mf details>.vls{padding:1rem;border-top:1px solid #d5dde5;background:#f7f9fb}
#mf .conf>summary{display:block;font-weight:700;font-size:1.2rem}#mf .conf>.cfg{padding:10px}
@media(max-width:768px){#mf summary{grid-template-columns:1fr 1fr}#mf .ct-t{flex-basis:100%}}</style>
<div class="band">Unicesumar · Metas Fechamento</div>
<div class="topo">${campo('Processo','<select id="mfP"></select>')}${campo('Meta individual','<select id="mfM"><option value="0">Painel de Vendas</option><option value="1">Planejamento (meta ÷ consultores)</option></select>')}<span class="msg mut" role="status"></span></div>
<div class="topo">${Object.keys(SEG).map(k=>`<button data-s="${k}">${k}</button>`).join('')}</div>
<details class="conf"><summary>Configurar valores</summary><div class="cfg"></div></details><div class="saida"></div>`;
sec.addEventListener('click',e=>{const d=e.target.dataset;if(!F)return;
  if(d.s){s=d.s;draw()}
  else if(d.add){F.cfg[d.add].push(d.add==='mat'?[0,0,T]:[0,0]);salvar();config();draw()}
  else if(d.del){const[k,i]=d.del.split('.');F.cfg[k].splice(i,1);salvar();config();draw()}});
sec.addEventListener('change',e=>{const el=e.target,d=el.dataset,v=()=>Math.max(0,+el.value||0);
  if(el.id==='mfP'){proc=el.value;return draw()}
  if(el.id==='mfM')F.cfg.v.metaPlano=+el.value;
  else if(d.man)(F.man[proc+'|'+d.n]??={})[d.man]=el.value===''?'':v();
  else if(d.p){const k=d.p.split('.'),u=k.pop(),o=k.reduce((a,x)=>a[x],F.cfg);o[u]=el.tagName==='SELECT'?el.value:v()}
  else return;
  salvar();draw()});
return{sec,async abrir(){
  try{
    const rows=ok(await q().select('nome,dados').eq('bandeira','Unicesumar')),de=n=>rows.find(r=>r.nome===n)?.dados;
    F=de('__fechamento');V=de('__vendas')||{};P=rows.filter(r=>!r.nome.startsWith('__'));
    if(!F)throw new Error('configuração não encontrada');
    proc=P.some(p=>p.nome===proc)||proc===ANT?proc:P.at(-1)?.nome||ANT;config();draw();
  }catch(e){sec.querySelector('.saida').textContent='Metas Fechamento indisponível: '+e.message}
}};
}
