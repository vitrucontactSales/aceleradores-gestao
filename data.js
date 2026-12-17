/* Fonte de dados: tabelas protegidas portal_* (Supabase) com a sessão de quem está logado; o banco (RLS) decide o que cada perfil vê e altera. */
const dbe=e=>{if(e)throw new Error(e.message||String(e))};
const meId=()=>(Auth.current()||{}).id;
/* Tratativa (aprovação + CPF do aluno + matrícula): portal_tratativas. Cache em memória; set() atualiza a tela na hora e grava em fila (erro → Trat.onerr). */
const Trat={C:{},q:Promise.resolve(),onerr:null,
  cols:'matricula_id,cpf_aluno,matricula_aluno,status,motivo,decidido_por_nome,decidido_em,aud_status,aud_por_nome,aud_em',
  ler(x){this.C[x.matricula_id]={cpf:x.cpf_aluno||'',matricula:x.matricula_aluno||'',status:x.status,motivo:x.motivo||'',por:x.decidido_por_nome||'',em:x.decidido_em||'',aud:x.aud_status,audPor:x.aud_por_nome||'',audEm:x.aud_em||''}},
  async load(){const sb=await Dados.sb();this.C={};for(let o=0;;o+=1000){const{data,error}=await sb.from('portal_tratativas').select(this.cols).order('matricula_id').range(o,o+999);dbe(error);data.forEach(x=>this.ler(x));if(data.length<1000)break}await this.eventos()},
  /* linha do tempo das idas e voltas (portal_tratativas_eventos, só o banco grava) */
  H:{},
  async eventos(id){const sb=await Dados.sb();if(id)delete this.H[id];else this.H={};for(let o=0;;o+=1000){let q=sb.from('portal_tratativas_eventos').select('matricula_id,em,por_nome,perfil,acao,motivo,status,aud_status').order('id').range(o,o+999);if(id)q=q.eq('matricula_id',id);const{data,error}=await q;dbe(error);data.forEach(e=>(this.H[e.matricula_id]=this.H[e.matricula_id]||[]).push(e));if(data.length<1000)break}},
  todos(){return this.C},
  fila(f){return this.q=this.q.then(f).catch(e=>{if(this.onerr)this.onerr('Não foi possível gravar no banco: '+e.message)})},
  set(id,p){this.C[id]={...(this.C[id]||{}),...p};const r={matricula_id:id};if('cpf' in p)r.cpf_aluno=p.cpf;if('matricula' in p)r.matricula_aluno=p.matricula;
    return this.fila(async()=>{const sb=await Dados.sb();dbe((await sb.from('portal_tratativas').upsert(r,{onConflict:'matricula_id'})).error)})},
  decidir(id,status,motivo){return this.fila(async()=>{const sb=await Dados.sb();dbe((await sb.rpc('portal_decidir',{p_id:id,p_status:status,p_motivo:motivo||null})).error);
    const{data,error}=await sb.from('portal_tratativas').select(this.cols).eq('matricula_id',id).single();dbe(error);this.ler(data);await this.eventos(id)})},
  cpfOk(c){c=String(c).replace(/\D/g,'');if(c.length!==11||/^(\d)\1{10}$/.test(c))return false;
    const d=n=>{let s=0;for(let i=0;i<n;i++)s+=c[i]*(n+1-i);return(s*10)%11%10};return d(9)==c[9]&&d(10)==c[10]},
  mask(c){c=String(c||'').replace(/\D/g,'').slice(0,11);return c.replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2')}};
/* Edições (admin/gerente/gestor/supervisor): altera o registro em portal_matriculas e guarda o histórico em portal_matriculas_hist (quem, quando, antes→depois, justificativa). */
const Edic={H:{},
  async load(){const sb=await Dados.sb();this.H={};for(let o=0;;o+=1000){const{data,error}=await sb.from('portal_matriculas_hist').select('matricula_id,em,por_nome,motivo,antes,depois').order('id').range(o,o+999);dbe(error);
    data.forEach(h=>(this.H[h.matricula_id]=this.H[h.matricula_id]||[]).push({em:h.em,por:h.por_nome,motivo:h.motivo,antes:h.antes,depois:h.depois}));if(data.length<1000)break}},
  aplicar(r){return this.H[r.id]?{...r,editado:true}:r},
  hist(id){return this.H[id]||[]},
  async salvar(id,antes,novos,motivo,por){const sb=await Dados.sb(),u={...novos};if('data_pagamento' in u&&!u.data_pagamento)u.data_pagamento=null;
    const a=await sb.from('portal_matriculas').update(u).eq('id',id).select('id');dbe(a.error);if(!a.data.length)throw new Error('Sem permissão para alterar este registro.');
    dbe((await sb.from('portal_matriculas_hist').insert({matricula_id:id,por_nome:por,motivo:motivo||null,antes,depois:novos})).error);
    (this.H[id]=this.H[id]||[]).push({em:new Date().toISOString(),por,motivo,antes,depois:novos})}};
/* Comprovante de pagamento anexado à mão: arquivo no bucket privado "comprovantes" + linha em aceleradores_comprovantes (a mesma tabela do Omnichat).
   Imagem é reduzida (JPEG até 1200px); PDF até 5 MB. */
const Comp={
  get(){return null},
  async ler(f){
    if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){if(f.size>5e6)throw Error('PDF acima de 5 MB: envie como foto ou print.');return f.type==='application/pdf'?f:new Blob([f],{type:'application/pdf'})}
    if(!f.type.startsWith('image/'))throw Error('Envie uma imagem ou um PDF.');
    const b=await createImageBitmap(f),k=Math.min(1,1200/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);
    return await new Promise(ok=>c.toBlob(ok,'image/jpeg',.7))},
  async salvar(id,blob,por){const sb=await Dados.sb(),pdf=blob.type==='application/pdf',path='manual/'+id+'/'+Date.now()+(pdf?'.pdf':'.jpg');
    dbe((await sb.storage.from('comprovantes').upload(path,blob,{contentType:blob.type})).error);
    /* sem .select(): o consultor pode inserir, mas não ler a tabela (RLS), e o retorno derrubava o insert */
    dbe((await sb.from('aceleradores_comprovantes').insert({registro_id:id,arquivo_nome:'manual · '+por,mime:blob.type,tamanho:blob.size,storage_path:path,atendente_omni:null})).error);return null}};
/* Cópia local das matrículas de Graduação: baixa só o que mudou (atualizado_em); se a contagem não bater, baixa tudo de novo. */
const matDB=()=>new Promise((ok,no)=>{const r=indexedDB.open('mat_cache',1);r.onupgradeneeded=()=>r.result.createObjectStore('c');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const matIO=async(modo,fn)=>{try{const d=await matDB();return await new Promise((ok,no)=>{const t=d.transaction('c',modo),q=fn(t.objectStore('c'));t.oncomplete=()=>{d.close();ok(q.result)};t.onerror=()=>no(t.error)})}catch(e){return null}};
async function matriculasGrad(sb){
  const uid=(await sb.auth.getSession()).data.session?.user.id||'',c=await matIO('readonly',s=>s.get(uid));
  const baixa=async desde=>{const l=[];for(let o=0;;o+=1000){let q=sb.from('portal_matriculas').select('id,consultor,candidato,registrado_em,gestor,polo,tipo_curso,data_pagamento,link_conversa,atualizado_em,excluido_em').ilike('tipo_curso','Gradua%');
    q=desde?q.gt('atualizado_em',desde):q.is('excluido_em',null);const{data,error}=await q.order('id').range(o,o+999);if(error)throw error;l.push(...data);if(data.length<1000)return l}};
  const junta=(m,l)=>{for(const r of l)r.excluido_em?m.delete(r.id):m.set(r.id,r);return m};
  let m=new Map((c||[]).map(r=>[r.id,r]));
  if(m.size){const ult=c.reduce((a,r)=>Math.max(a,Date.parse(r.atualizado_em)),0);junta(m,await baixa(new Date(ult-3e5).toISOString())); // 5 min de folga
    const{count,error}=await sb.from('portal_matriculas').select('id',{count:'exact',head:true}).is('excluido_em',null).ilike('tipo_curso','Gradua%');if(error)throw error;
    if(count!==m.size)m=new Map()}
  if(!m.size)junta(m,await baixa());
  const l=[...m.values()].sort((a,b)=>a.id<b.id?-1:1);
  await matIO('readwrite',s=>s.put(l,uid));return l;
}
const Dados={
  async sb(){await Auth.ready;if(!Auth.client)throw new Error('Sem conexão com o Supabase.');return Auth.client},
  async lista(n=300){const sb=await this.sb(),{data,error}=await sb.from('portal_matriculas').select('id,consultor,candidato,data_pagamento,polo,tipo_curso,registrado_em').is('excluido_em',null).order('registrado_em',{ascending:false}).limit(n);dbe(error);return data},   async um(id){const sb=await this.sb(),a=await sb.from('portal_matriculas').select('id,consultor,gestor,candidato,data_pagamento,polo,tipo_curso,link_conversa,observacoes').eq('id',id).single();dbe(a.error);const t=await sb.from('portal_tratativas').select('cpf_aluno').eq('matricula_id',id).maybeSingle();dbe(t.error);return{...a.data,cpf:(t.data&&t.data.cpf_aluno)||''}},   async existeOutro(c,id){const sb=await this.sb(),{data,error}=await sb.from('portal_matriculas').select('id').eq('candidato',c).neq('id',id).is('excluido_em',null).limit(1);dbe(error);return data.length>0},   async salvarCpf(id,cpf,hist){const sb=await this.sb();dbe((await sb.from('portal_tratativas').upsert({matricula_id:id,cpf_aluno:cpf},{onConflict:'matricula_id'})).error);if(hist)dbe((await sb.from('portal_matriculas_hist').insert({matricula_id:id,por_nome:hist.por,motivo:hist.motivo+' [CPF alterado]',antes:{},depois:{cpf:'alterado'}})).error)},
  async renomear(id,c){const sb=await this.sb(),a=await sb.from('portal_matriculas').update({candidato:c}).eq('id',id).select('id');dbe(a.error);if(!a.data.length)throw new Error('Sem permissão.')},
  async existe(c){const sb=await this.sb(),{data,error}=await sb.from('portal_matriculas').select('id').eq('candidato',c).is('excluido_em',null).limit(1);dbe(error);return data.length>0},
  async inserir(r,cpf){const sb=await this.sb(),a=await sb.from('portal_matriculas').insert(r).select('id').single();dbe(a.error);
    if(cpf){const t=await sb.from('portal_tratativas').insert({matricula_id:a.data.id,cpf_aluno:cpf});if(t.error)throw new Error('Matrícula registrada, mas o CPF não foi gravado: '+t.error.message)}return a.data.id},
  async equipe(){const sb=await this.sb(),a=await sb.rpc('portal_equipe'),g=await sb.rpc('portal_gestores');dbe(a.error);dbe(g.error);return{pares:a.data,gestores:g.data}},
  async excluir(id){const sb=await this.sb(),a=await sb.from('portal_matriculas').update({excluido_em:new Date().toISOString()}).eq('id',id).select('id');dbe(a.error);if(!a.data.length)throw new Error('Sem permissão.')},
  async base(fonte){ // fonte: 'real' | 'amostra'
    if(fonte==='real'){
      try{
        const tudo=await matriculasGrad(await this.sb());
        gestorAprender(tudo.map(r=>r.gestor));return {rows:tudo.map(r=>({...r,gestor:gestorNome(r.gestor)})).filter(r=>!gestorFora(r.gestor)),fonte:'real'};
      }catch(e){return {rows:[],fonte:'real',aviso:'Não foi possível ler o banco ('+(e.message||e)+'). Entre novamente ou fale com um administrador.'}}
    }
    return {rows:[],fonte:'real'};
  }
};
