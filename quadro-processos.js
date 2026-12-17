/* Vários processos por bandeira na aba "Necessário": cada processo = cópia dos campos digitáveis (datas, meta, ticket, consultores, feriados...).
   Grava em quadro_processos (RLS: admin e gerente). window.QP_STORE permite demonstrar sem banco. */
function qpResumo(dados,hoje){
  const v=k=>Object.entries(dados).filter(([c])=>JSON.parse(c).k===k).map(([,x])=>x).filter(Boolean);
  const ini=v('ini').sort()[0]||'',fim=v('fim').sort().pop()||'';
  const meta=v('meta').reduce((s,x)=>s+(+String(x).replace(/\./g,'').replace(',','.')||0),0);
  const sit=!ini||!fim?'sem datas':hoje<ini?'futuro':hoje>fim?'encerrado':'em andamento · '+Math.round((Date.parse(hoje)-Date.parse(ini))/(Date.parse(fim)-Date.parse(ini)||1)*100)+'% do período';
  return {ini,fim,meta,sit};
}
async function QuadroProcessos(box){
  const T=()=>Auth.client.from('quadro_processos'),ok=r=>{if(r.error)throw r.error;return r.data};
  const db=window.QP_STORE||{
    listar:async b=>ok(await T().select('nome,dados').eq('bandeira',b)),
    salvar:async(b,nome,dados)=>ok(await T().upsert({bandeira:b,nome,dados,atualizado_em:new Date().toISOString()})),
    excluir:async(b,nome)=>ok(await T().delete().eq('bandeira',b).eq('nome',nome))};
  const br=d=>d?d.split('-').reverse().join('/'):'-';
  for(const col of box.querySelectorAll('#p-sim .col-xl-6')){
    const band=col.querySelector(':scope>.band');if(!band)continue;
    const b=/uniasselvi/i.test(band.textContent)?'Uniasselvi':'Unicesumar';
    const campos=()=>[...col.querySelectorAll('.sim-in')];
    const ler=()=>Object.fromEntries(campos().map(e=>[JSON.stringify({...e.dataset}),e.value]));
    const aplicar=d=>Object.entries(d).forEach(([k,v])=>{const e=campos().find(x=>JSON.stringify({...x.dataset})===k);if(e&&e.value!==v){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}});
    band.insertAdjacentHTML('afterend',`<div class="card mb-3 qp"><div class="card-body">
      <div class="d-flex flex-wrap gap-2 align-items-center"><b>Processo</b><select class="form-select form-select-sm w-auto" aria-label="Processo ${b}"></select>
      <input class="form-control form-control-sm w-auto" maxlength="20" placeholder="Nome (ex.: ${b==='Unicesumar'?'52.2027':'27.2'})" aria-label="Nome do processo ${b}">
      <button type="button" class="btn btn-sm btn-primary">Salvar</button><button type="button" class="btn btn-sm btn-outline-danger">Excluir</button><span class="small" role="status"></span></div>
      <div class="table-responsive mt-2"><table class="table table-sm mb-0"><thead><tr><th>Processo<th>Início<th>Fim<th>Meta<th>Situação</thead><tbody></tbody></table></div></div></div>`);
    const q=col.querySelector('.qp'),sel=q.querySelector('select'),nome=q.querySelector('input'),[bs,bx]=q.querySelectorAll('button'),msg=q.querySelector('[role=status]'),tb=q.querySelector('tbody');
    let lista=[];
    const abrir=n=>{const p=lista.find(x=>x.nome===n);sel.value=nome.value=p?n:'';if(p)aplicar(p.dados)};
    const carregar=async atual=>{
      const hoje=new Date().toLocaleDateString('sv-SE');
      lista=(await db.listar(b)).map(p=>({...p,...qpResumo(p.dados,hoje)})).sort((x,y)=>x.ini.localeCompare(y.ini));
      sel.replaceChildren(new Option('— novo —',''),...lista.map(p=>new Option(p.nome,p.nome)));
      tb.replaceChildren(...lista.map(p=>{const tr=document.createElement('tr');tr.style.cursor='pointer';tr.onclick=()=>abrir(p.nome);
        for(const t of [p.nome,br(p.ini),br(p.fim),p.meta.toLocaleString('pt-BR'),p.sit])tr.insertCell().textContent=t;return tr}));
      abrir(atual??(lista.find(p=>p.sit.startsWith('em andamento'))||lista[0])?.nome);
    };
    const tentar=async(f,txt)=>{try{await f();msg.textContent=txt}catch(e){console.warn('processos',e);msg.textContent='Falha: '+(e.message||e)}};
    sel.onchange=()=>{abrir(sel.value);msg.textContent=''};
    bs.onclick=()=>{const n=nome.value.trim();if(!n)return msg.textContent='Informe o nome do processo.';tentar(async()=>{await db.salvar(b,n,ler());await carregar(n)},'Salvo.')};
    bx.onclick=()=>{const n=sel.value;if(n&&confirm('Excluir o processo '+n+' da '+b+'?'))tentar(async()=>{await db.excluir(b,n);await carregar()},'Excluído.')};
    await tentar(()=>carregar(),'');
  }
}
