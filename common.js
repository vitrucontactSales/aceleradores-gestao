/* favicon (logo Vitru do GitHub) + fonte Onest (mesma da Unicesumar) */
document.head.insertAdjacentHTML('beforeend','<link rel="icon" href="https://avatars.githubusercontent.com/u/269792220?s=64">');
document.head.insertAdjacentHTML('beforeend','<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&display=swap">');
/* balões de ajuda nos títulos de coluna (mouse ou toque) */
(function(){
var G={'consultor':'Nome do consultor.','consultor sem gestor':'Consultor que não tem gestor atribuído.','gestor':'Gestor responsável pelo consultor.','gestor (acelerador)':'Gestor do consultor conforme a tabela Acelerador.','gestor (principal no acelerador)':'Gestor que mais aparece nas matrículas do Acelerador.','acelerador':'Matrículas registradas no Acelerador (aprovadas no portal).','topo':'Matrículas vindas da planilha Topo.','total vendas':'Total de matrículas = Acelerador + Topo.','vendas':'Total de matrículas (Acelerador + Topo).','vendas no período':'Matrículas (Acelerador + Topo) dentro do período filtrado.','qualificados':'Alunos qualificados pela Data Qualificado, pagos ou não.','qualificados no período':'Qualificados com Data Qualificado dentro do período, pagos ou não.','qualificados (falta pagar)':'Qualificados que ainda não têm matrícula (de qualquer data).','qualificados sem pagar (todas as datas)':'Qualificados que ainda não pagaram a matrícula, de qualquer data.','potencial':'Total de vendas + qualificados que ainda faltam pagar.','meta':'Meta de matrículas no período (dias úteis × meta diária).','meta total':'Soma das metas de todos os consultores ativos no processo.','meta por consultor':'Meta de matrículas de cada consultor no processo.','% meta':'Total de vendas ÷ meta.','falta':'Quantas matrículas faltam para atingir a meta.','% c/ qualificados':'Percentual da meta atingido se todos os qualificados pagarem (potencial ÷ meta).','falta c/ qualificados':'Quanto ainda faltaria para a meta mesmo se todos os qualificados pagarem.','% do total de vendas':'Participação no total de vendas do período.','conversão':'Vendas do Topo ÷ qualificados no período.','ativo':'1 = consultor ativo na base de pessoas.','home office':'Situação para Home Office: meta atingida ou quantas vendas faltam.','folga':'Situação para Folga: meta atingida ou quantas vendas faltam.','dias úteis':'Dias de segunda a sábado, sem domingos e feriados.','média por dia':'Total de vendas ÷ dias úteis.','média/dia ativo':'Matrículas ÷ dias em que o consultor teve ao menos uma venda.','total no período':'Total de matrículas no período filtrado.','inscritos':'Quantidade de inscritos do dia escolhido.','consultores':'Quantidade de consultores na equipe.','consultores ativos':'Consultores ativos no período.','atingiram a meta':'Consultores que bateram a meta do processo.','processo':'Ciclo de vendas (processo seletivo) com início e fim.','período':'Intervalo de datas do processo.','equipe':'Turno da equipe do consultor (manhã ou tarde).','atendimentos enviados':'Atendimentos distribuídos ao consultor (Omnichat).','aproveitamento':'Vendas ÷ atendimentos enviados.','atendimentos por consultor':'Atendimentos enviados ÷ quantidade de consultores.','vendas por consultor':'Vendas ÷ quantidade de consultores.','matrículas':'Quantidade de matrículas no período filtrado.','matríc.':'Quantidade de matrículas no período filtrado.','% do total':'Participação no total de matrículas do período.','% total':'Participação no total de matrículas do período.','última matrícula':'Data da última matrícula do consultor no período.','nome':'Nome do consultor ou do gestor.','#':'Posição no ranking.','matrícula':'Número da matrícula do aluno.','nº candidato':'Número do candidato no processo seletivo.','cpf do novo aluno':'CPF do aluno que será matriculado no lugar.','registro':'Data e hora em que o registro foi criado.','situação':'Situação atual do registro.','ação auditoria':'Ação solicitada pela auditoria.','e-mail':'E-mail de acesso do usuário.','pediu':'Perfil solicitado pelo usuário.','perfil':'Perfil de acesso (admin, gerente, gestor, supervisor, analista ou consultor).','perfil a conceder':'Perfil que será concedido ao usuário.','status':'Situação do cadastro do usuário.'};
function dica(th){var t=(th.textContent||'').replace(/[↑↓]/g,'').replace(/\s+/g,' ').trim(),k=t.toLowerCase(),i=k.lastIndexOf(' — ');if(i>=0)k=k.slice(i+3);
if(G[k])return G[k];if(/^[0-9]{2}\/[0-9]{2}( [a-zç]{3})?$/.test(k))return 'Matrículas (Acelerador + Topo) neste dia.';return ''}
document.head.insertAdjacentHTML('beforeend','<style>.tipbox{position:fixed;z-index:9999;max-width:260px;background:#0e3043;color:#fff;font:500 12px/1.4 Onest,"Segoe UI",sans-serif;padding:7px 10px;border-radius:6px;box-shadow:0 4px 14px rgba(0,0,0,.25);pointer-events:none;text-transform:none;letter-spacing:0;font-weight:500}</style>');
var box=document.createElement('div');box.className='tipbox';box.hidden=true;box.setAttribute('role','tooltip');document.body?document.body.appendChild(box):document.addEventListener('DOMContentLoaded',function(){document.body.appendChild(box)});
var cur=null,tm=0;
function mostrar(th,x,y){var d=dica(th);if(!d){esconder();return}box.textContent=d;box.hidden=false;var w=box.offsetWidth,h=box.offsetHeight,L=Math.min(Math.max(8,x-w/2),innerWidth-w-8),T=y+18+h>innerHeight?y-h-12:y+18;box.style.left=L+'px';box.style.top=T+'px';cur=th}
function esconder(){box.hidden=true;cur=null;clearTimeout(tm)}
function alvo(e){var t=e.target;return t&&t.closest?t.closest('th,[role=columnheader],li.hd span'):null}
document.addEventListener('mouseover',function(e){var th=alvo(e);if(th)mostrar(th,e.clientX,e.clientY)});
document.addEventListener('mousemove',function(e){var th=alvo(e);if(th&&th===cur)mostrar(th,e.clientX,e.clientY)});
document.addEventListener('mouseout',function(e){if(alvo(e))esconder()});
document.addEventListener('touchstart',function(e){var th=alvo(e);if(!th){esconder();return}var p=e.touches[0];mostrar(th,p.clientX,p.clientY);clearTimeout(tm);tm=setTimeout(esconder,4000)},{passive:true});
document.addEventListener('scroll',esconder,true);
})();
/* cabeçalho/menus por perfil */
const SISTEMAS={UniCesumar:['EAD','Semipresencial','Presencial','Terceira'],Uniasselvi:['EAD','Semipresencial','Presencial','Terceira']};
const PRONTO='UniCesumar|EAD';
const PRONTOS={[PRONTO]:'index.html','Uniasselvi|EAD':'uniasselvi.html','Uniasselvi|Semipresencial':'uniasselvi.html?m=semi','Uniasselvi|Presencial':'uniasselvi.html?m=pres'};
/* divisão escolhida (?k=), validada contra a lista; sem parâmetro = portal pronto */
const sistemaAtual=()=>{const k=new URLSearchParams(location.search).get('k')||'',[b,m]=k.split('|');return SISTEMAS[b]?.includes(m)?k:PRONTO};
const linkSistema=k=>PRONTOS[k]||'metas.html?k='+encodeURIComponent(k);
function menuLateral(atual){
  document.head.insertAdjacentHTML('beforeend','<style>#lateral{margin:0;height:100%;max-height:100%;width:250px;border:0;border-right:1px solid var(--line);padding:12px;background:var(--surf);color:var(--ink)}#lateral::backdrop{background:rgba(14,48,67,.45)}#lateral h3{font-size:.72rem;text-transform:uppercase;color:var(--mut);margin:16px 8px 4px}#lateral a{display:flex;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:6px;color:var(--ink);text-decoration:none}#lateral a:hover{background:#f6f7fa}#lateral a.on{background:var(--ac);color:#fff}#lateral small{opacity:.65}header.menu a{padding-left:9px;padding-right:9px}header #abre{background:transparent;border-color:rgba(255,255,255,.35);padding:5px 10px;margin-right:6px}</style>');
  document.body.insertAdjacentHTML('beforeend',`<dialog id="lateral" aria-label="Sistemas"><form method="dialog"><button class="sec" autofocus>✕ Fechar</button></form><h3>Portal</h3><a href="sistemas.html">Página inicial</a>${Object.entries(SISTEMAS).map(([b,ms])=>`<h3>${b}</h3>${ms.map(m=>{const k=b+'|'+m,ok=k in PRONTOS;
    return `<a class="${k===atual?'on':''}" href="${linkSistema(k)}">${m}${ok?'':'<small>em construção</small>'}</a>`}).join('')}`).join('')}</dialog>`);
  const d=document.getElementById('lateral');
  document.getElementById('abre').onclick=()=>d.showModal();
  d.onclick=e=>{if(e.target===d)d.close()};
}
function topo(u,ativa){const k=sistemaAtual();let L={admin:[['index.html','Início'],['formulario.html','Formulário'],['dashboard.html','Dados acelerador'],['painel.html','Painel de Vendas'],['relatorio.html','Relatório'],['base.html','Base de dados'],['tratativas.html','Aprovações'],['admin.html','Usuários'],['porques.html','5 Porquês'],['metas.html','Metas'],['auditoria.html','Auditoria'],['omnichat.html','OmniChat']],
 gestor:[['index.html','Início'],['formulario.html','Formulário'],['dashboard.html','Dados acelerador'],['painel.html','Painel de Vendas'],['relatorio.html','Relatório'],['base.html','Base de dados'],['tratativas.html','Aprovações'],['admin.html','Consultores'],['porques.html','5 Porquês'],['metas.html','Metas']],consultor:[['index.html','Início'],['formulario.html','Registrar matrícula']]}[u.perfil];if(u.cargo==='gerente')L=L.filter(x=>x[0]!=='porques.html');if(u.ro)L=L.filter(x=>/^(index|dashboard|painel|tratativas|relatorio|porques|metas|auditoria|omnichat|formulario)/.test(x[0]));
 if(k!==PRONTO)L=[['metas.html?k='+encodeURIComponent(k),'Metas']];
 if(!['admin','gerente'].includes(u.cargo))L=L.filter(x=>!x[0].startsWith('metas'));
 document.body.insertAdjacentHTML('afterbegin',`<header class="menu">${u.perfil==='consultor'?'':'<button type="button" id="abre" aria-label="Abrir menu de sistemas">☰</button>'}<b class="brand"><svg viewBox="0 0 600 512" width="26" height="22" fill="currentColor" role="img" aria-label="Unicesumar"><path d="M17 0C5.8 0 0 6.4 0 17.8L0 195.4c0 114.7 60.9 214.6 151.8 267.2 40.3 23.9 87.4 38.2 139.3 39.3 .5 0 1 0 1.5 0 1.7 0 3.5 .1 5.2 .1 .2 0 .4 0 .6 0s.4 0 .6 0c133.2 0 240.7-86.2 282.4-200.8 8.7-24 13.3-48.1 15.6-73.2 .9-8.5 1.4-17.1 1.6-25.7 .2-5.3 .3-10.7 .4-16.1t0 0 0 0c-.1 1.5-.2 3-.4 4.5t0 0 0 0c0 0 0-.1 0-.1-8 93.8-39.2 175.7-149.6 223.7-17 7.4-34.3 12.9-51.7 16.6-.9 .2-1.8 .4-2.8 .6-16.9 3.4-33.9 5.1-50.9 5.1-1.1 0-2.1 0-3.2 0-16.5-.2-32.9-2-49.2-5.4-1.8-.4-3.6-.8-5.4-1.2-2.3-.5-4.5-1.1-6.8-1.7-14.9-3.8-29.7-8.9-44.3-15.4-174-77-147-234.8-147.9-395.5 0-11.2-5.1-17.1-14.8-17.5t0 0L17 0zM72.1 0t0 0L74 .1t0 0 0 0c-.4-.1-.9-.1-1.3-.1l-.6 0zM523.9 .2c-11.6 0-17.3 5.5-17.3 17.3l0 169.5c0 41.3 1.7 92.9-28.9 137.4l0 0c-37.7 55-94.5 88-155.4 99.2 40.8 3.7 81.8-3.1 122.1-20.7 15.3-6.6 29-14 41.3-22 32.8-23.4 60.3-55.4 79.5-94 32.6-77.3 22.4-174.2 21.6-269.5 0-2.5 1.1-16.8-13.5-17.3l-49.3 0zM115.6 203c.1 3.9 .3 7.8 .7 11.7 .1 .7 .1 1.4 .2 2.1 .1 .6 .1 1.2 .2 1.7 2.5 24.2 9.3 46.5 19.5 66.3 32.1 64 98.3 106.9 173.4 104.7 75.2-2.3 138.8-49.1 167.2-115 .1-.1 .1-.2 .2-.3 0 0-.1 .1-.1 .1 0-.1 .1-.2 .1-.2-33 46.8-85.1 69.6-137.5 70.3-2.1 0-4.2 0-6.3 0-65.5-1.4-130.4-37.4-158.4-104.3-6.1-14.5-10.2-29.8-12.4-45.5 0-.1 0-.1 0-.2-5-36.3 .6-74.1 17.9-106.4 13.2-24.7 32.6-44.9 58.8-58.5 16.5-8.6 35.5-14.9 57.5-17.6 .2 0 .5 0 .8-.1 2.9-.3 6.6-.7 10.8-1 14.6-.9 34.3-1.1 44.1 1.4t0 0 0 0c-2.4-.6-4.9-1.2-7.3-1.8-118.4-27.1-232.8 65.9-229.2 192.5zM297.1 13.6c-44.7 7.2-80.6 29.5-103.3 63.9-16.4 24.8-25.9 55.8-26.1 88.9 5.6-20.2 15-39.4 28.4-55.9 44-54.7 124-72.1 182.3-31.4 13.5 9.4 23.8 20.3 32.3 31.5l63.4 0c-.9-1.8-2-3.7-3.3-5.8-2.7-4.5-9.2-15.8-14.3-19.7-25.2-35.2-61.8-61.3-104.1-72.7 0 0-.1 0-.1 0l-.1-.1 .1 0c-16.5-2.5-38.9-1.4-55.2 1.3zM225.5 194.9c0 48 38.2 87 85.4 87s85.4-39 85.4-87-38.2-87-85.4-87l0 0c-47.2 0-85.4 39-85.4 87zM478 271.9l-.7 1-59 0c-11.7 22.1-29.3 46.1-61.5 61.8 44.3-5.3 87.8-26.1 119.8-60.9l-.1 .2 1-1.1 .4-1z"/></svg>${k.replace('|',' ')}</b>${L.map(([h,t])=>`<a href="${h}" class="${h.split('?')[0]===ativa?'on':''}">${t}</a>`).join('')}<span class="sp"></span><span class="mut">${u.nome}</span><span class="tag">${u.cargo||u.perfil}</span><a href="#" id="sair">Sair</a></header>`);
 document.getElementById('sair').onclick=e=>{e.preventDefault();Auth.signOut();location.href='login.html'};
 if(u.perfil!=='consultor')menuLateral(k);
 if(k.startsWith('Uniasselvi')){document.head.insertAdjacentHTML('beforeend','<style>:root{--navy:#000;--ac:#000}header.menu{background:#ffea00;color:#000}header.menu a,header.menu a:hover,header.menu .mut{color:#000}header.menu a.on{color:#000;border-bottom-color:#000}header.menu .tag{background:#000;color:#ffea00}header.menu #abre{color:#000;border-color:#000}header.menu b.brand img{height:16px}</style>');
  document.querySelector('header .brand').innerHTML=`<img src="logo-uniasselvi.svg" alt="Uniasselvi">${k.split('|')[1]}`}}
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const hojeIso=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const brD=s=>s?s.slice(8)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'';
/* sistema antigo não aceitava 2027: depois do 202654 a inscrição é 202751; recusa 202651 e variações (o admin pode lançar) */
const CANDIDATO_OK=v=>/^20(2[6-9]|[3-9]\d)\d+$/.test(v)&&(!/^(202651|2026202751|20262751)/.test(v)||hojeIso()>'2027-03-23'||globalThis.Auth?.current()?.cargo==='admin');
/* mesmo gestor escrito de formas diferentes no banco -> um nome só (sempre o nome completo) */
const GESTOR_ALIAS={'Clayton Santos':'Clayton Eugenio Ramos dos Santos','Rafael Pereira':'Rafael Marcos Pereira','Jhonatan Dias':'Jhonatan Erik Ribeiro Dias'};
const gestorNome=n=>GESTOR_ALIAS[String(n||'').trim()]||n;
/* nome no Topo -> chave do Acelerador, pela lista da Base de dados (mesma regra do Painel) */
const aliasTopo=txt=>{const k=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/\s+/g,' ').trim(),a={};for(const l of String(txt||'').split('\n')){const[de,para]=l.split('=').map(k);if(de&&para)a[de]=para}return n=>a[k(n)]||k(n)};
/* aprende aliases sozinho: mesmo 1º e último nome, com todas as palavras do curto dentro do completo -> nome completo */
function gestorAprender(nomes){const tk=n=>n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/\s+/),u=[...new Set(nomes.map(n=>String(n||'').trim()).filter(Boolean))];
  for(const c of u){const a=tk(c),l=u.filter(x=>{const t=tk(x);return t.length>a.length&&t[0]===a[0]&&t.at(-1)===a.at(-1)&&a.every(w=>t.includes(w))}).sort((x,y)=>y.length-x.length)[0];if(l)GESTOR_ALIAS[c]=l}}
