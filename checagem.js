/* Aviso de cadastro já existente (HAG, Topo, Acelerador) ao digitar o RA ou o CPF no formulário.
   Usa a função protegida portal_checar_cadastro: devolve só o cadastro do RA/CPF digitado. */
(function(){
  var cpfEl=document.getElementById('cpf'),raEl=document.getElementById('candidato');
  if(!cpfEl||!raEl)return;
  var box=document.createElement('div');box.id='avCad';box.hidden=true;box.setAttribute('role','alert');
  box.style.cssText='background:#fff4e0;border:1px solid #f0c36d;border-radius:8px;padding:10px 12px;margin:8px 0';
  var row=raEl.closest('.row');(row||cpfEl.parentNode).insertAdjacentElement('afterend',box);
  var NOME={HAG:'HAG',TOPO:'Topo',ACELERADOR:'Acelerador'},ORDEM={ACELERADOR:0,TOPO:1,HAG:2};
  var CAMPOS=[['candidato','Candidato'],['ra','R.A.'],['nome','Nome'],['cpf','CPF'],['telefone','Telefone'],['email','E-mail'],['consultor','Consultor'],['gestor','Gestor'],['polo','Polo'],['curso','Curso'],['concurso','Concurso'],['data_qualificado','Qualificado em'],['data_pagamento','Pagamento'],['matricula_aluno','Matrícula do aluno'],['matricula','Matrícula paga'],['status','Aprovação'],['registrado_em','Registrado em'],['link_conversa','Conversa']];
  function dig(v){return String(v==null?'':v).replace(/\D/g,'')}
  function fmtData(v){var s=String(v),m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s);if(m)return m[3]+'/'+m[2]+'/'+m[1];var d=new Date(s);if(isNaN(d))return s;return d.toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).replace(',','')}
  function fmtCpf(v){var d=dig(v);return d.length===11?d.slice(0,3)+'.'+d.slice(3,6)+'.'+d.slice(6,9)+'-'+d.slice(9):String(v)}
  function celula(k,v){
    if(k==='matricula')return document.createTextNode(v?'Sim':'Não');
    if(k==='cpf')return document.createTextNode(fmtCpf(v));
    if(k==='data_qualificado'||k==='data_pagamento'||k==='registrado_em')return document.createTextNode(fmtData(v));
    if(k==='link_conversa'&&/^https?:\/\//i.test(String(v))){var a=document.createElement('a');a.href=v;a.target='_blank';a.rel='noopener noreferrer';a.textContent='abrir conversa';return a}
    return document.createTextNode(String(v));
  }
  function bloco(x,cand){
    var d=document.createElement('div');d.style.cssText='background:#fff;border:1px solid #f0d9a8;border-radius:6px;padding:8px 10px;margin-top:8px';
    var t=document.createElement('div');t.style.cssText='font-weight:700;margin-bottom:4px';
    var tx=nm(x);
    if(x.base==='ACELERADOR'&&x.consultor)tx+=' — registrado por '+x.consultor+(x.registrado_em?' em '+fmtData(x.registrado_em):'');
    if(x.casou==='cpf'&&cand&&dig(x.candidato)!==cand)tx+=' (CPF igual, RA diferente)';
    t.textContent=tx;d.appendChild(t);
    var g=document.createElement('div');g.style.cssText='display:grid;grid-template-columns:max-content 1fr;gap:2px 12px;font-size:.85rem';
    CAMPOS.forEach(function(c){var v=x[c[0]];if(v===null||v===undefined||v==='')return;var a=document.createElement('span');a.style.color='#5b6577';a.textContent=c[1];var b=document.createElement('span');b.appendChild(celula(c[0],v));g.appendChild(a);g.appendChild(b)});
    d.appendChild(g);return d;
  }
  function nm(x){var n=NOME[x.base]||x.base;return x.equipe?n+' · Equipe terceirizada '+x.equipe:n}
  function mostra(rows,cand){
    box.textContent='';
    var bases=[];rows.forEach(function(x){var n=nm(x);if(bases.indexOf(n)<0)bases.push(n)});
    var h=document.createElement('div');h.style.fontWeight='700';
    h.textContent='⚠ Já existe cadastro com este RA/CPF em: '+bases.join(', ')+'.';box.appendChild(h);
    rows.slice().sort(function(a,b){return (ORDEM[a.base]||0)-(ORDEM[b.base]||0)}).forEach(function(x){box.appendChild(bloco(x,cand))});
    box.hidden=false;
  }
  var tim=null,seq=0;
  async function consulta(){
    var ra=dig(raEl.value),cpf=dig(cpfEl.value);
    var cand=(/^\d{4,9}$/.test(ra)&&typeof PRE==='function')?PRE()+ra:'';
    if(cpf.length!==11)cpf='';
    if(!cand&&!cpf){box.hidden=true;return}
    var n=++seq;
    try{
      await Auth.ready;
      var ig=(typeof ED!=='undefined'&&ED&&ED.id)?ED.id:null;
      var r=await Auth.client.rpc('portal_checar_cadastro',{p_candidato:cand,p_cpf:cpf,p_ignorar:ig});
      if(n!==seq)return;
      if(r.error||!Array.isArray(r.data)||!r.data.length){box.hidden=true;return}
      mostra(r.data,cand);
    }catch(e){if(n===seq)box.hidden=true}
  }
  function agenda(){clearTimeout(tim);tim=setTimeout(consulta,500)}
  raEl.addEventListener('input',agenda);cpfEl.addEventListener('input',agenda);
  ['change','blur'].forEach(function(ev){raEl.addEventListener(ev,function(){clearTimeout(tim);consulta()});cpfEl.addEventListener(ev,function(){clearTimeout(tim);consulta()})});
})();
