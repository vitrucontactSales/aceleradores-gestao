/* Totais do CSV de conversas do OmniChat: só contagens por dia/equipe/origem/login; nome, CPF e telefone de cliente não são guardados. */
window.OmniAgg=(()=>{
const VENDA=/matr[ií]culas? realizada|venda conclu/i,ORI=['Inbound','Outbound'];
function agrega(m,x){if(!x.id||m.ids.has(x.id)||!/^\d{4}-\d\d-\d\d /.test(x.created_at))return;m.ids.add(x.id);m.chats.add(x.chat_id);m.cli.add(x.customer_id||x.chat_id);
 const mot=String(x.closing_reason||'Em aberto').slice(0,80);m.mot.set(mot,(m.mot.get(mot)||0)+1);
 const k=[x.created_at.slice(0,10),String(x.assigned_to_team_name||'Sem equipe').slice(0,80),ORI.includes(x.origin_type)?x.origin_type:'Outro',String(x.finished_by||'').split('@')[0].slice(0,60)].join('\t'),a=m.k.get(k)||[0,0,0,0];
 a[0]++;a[1]+=VENDA.test(mot);a[2]+=!x.finished_at;a[3]+=mot==='Aceitou A Oferta';m.k.set(k,a);if(x.created_at>m.fim)m.fim=x.created_at;if(x.created_at<m.ini)m.ini=x.created_at}
// por dia, fica a carga que tiver mais conversas (exportação parcial não apaga dia completo)
const junta2=(ant,novo)=>{const q=l=>l.reduce((o,x)=>(o[x[0]]=(o[x[0]]||0)+x[4],o),{}),a=q(ant?.linhas||[]),n=q(novo.linhas),usa=d=>(n[d]||0)>=(a[d]||0);
 return{fim:ant?.fim>novo.fim?ant.fim:novo.fim,resumo:novo.resumo,linhas:[...(ant?.linhas||[]).filter(x=>!usa(x[0])),...novo.linhas.filter(x=>usa(x[0]))]}};
async function ler(file,ant){const m={ids:new Set,chats:new Set,cli:new Set,mot:new Map,k:new Map,ini:'9',fim:''};
 await new Promise((ok,er)=>Papa.parse(file,{header:true,skipEmptyLines:true,chunk:(r,p)=>{const f=['id','chat_id','customer_id','created_at','finished_at','finished_by','assigned_to_team_name','origin_type','closing_reason'].filter(c=>!r.meta.fields.includes(c));if(f.length){p.abort();er(new Error('Arquivo sem as colunas: '+f.join(', ')))}else r.data.forEach(x=>agrega(m,x))},complete:ok,error:er}));
 if(!m.ids.size)throw new Error('Nenhuma conversa válida no arquivo.');
 const novo={fim:m.fim,linhas:[...m.k].map(([k,v])=>[...k.split('\t'),...v]),resumo:{de:m.ini,ate:m.fim,conversas:m.ids.size,chats:m.chats.size,clientes:m.cli.size,motivos:[...m.mot].sort((a,b)=>b[1]-a[1]).slice(0,20)}},dados=junta2(ant,novo);
 return{dados,conversas:m.ids.size,vendas:novo.linhas.reduce((s,x)=>s+x[5],0),ate:m.fim}}
const eh=async f=>{const t=(await f.slice(0,4096).text()).split('\n')[0];return/closing_reason/.test(t)&&/finished_by/.test(t)};
return{eh,ler}})();