/* fora de TODO o projeto: gestor excluído e registro sem gestor */
const FMT_DIA=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}),CACHE_DIA=new Map(),diaBR=s=>{if(!s)return'';let v=CACHE_DIA.get(s);if(v===undefined){const d=new Date(s);CACHE_DIA.set(s,v=isNaN(d)?'Invalid Date':FMT_DIA.format(d))}return v}; // formatador único + cache: os filtros chamam isto dezenas de milhares de vezes
/* TEMPORÁRIO, só processo 51.2027 (regra do gestor): conta 20275/202620275 e 20265 com pagamento desde 27/10. Fora da janela, cálculo normal. */
const CONTA_VENDA=r=>{const d=diaBR(r.registrado_em),c=String(r.candidato||'').trim();return d<'2026-10-27'||d>'2027-03-23'||/^(2026)?20275/.test(c)||(/^20265/.test(c)&&r.data_pagamento>='2026-10-27')};
/* 51.2027: equipe do consultor = gestor da maioria das matrículas dele no processo (vale para Acelerador e Topo; sem gestor = fora). ponytail: troca de equipe exige corrigir os registros no banco. */
const equipeAtual=rows=>{const k=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase(),n=new Map();
  for(const r of rows){const d=diaBR(r.registrado_em);if(d<'2026-10-27'||d>'2027-03-23')continue;const g=String(gestorNome(r.gestor||'')||'').trim(),o=n.get(k(r.consultor))||n.set(k(r.consultor),{}).get(k(r.consultor));o[g]=(o[g]||0)+1}
  /* o Painel (core.js) lê isto para seguir as mesmas regras do Relatório */
  globalThis.PORTAL_JA=rows.map(r=>String(r.candidato||'').trim()).filter(Boolean);
  globalThis.PORTAL_SEM_GESTOR=new Set([...n].filter(([,o])=>Object.entries(o).sort((a,b)=>b[1]-a[1])[0][0]==='').map(([c])=>c.replace(/\s+/g,' ')));
  return(c,g,d)=>{if(d<'2026-10-27'||d>'2027-03-23')return g;const o=n.get(k(c)),antes=o?Object.entries(o).sort((a,b)=>b[1]-a[1])[0][0]:g;
    return gestorFora(antes)?antes:timeDe(c)||antes}};
