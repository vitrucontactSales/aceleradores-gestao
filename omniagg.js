/* Totais do CSV de conversas do OmniChat: só contagens por dia/equipe/origem/login; nome, CPF e telefone de cliente não são guardados. */
window.OmniAgg=(()=>{
const VENDA=/matr[ií]culas? realizada|venda conclu/i,ORI=['Inbound','Outbound'];
const GRp=/GRADUA?[CÇ][AÃ]O|ENFERMAGEM|MEDICINA/i,POSp=/P[ÓO]S[ -]?(GRADU|H[IÍ]B)/i;
// hora de início/fim do dia por atendente (Brasília): o CSV vem em UTC
function brt(s){let mi=+s.slice(11,13)*60+ +s.slice(14,16)-180,d=s.slice(0,10);if(mi<0){mi+=1440;d=new Date(Date.parse(d+'T00:00:00Z')-864e5).toISOString().slice(0,10)}return[d,mi]}
function ponto(m,x){const q=String(x.assigned_to_team_name||''),g=GRp.test(q)&&!POSp.test(q)?1:0,ok=e=>e.includes('@')&&!e.endsWith('@omni.bot'),em=v=>String(v||'').trim().toLowerCase();
 for(const[p,t]of[[x.contacted_by,x.contacted_at],[x.replied_by,x.replied_at],[x.finished_by,x.finished_at]]){const e=em(p);if(!ok(e)||!/^\d{4}-\d\d-\d\d \d\d:\d\d/.test(t||''))continue;const[d,mi]=brt(t),k=d+'\t'+e,a=m.p.get(k)||[1440,-1,0,0,0];a[0]=Math.min(a[0],mi);a[1]=Math.max(a[1],mi);a[2]++;m.p.set(k,a)}
 const o=em(x.contacted_by||x.replied_by||x.finished_by);if(ok(o)){const k=brt(x.created_at)[0]+'\t'+o,a=m.p.get(k)||[1440,-1,0,0,0];a[3]++;a[4]+=g;m.p.set(k,a)}}
const juntaPonto=(ant,novo)=>{const q=l=>l.reduce((o,x)=>(o[x[0]]=(o[x[0]]||0)+x[5],o),{}),L=ant&&ant.linhas||[],a=q(L),n=q(novo),usa=d=>(n[d]||0)>=(a[d]||0);return{linhas:[...L.filter(x=>!usa(x[0])),...novo.filter(x=>usa(x[0]))]}};
// casa o cliente da conversa com o candidato do Topo pelo nome completo (só o número do candidato é guardado)
const chaveNome=s=>{const p=String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/[a-z]+/g)||[];return p.filter((v,i)=>v!==p[i-1]).join(' ')};
// nome de um só termo ou repetido em candidatos diferentes (homônimo) não casa
function indiceNomes(rows){const M=new Map();for(const r of rows){const k=chaveNome(r.nome);if(!k.includes(' '))continue;const c=String(r.candidato);M.set(k,M.has(k)&&M.get(k)!==c?'':c)}return M}
function agrega(m,x){if(!x.id||m.ids.has(x.id)||!/^\d{4}-\d\d-\d\d /.test(x.created_at))return;m.ids.add(x.id);
 // status da conversa só para os chats do Acelerador/HAG e os de candidatos do Topo; nome, CPF e telefone não são guardados
 const cd=m.nomes&&m.nomes.get(chaveNome((x.customer_name||'')+' '+(x.customer_last_name||'')));
 if(cd||m.codes&&m.codes.has(x.chat_id)){const o=m.cs.get(x.chat_id);if(!o||x.created_at>o.criado)m.cs.set(x.chat_id,{criado:x.created_at,equipe:String(x.assigned_to_team_name||'').slice(0,80),consultor:String(x.finished_by||x.contacted_by||'').toLowerCase().slice(0,80),motivo:String(x.closing_reason||'Em aberto').slice(0,80),fim:x.finished_at||'',cand:cd||o&&o.cand});else if(cd)o.cand=cd}
ponto(m,x);m.chats.add(x.chat_id);m.cli.add(x.customer_id||x.chat_id);
 const mot=String(x.closing_reason||'Em aberto').slice(0,80);m.mot.set(mot,(m.mot.get(mot)||0)+1);
 const k=[x.created_at.slice(0,10),String(x.assigned_to_team_name||'Sem equipe').slice(0,80),ORI.includes(x.origin_type)?x.origin_type:'Outro',String(x.finished_by||'').split('@')[0].slice(0,60)].join('\t'),a=m.k.get(k)||[0,0,0,0];
 a[0]++;a[1]+=VENDA.test(mot);a[2]+=!x.finished_at;a[3]+=mot==='Aceitou A Oferta';m.k.set(k,a);if(x.created_at>m.fim)m.fim=x.created_at;if(x.created_at<m.ini)m.ini=x.created_at}
// por dia, fica a carga que tiver mais conversas (exportação parcial não apaga dia completo)
const junta2=(ant,novo)=>{const q=l=>l.reduce((o,x)=>(o[x[0]]=(o[x[0]]||0)+x[4],o),{}),a=q(ant?.linhas||[]),n=q(novo.linhas),usa=d=>(n[d]||0)>=(a[d]||0);
 return{fim:ant?.fim>novo.fim?ant.fim:novo.fim,resumo:novo.resumo,linhas:[...(ant?.linhas||[]).filter(x=>!usa(x[0])),...novo.linhas.filter(x=>usa(x[0]))]}};
async function ler(file,ant,codes,nomes){const m={codes,nomes,cs:new Map,ids:new Set,chats:new Set,cli:new Set,mot:new Map,k:new Map,p:new Map,ini:'9',fim:''};
 await new Promise((ok,er)=>Papa.parse(file,{header:true,skipEmptyLines:true,chunk:(r,p)=>{const f=['id','chat_id','customer_id','created_at','finished_at','finished_by','assigned_to_team_name','origin_type','closing_reason'].filter(c=>!r.meta.fields.includes(c));if(f.length){p.abort();er(new Error('Arquivo sem as colunas: '+f.join(', ')))}else if(r.data.some(x=>/^https?:/.test(x.origin_tracking_name||''))){p.abort();er(new Error('Arquivo com o cabeçalho deslocado (a coluna chat_id sobra). Corrija o cabeçalho antes de importar.'))}else r.data.forEach(x=>agrega(m,x))},complete:ok,error:er}));
 if(!m.ids.size)throw new Error('Nenhuma conversa válida no arquivo.');
 const novo={fim:m.fim,linhas:[...m.k].map(([k,v])=>[...k.split('\t'),...v]),resumo:{de:m.ini,ate:m.fim,conversas:m.ids.size,chats:m.chats.size,clientes:m.cli.size,motivos:[...m.mot].sort((a,b)=>b[1]-a[1]).slice(0,20)}},dados=junta2(ant,novo);
 const iso=s=>s&&/^\d{4}-\d\d-\d\d \d\d:\d\d/.test(s)?s.slice(0,19).replace(' ','T')+'Z':null;
 return{chats:[...m.cs].map(([id,o])=>({chat_id:id,equipe:o.equipe,consultor:o.consultor,motivo:o.motivo,criado_em:iso(o.criado),finalizado_em:iso(o.fim),atualizado_em:new Date().toISOString(),...(o.cand&&{candidato:o.cand})})),dados,ponto:[...m.p].map(([k,v])=>[...k.split('\t'),...v]),conversas:m.ids.size,vendas:novo.linhas.reduce((s,x)=>s+x[5],0),ate:m.fim}}
const eh=async f=>{const t=(await f.slice(0,4096).text()).split('\n')[0];return/closing_reason/.test(t)&&/finished_by/.test(t)};
return{eh,ler,juntaPonto,indiceNomes}})();
