/* Auth real (Supabase Auth + tabela portal_perfis). Quem pode o quê é decidido pelo BANCO (RLS);
   o perfil guardado no navegador só serve para montar a tela. A chave abaixo é a pública (publishable). */
(function(){
const URL='https://wfequjtoutpqvfyjdrvo.supabase.co',KEY='sb_publishable_NYXnlMO9SZc4Sg3zxPCZtw_Uto0gecQ',SK='sb-'+URL.split('//')[1].split('.')[0]+'-auth-token',CK='portal_me',CDN='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
  PERFIS=['admin','gerente','gestor','supervisor','analista','consultor'],
  // perfil efetivo nas telas: supervisor=gestor (equipe própria), gerente=admin (sem criar admin), analista=admin só leitura (ro)
  EFET={supervisor:'gestor',gerente:'admin',analista:'admin'},
  GER={admin:['gerente','gestor','supervisor','analista','consultor'],gerente:['gestor','supervisor','analista','consultor'],gestor:['consultor'],supervisor:['consultor']};
const ler=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
let C;
const lib=()=>window.supabase?Promise.resolve():new Promise((ok,er)=>{const s=document.createElement('script');s.src=CDN;s.onload=ok;s.onerror=()=>er(new Error('Sem acesso ao Supabase.'));document.head.appendChild(s)});
const novo=o=>window.supabase.createClient(URL,KEY,o),cli=()=>C||(window.supabase?(C=novo({auth:{persistSession:true,autoRefreshToken:true}})):undefined);
const msg=e=>{const t=String(e&&e.message||e);return /Invalid login/i.test(t)?'E-mail ou senha incorretos.':/already registered/i.test(t)?'Este e-mail já está cadastrado.':/Password should/i.test(t)?'A senha precisa de pelo menos 8 caracteres.':/rate limit/i.test(t)?'Muitas tentativas. Aguarde alguns minutos.':t};
const limpo=(u,raw)=>u&&({id:u.id,email:u.email,nome:u.nome,perfil:raw?u.perfil:(EFET[u.perfil]||u.perfil),cargo:u.perfil,ro:u.perfil==='analista',status:u.status,perfil_solicitado:u.perfil_solicitado,criado_em:u.criado_em});
async function carregaPerfil(id){const {data,error}=await C.from('portal_perfis').select('id,email,nome,perfil,status,perfil_solicitado,criado_em').eq('id',id).maybeSingle();if(error)throw error;return data}
if(/type=recovery/.test(location.hash)&&!/login\.html$/.test(location.pathname))location.replace('login.html'+location.hash);const limparCache=()=>{localStorage.removeItem(CK);try{sessionStorage.removeItem('dash_auth')}catch(e){}};
const Auth={
  get client(){return cli()},
  ready:(async()=>{
    try{await lib();cli();
      const {data:{session}}=await C.auth.getSession();
      if(!session){limparCache();return}
      const p=await carregaPerfil(session.user.id);
      if(!p||p.status!=='ativo'){limparCache();localStorage.removeItem(SK);return}
      localStorage.setItem(CK,JSON.stringify(p))}
    catch(e){console.warn('auth',e)} // offline: mantém o cache só para desenhar a tela; o banco continua barrando
  })(),
  async resetSenha(email){await this.ready;email=(email||'').trim().toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))throw new Error('E-mail inválido.');const {error}=await C.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname.replace(/[^/]*$/,'')+'login.html'});if(error)throw error},async novaSenha(senha){await this.ready;if((senha||'').length<8)throw new Error('Mínimo de 8 caracteres.');const {error}=await C.auth.updateUser({password:senha});if(error)throw error},async signUp({email,senha,nome,perfilSolicitado}){
    await this.ready; email=(email||'').trim().toLowerCase(); nome=(nome||'').trim();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('E-mail inválido.');
    if(!nome) throw new Error('Informe o nome completo.');
    if((senha||'').length<8) throw new Error('A senha precisa de pelo menos 8 caracteres.');
    // todo cadastro nasce consultor/pendente (trigger no banco); o perfil pedido é só um pedido
    const {error}=await C.auth.signUp({email,password:senha,options:{data:{nome,perfil_solicitado:PERFIS.includes(perfilSolicitado)?perfilSolicitado:null}}});
    if(error) throw new Error(msg(error));
    localStorage.removeItem(SK);try{await C.auth.signOut({scope:'local'})}catch(e){} limparCache(); return {pendente:true}
  },
  async signIn(email,senha){
    await this.ready;
    const {data,error}=await C.auth.signInWithPassword({email:(email||'').trim().toLowerCase(),password:senha||''});
    if(error) throw new Error(msg(error));
    const p=await carregaPerfil(data.user.id).catch(()=>null);
    if(!p||p.status!=='ativo'){const st=p&&p.status;await C.auth.signOut({scope:'local'});limparCache();
      throw new Error(st==='bloqueado'?'Acesso bloqueado. Fale com um administrador.':'Cadastro aguardando aprovação de um administrador.')}
    localStorage.setItem(CK,JSON.stringify(p));
    try{if(p.perfil!=='consultor')sessionStorage.setItem('dash_auth','1');else sessionStorage.removeItem('dash_auth');sessionStorage.setItem('painel_nome',p.nome)}catch(e){}
    return limpo(p)
  },
  signOut(){localStorage.removeItem(SK);limparCache();try{sessionStorage.removeItem('painel_nome');Object.keys(sessionStorage).filter(k=>k.startsWith('st:')).forEach(k=>sessionStorage.removeItem(k))}catch(e){}if(C)C.auth.signOut({scope:'local'}).catch(()=>{})},
  // síncrono (cache do perfil): as páginas desenham a tela com ele; os dados em si só saem do banco com sessão válida
  current(){if(!localStorage.getItem(SK))return null;const p=ler(CK);return p&&p.status==='ativo'?limpo(p):null},
  // guarda de rota: sem sessão → login; perfil errado → início
  require(perfis){const u=this.current(); if(!u){location.replace('login.html');throw new Error('sem sessão')}
    if(perfis&&!perfis.includes(u.perfil)||u.ro&&!/(\/|index\.html|dashboard\.html|painel\.html|tratativas\.html|relatorio\.html|porques\.html|metas\.html|apresentacao\.html|sistemas\.html|uniasselvi(-bi)?\.html|auditoria\.html|omnichat\.html|formulario\.html)$/.test(location.pathname)){location.replace('index.html');throw new Error('sem permissão')} return u},
  // quem gerencia quem (o banco aplica a mesma regra em portal_set_user / portal_del_user)
  gerencia(me,alvo){return !!me&&(GER[me.cargo]||[]).includes(alvo)},
  async listUsers(){await this.ready;const me=this.current(); if(!me||me.ro||!['admin','gestor'].includes(me.perfil)) throw new Error('Sem permissão.');
    const {data,error}=await C.from('portal_perfis').select('id,email,nome,perfil,status,perfil_solicitado,criado_em').order('nome');if(error)throw new Error(msg(error));return data.map(u=>limpo(u,true))},
  async createUser({nome,email,senha,perfil}){await this.ready;const me=this.current(); if(!this.gerencia(me,perfil)) throw new Error('Seu perfil não pode cadastrar '+perfil+'.');
    email=(email||'').trim().toLowerCase(); nome=(nome||'').trim();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('E-mail inválido.'); if(!nome) throw new Error('Informe o nome completo.');
    if((senha||'').length<8) throw new Error('A senha precisa de pelo menos 8 caracteres.');
    const c2=novo({auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'portal_tmp'}}); // 2º cliente: não troca a sessão de quem está logado
    const {data,error}=await c2.auth.signUp({email,password:senha,options:{data:{nome,perfil_solicitado:perfil}}});
    if(error) throw new Error(msg(error)); if(!data.user||!(data.user.identities||[]).length) throw new Error('Este e-mail já está cadastrado.');
    const r=await C.rpc('portal_set_user',{p_id:data.user.id,p_perfil:perfil,p_status:'ativo',p_nome:nome}); if(r.error) throw new Error(msg(r.error))},
  async listConvites(){await this.ready;const {data,error}=await C.from('portal_convites').select('email,nome,perfil,bandeira,convidado_em').order('nome');if(error)throw new Error(msg(error));return data},
  async editarConvite(old,{nome,email,perfil,bandeira}){await this.ready;email=(email||'').trim().toLowerCase();nome=(nome||'').trim();if(!/^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(email))throw new Error('E-mail inválido.');if(!nome)throw new Error('Informe o nome.');const {data,error}=await C.from('portal_convites').update({nome,email,perfil:(perfil||'').trim(),bandeira:(bandeira||'').trim()}).eq('email',old).select('email');if(error)throw new Error(msg(error));if(!data||!data.length)throw new Error('Sem permissão para editar este convite.')},async marcarConvites(emails){await this.ready;const {error}=await C.from('portal_convites').update({convidado_em:new Date().toISOString(),convidado_por:this.current().id}).in('email',emails);if(error)throw new Error(msg(error))},
  async deleteUser(id){await this.ready;const r=await C.rpc('portal_del_user',{p_id:id}); if(r.error) throw new Error(msg(r.error))},
  async setUser(id,{perfil,status,nome}){await this.ready;const r=await C.rpc('portal_set_user',{p_id:id,p_perfil:perfil||null,p_status:status||null,p_nome:nome||null}); if(r.error) throw new Error(msg(r.error))}
};
window.Auth=Auth;
})();