/* consultor ainda sem matrícula no Acelerador: gestor informado à mão (chave = nome em maiúsculas, sem acento) */
var EQUIPE_FIXA={'VICTOR HUGO LOPES PAIVA':'Claudenice Maria Sales Ribeiro Barros'};
/* consultor novo: a meta conta só a partir da data de início (chave = nome em maiúsculas, sem acento) */
var INICIO_CONSULTOR={'VICTOR HUGO LOPES PAIVA':'2026-12-01','DANIEL GODINHO DE SOUZA':'2026-12-01','LEONARDO NEVES DOS SANTOS':'2026-12-01'};
var aPartirDe=(c,i)=>INICIO_CONSULTOR[c]>i?INICIO_CONSULTOR[c]:i;
/* a página Usuários (portal_membros) manda na equipe: gestor atual e quem saiu. As vendas continuam no total. */
var SAIU='Saíram da equipe';
const partesNome=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/\b(DE|DA|DO|DOS|DAS)\b/g,' ').replace(/(.)\1+/g,'$1').trim().split(/\s+/);
let TIMES=[],timesP;
function timesDefinir(membros,pessoas){const nome=new Map([...membros,...pessoas].map(x=>[x.email,x.nome]));
  TIMES=membros.filter(m=>m.perfil==='consultor').map(m=>{const k=partesNome(m.nome);return{k,j:k.join(' '),t:m.ativo===false?SAIU:String(nome.get(m.gestor_email)||'').trim()}})}
/* nome igual; senão 1º e último nome, só quando apontam para uma única pessoa */
var timeDe=c=>{const k=partesNome(c),j=k.join(' ');let l=TIMES.filter(x=>x.j===j);
  if(!l.length){l=TIMES.filter(x=>x.k[0]===k[0]&&x.k.at(-1)===k.at(-1));if(new Set(l.map(x=>x.j)).size>1)return''}
  return(l.find(x=>x.t&&x.t!==SAIU)||l.find(x=>x.t===SAIU))?.t||''};
const timesProntos=()=>timesP||=(async()=>{try{const c=Auth.client,[m,p]=await Promise.all([c.from('portal_membros').select('*'),c.from('portal_perfis').select('email,nome')]);timesDefinir(m.data||[],p.data||[])}catch(e){console.warn('equipes',e)}})();
if(globalThis.Auth?.ready)Auth.ready=Auth.ready.then(timesProntos);
/* Quem não conta é decidido no banco (portal_retidas): sem aviso conta direto; só linha vazia no Topo pede o gestor; outro aviso pede gestor e analista; reprovada não conta. .pago = pagos no Topo (vale o Topo). */
var contaAprov=(tp,retidas)=>{const pago=new Set(tp.filter(t=>t.mat).map(t=>String(t.id).trim())),f=r=>!retidas.has(r.id);f.pago=pago;return f};
var retidasVendas=async()=>{const S=new Set();for(let o=0;;o+=1000){const{data,error}=await Auth.client.rpc('portal_retidas').order('matricula_id').range(o,o+999);if(error)throw error;data.forEach(x=>S.add(x.matricula_id));if(data.length<1000)return S}};
/* dono da venda corrigido pelo analista (portal_topo_correcoes) vale por cima do Topo; o Topo original não muda */
var topoCorrigido=async rows=>{const M=new Map();for(let o=0;;o+=1000){const{data,error}=await Auth.client.from('portal_topo_correcoes').select('candidato,de,para,observacao,por_nome,em').order('id').range(o,o+999);if(error)throw error;data.forEach(c=>M.set(c.candidato,c));if(data.length<1000)break}return rows.map(r=>{const c=M.get(String(r.id).trim());return c&&c.para?{...r,nome:c.para,nomeTopo:r.nome,corr:c}:r})};
var topoVendas=async()=>{const{data,error}=await Auth.client.from('portal_painel_dados').select('valor').eq('chave','topo').single();if(error)throw error;return topoCorrigido(data.valor.rows)};
/* base única de vendas (Relatório e Início): [{d,g,c,ac,tp}] */
var vendasPortal=(m,tp,alias,retidas=new Set())=>{const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/\s+/g,' ').trim(),G=g=>String(gestorNome(g||'')||'').trim(),casa=aliasTopo(alias),cont={};
  gestorAprender(m.map(x=>x.gestor));for(const x of m){const c=nz(x.consultor),g=G(x.gestor);(cont[c]??={})[g]=(cont[c][g]||0)+1}
  const conta=contaAprov(tp,retidas),V=m.filter(x=>conta(x)&&!conta.pago.has(String(x.candidato||'').trim()));
  const dono=c=>cont[c]&&Object.entries(cont[c]).sort((a,b)=>b[1]-a[1])[0][0],eq=equipeAtual(m),JA=new Set(V.map(x=>String(x.candidato||'').trim()).filter(Boolean));
  const A=V.filter(x=>x.registrado_em&&CONTA_VENDA(x)).map(x=>({d:diaBR(x.registrado_em),g:G(x.gestor),c:nz(x.consultor),ac:1,tp:0}));
  const B=tp.filter(x=>x.mat&&x.date&&!/^\d{4}[489]/.test(x.id)&&!JA.has(String(x.id).trim())).map(x=>{const c=casa(x.nome);return{d:x.date,g:dono(c)||EQUIPE_FIXA[c],c,ac:0,tp:1}});
  return[...A,...B].map(x=>({...x,g:eq(x.c,x.g,x.d)})).filter(x=>x.g&&!gestorFora(x.g))};