/* Estado da sessão + processo atual + atualização automática (vale para todas as páginas).
   sessionStorage: os filtros ficam ao trocar de página e somem ao fechar o navegador ou sair. */
(function(){
const PG=location.pathname.split('/').pop()||'index.html';
const CAMPOS={'dashboard.html':'fp fg fc de ate','painel.html':'fCiclo ini fim fGestor fCons fEquipe fAluno hideNoG q soAtivos cicSel mdVis mdDia mdSem mdMes mpProc mpSim inDia disPrio disStatus disOrigem',
  'tratativas.html':'fp fg fc nc cp mt fs fo fq fx fa','formulario.html':'busca fCons fData','relatorio.html':'proc tipo qual ate fonte ges','relatorio-uniasselvi.html':'proc tipo qual ate fonte ges',
  'index.html':'ref cmpF','admin.html':'fEq hFiltro','porques.html':'filtro de ate','uniasselvi.html':'mod'};
const ABAS={'painel.html':['data-t'],'dashboard.html':['data-p'],'index.html':['data-p','data-pn'],'relatorio.html':['id'],'metas.html':['data-aba'],'admin.html':['data-aba'],'sistemas.html':['data-aba'],'tratativas.html':['data-s']};
const ids=(CAMPOS[PG]||'').split(' ').filter(Boolean),abas=ABAS[PG]||[],K='st:'+PG,$=i=>document.getElementById(i),marca=e=>e.type==='checkbox';
const ler=()=>{try{return JSON.parse(sessionStorage.getItem(K))||{}}catch(e){return{}}},gravar=s=>{try{sessionStorage.setItem(K,JSON.stringify(s))}catch(e){}};
const salvo=ler(),pend=new Set(ids),abaPend=new Set(abas.filter(a=>salvo['@'+a]!=null));
const pronto=()=>PG==='painel.html'?/banco lido/.test(($('shInfo')||{}).textContent||''):PG==='dashboard.html'?!!$('fg')&&$('fg').options.length>1:true;
// padrão de abertura = processo atual (só quando o usuário ainda não escolheu nada nesta sessão)
const padrao=id=>{if(PG==='dashboard.html'&&id==='fp'&&typeof Proc!=='undefined')return (Proc.atual()||{}).rot;if(PG==='painel.html'&&id==='fCiclo')return $('cicSel')&&$('cicSel').value};
const dispara=e=>['input','change'].forEach(t=>e.dispatchEvent(new Event(t,{bubbles:true})));
let rolou=false,n=0;
const restaura=setInterval(()=>{
  if(++n>150)return clearInterval(restaura); if(!pronto())return;
  abaPend.forEach(a=>{const v=String(salvo['@'+a]),el=[...document.querySelectorAll('['+a+']')].find(x=>x.getAttribute(a)===v&&(a!=='id'||/^a[vo]$/.test(v)));if(el){el.click();abaPend.delete(a)}});
  for(const id of [...pend]){const e=$(id),v=salvo[id]!==undefined?salvo[id]:padrao(id);
    if(v===undefined||v===''&&salvo[id]===undefined){const temPadrao=PG==='dashboard.html'&&id==='fp'||PG==='painel.html'&&id==='fCiclo';if(e&&(!temPadrao||n>10))pend.delete(id);continue}
    if(!e||e.tagName==='SELECT'&&![...e.options].some(o=>o.value===String(v)))continue;
    pend.delete(id);
    if(marca(e)){if(e.checked!==v){e.checked=v;dispara(e)}}else if(e.value!==String(v)){e.value=v;dispara(e)}}
  if(!rolou&&salvo['@y']&&n>3){rolou=true;scrollTo(0,salvo['@y'])}
},400);
const foto=()=>{const s=ler();ids.forEach(i=>{const e=$(i);if(e&&!pend.has(i))s[i]=marca(e)?e.checked:e.value});gravar(s)};

/* ---- atualização automática ---- */
let toque=Date.now(),usou=0,sujo=false,velho=false,lido=Date.now();
['input','change','click','keydown'].forEach(t=>addEventListener(t,ev=>{if(!ev.isTrusted)return;toque=usou=Date.now();
  const e=ev.target;if((t==='input'||t==='change')&&e.matches&&e.matches('input,select,textarea')){pend.delete(e.id);if(!ids.includes(e.id))sujo=true}
  if(t==='click'){const b=e.closest&&e.closest('button,a,[role=tab]');if(b)abas.forEach(a=>{const v=b.getAttribute(a);if(v!=null&&(a!=='id'||/^a[vo]$/.test(v))){const s=ler();s['@'+a]=v;abaPend.delete(a);gravar(s)}})}
  setTimeout(foto,0)},true));
addEventListener('pagehide',()=>{foto();const s=ler();s['@y']=scrollY;gravar(s)});

const canal=window.BroadcastChannel?new BroadcastChannel('contact-sales'):null;
if(canal)canal.onmessage=()=>{velho=true};
const RPC=/\/rpc\/(portal_decidir|portal_set_user|portal_del_user|portal_membro_set|portal_historico_registra|portal_historico_remove|uniasselvi_dono)\b/,original=window.fetch.bind(window);
window.fetch=async(u,o)=>{const r=await original(u,o),url=String(u&&u.url||u),m=String(o&&o.method||u&&u.method||'GET').toUpperCase();
  // só avisa gravação feita por ação do usuário (evita páginas se recarregando em círculo)
  if(r.ok&&m!=='GET'&&m!=='HEAD'&&Date.now()-usou<60000&&(RPC.test(url)||/\/(rest|storage)\/v1\/(?!rpc\/)/.test(url))){sujo=false;if(canal)canal.postMessage(1)}
  return r};
const MANUAL=['login.html','base.html','cpf.html','uniasselvi.html','uniasselvi-bi.html','omnichat.html','coletor.html','apresentacao.html'];
function atualiza(){
  const a=document.activeElement;
  if(document.hidden||sujo||pend.size&&n<15||MANUAL.includes(PG)||document.querySelector('dialog[open]')||a&&a.matches('input:not([type=checkbox]):not([type=radio]),textarea,select')||Date.now()-toque<5000||!velho&&(Date.now()-lido<120000||Date.now()-toque<30000))return;
  velho=false;lido=Date.now();foto();
  if(PG==='painel.html'&&$('btnSb'))$('btnSb').click();else if(PG==='dashboard.html'&&typeof carregar==='function')carregar();else{const s=ler();s['@y']=scrollY;gravar(s);location.reload()}
}
setInterval(atualiza,3000);
})();