const GESTORES_FORA=new Set(['Jhonatan Erik Ribeiro Dias']);
const gestorFora=g=>{const n=String(gestorNome(g||'')||'').trim();return !n||GESTORES_FORA.has(n)};
 
 

/* Aviso de retorno (atestado, folga, férias) para quem cuida da equipe. O banco (RLS) já limita o gestor à própria equipe. */
const somaDias=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);
/* volta = 1º dia de semana depois do fim. ponytail: não considera feriado; usar a lista da Base de dados se precisar */
function retornos(linhas,hoje){
  return linhas.map(x=>{let v=somaDias(x.fim,1);while(new Date(v).getUTCDay()%6===0)v=somaDias(v,1);return{...x,volta:v}})
    .filter(x=>x.status!=='ativo'&&x.volta>=hoje&&x.volta<=somaDias(hoje,3)).sort((a,b)=>a.volta.localeCompare(b.volta));
}
async function avisaRetornos(){
  const u=Auth.current();
  if(!u||!['admin','gerente','gestor','supervisor'].includes(u.cargo))return;
  const hoje=hojeIso(),s=await Auth.client.from('portal_consultor_status').select('email,status,fim').in('status',['atestado','folga','ferias']).gte('fim',somaDias(hoje,-4));
  const L=retornos(s.data||[],hoje);
  if(!L.length)return;
  const m=await Auth.client.from('portal_membros').select('email,nome').in('email',L.map(x=>x.email)).eq('ativo',true);
  const nome=Object.fromEntries((m.data||[]).map(x=>[x.email,x.nome])),de={atestado:'do atestado',folga:'da folga',ferias:'das férias'};
  const itens=L.filter(x=>nome[x.email]).map(x=>`<li><b>${esc(nome[x.email])}</b> volta ${de[x.status]} ${x.volta===hoje?'hoje':x.volta===somaDias(hoje,1)?'amanhã':'em '+brD(x.volta).slice(0,5)}</li>`);
  if(itens.length)document.querySelector('main')?.insertAdjacentHTML('afterbegin',`<div class="msg ok" role="status">Retornos da equipe<ul style="margin:6px 0 0">${itens.join('')}</ul></div>`);
}
if(typeof Auth!=='undefined'&&/(\/|sistemas\.html|index\.html|admin\.html)$/.test(location.pathname))Auth.ready.then(avisaRetornos);

/* Cache local de portal_painel_dados: só baixa de novo o que mudou (atualizado_em). Reduz o egress do Supabase. */
(function () {
  if (window.__pdCache) return; window.__pdCache = true;
  var F = window.fetch.bind(window), RE = /\/rest\/v1\/portal_painel_dados(\?|$)/, metaP = null, metaT = 0, dbP = null;
  function idb() { return dbP || (dbP = new Promise(function (ok, no) { var r = indexedDB.open('pd_cache', 1); r.onupgradeneeded = function () { r.result.createObjectStore('c'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; })); }
  function st(modo, fn) { return idb().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction('c', modo), q = fn(t.objectStore('c')); t.oncomplete = function () { ok(q && q.result); }; t.onerror = function () { no(t.error); }; }); }); }
  function meta(url, h) { var n = Date.now(); if (metaP && n - metaT < 3000) return metaP; metaT = n; metaP = F(url.split('/rest/v1/')[0] + '/rest/v1/portal_painel_dados?select=chave,atualizado_em', { headers: h }).then(function (r) { return r.ok ? r.text() : null; }).catch(function () { return null; }); return metaP; }
  function sub(h) { try { var a = (h.get('Authorization') || '').replace(/^Bearer /, '').split('.')[1]; return JSON.parse(atob(a.replace(/-/g, '+').replace(/_/g, '/'))).sub || ''; } catch (e) { return ''; } }
  window.fetch = function (u, o) {
    if (typeof u !== 'string' || !RE.test(u)) return F(u, o);
    var m = ((o && o.method) || 'GET').toUpperCase();
    if (m !== 'GET') { metaP = null; return F(u, o); }
    var h = new Headers((o && o.headers) || {});
    if (/count/i.test(h.get('Prefer') || '') || /select=chave,atualizado_em$/.test(u)) return F(u, o);
    var hh = {}; h.forEach(function (v, k) { if (k === 'apikey' || k === 'authorization') hh[k] = v; });
    return meta(u, hh).then(function (sig) {
      if (sig == null) return F(u, o);
      var key = sub(h) + '|' + u + '|' + (h.get('Accept') || '') + '|' + (h.get('Range') || '');
      return st('readonly', function (s) { return s.get(key); }).catch(function () { return null; }).then(function (c) {
        if (c && c.sig === sig) return new Response(c.text, { status: 200, headers: { 'Content-Type': c.ct || 'application/json' } });
        return F(u, o).then(function (r) {
          if (r.status === 200 || r.status === 206) r.clone().text().then(function (text) { st('readwrite', function (s) { return s.put({ sig: sig, text: text, ct: r.headers.get('content-type') }, key); }).catch(function () {}); });
          return r;
        });
      });
    }).catch(function () { return F(u, o); });
  };
})();

// Link de conversa do OmniChat: conserta prefixo quebrado (ps://, //, sem https) a partir do código do chat.
// Devolve '' quando não dá para abrir (texto solto como "topo"). Outros endereços https válidos passam como estão.
function linkOmni(l){const s=String(l||'').trim(),m=/\.chat\/#?\/?home\/chat\//i.test(s)&&s.match(/chat\/([A-Za-z0-9]+)/);
  if(m)return'https://app.omni.chat/#/home/chat/'+m[1];return/^https:\/\/[^\s"'<>]+$/i.test(s)?s:''}
