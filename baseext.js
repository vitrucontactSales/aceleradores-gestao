/* Cadastros HAG e Topo: envio (admin e gestor) para a tabela protegida portal_base_externa.
   Fluxo: escolher arquivos -> Ler (prévia, nada é gravado) -> Gravar. Atualiza pelo candidato, sem duplicar.
   O aviso do formulário consulta essa tabela pela função portal_checar_cadastro. */
(function(){
  var CORTE='2026-06-01',LOTE=500;
  function norm(s){return String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
  function dig(v){return String(v==null?'':v).replace(/\D/g,'')}
  function txt(v){var s=String(v==null?'':v).trim();return s&&s!=='-'?s:null}
  function cpf(v){var d=dig(v);return d?(d.length<=11?('00000000000'+d).slice(-11):d):null}
  function iso(v){
    var s=String(v==null?'':v).trim(),m=/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(s);
    if(!m){var b=/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(s);if(!b)return null;m=[0,b[3],b[2],b[1],b[4],b[5],b[6]]}
    return m[1]+'-'+m[2]+'-'+m[3]+'T'+(m[4]||'00')+':'+(m[5]||'00')+':'+(m[6]||'00')+'-03:00';
  }
  function chaves(r){var o={};Object.keys(r).forEach(function(k){o[norm(k)]=r[k]});return o}
  function mapTopo(r){var x=chaves(r);return{origem:'TOPO',candidato:dig(pick(x,CAND)),ra:/\d/.test(x['r a']||'')?txt(x['r a']):null,cpf:cpf(x['cpf']),nome:txt(x['nome']),telefone:txt(x['celular']),email:txt(x['e mail']),consultor:txt(x['nome usuario qual']),equipe:null,polo:null,curso:txt(x['nome curso qual']),concurso:txt(x['concurso']),link_conversa:null,id_externo:txt(x['idacomp']),data_qualificado:iso(x['data qualificado']),data_pagamento:iso(pick(x,PAGO)),matricula:String(pick(x,['matricula','matriculado'])).trim()==='1'}}
  function mapHag(r){var x=chaves(r);return{origem:'HAG',candidato:dig(x['candidato crm']),ra:null,cpf:cpf(x['cpf crm']),nome:txt(x['nome']),telefone:txt(x['telefone']),email:null,consultor:txt(x['responsavel']),equipe:'HAG Machado',polo:txt(x['polo crm']),curso:txt(x['curso grad crm']),concurso:null,link_conversa:txt(x['link conversa crm']),id_externo:txt(x['id negocio crm']),data_qualificado:null,data_pagamento:iso(x['data']),matricula:true}}
  var CAND=['candidato','numero candidato','n candidato','no candidato','num candidato','id candidato'],PAGO=['data pago ra','data pago r a','data pago','data pagamento','data de pagamento'],dica='';
  function pick(x,al){for(var i=0;i<al.length;i++)if(al[i] in x)return x[al[i]];return ''}
  function tem(h,al){return al.some(function(a){return a in h})}
  /* aoa = linhas da aba (array de arrays). Acha a linha de cabeçalho nas 15 primeiras e decide HAG/Topo pelas colunas; colunas extras e ordem não importam. */
  function classifica(aoa,out){
    for(var i=0;i<Math.min(aoa.length,15);i++){
      var ks=(aoa[i]||[]).map(norm),h={};ks.forEach(function(k,j){if(k&&!(k in h))h[k]=j});
      var hag=tem(h,['candidato crm']),topo=tem(h,CAND)&&tem(h,PAGO);
      if(!hag&&!topo){
        if(tem(h,CAND)||tem(h,['data pago ra']))dica='Parece Topo, mas falta a coluna: '+(tem(h,CAND)?'Data Pago RA':'Candidato')+'.';
        continue;
      }
      var rows=aoa.slice(i+1).filter(function(r){return r&&r.some(function(v){return v!==''&&v!=null})}).map(function(r){var o={};ks.forEach(function(k,j){if(k&&!(k in o))o[k]=r[j]==null?'':r[j]});return o});
      rows.forEach(function(r){out.push(hag?mapHag(r):mapTopo(r))});return 1;
    }
    return 0;
  }
  async function ler(f){
    var out=[],abas=0,buf=await f.arrayBuffer();dica='';
    if(/\.csv$/i.test(f.name)){
      var t=new TextDecoder('utf-8').decode(buf);if(t.indexOf('�')>-1)t=new TextDecoder('windows-1252').decode(buf);
      if(window.Papa){abas+=classifica(Papa.parse(t,{skipEmptyLines:true}).data,out)}
      else{var w=XLSX.read(t,{type:'string'});w.SheetNames.forEach(function(n){abas+=classifica(XLSX.utils.sheet_to_json(w.Sheets[n],{header:1,defval:'',raw:false}),out)})}
    }else{
      var wb=XLSX.read(buf,{type:'array',cellDates:true});
      wb.SheetNames.forEach(function(n){abas+=classifica(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:'',raw:false,dateNF:'yyyy-mm-dd hh:mm:ss'}),out)});
    }
    return{rows:out,abas:abas,dica:dica};
  }
  /* usado pelo bloco "Arquivos base": planilha da HAG solta lá é encaminhada para cá (prévia; só grava no clique) */
  window.BaseExtHag=async function(f){try{return(await ler(f)).rows.some(function(x){return x.origem==='HAG'})}catch(e){return false}};
  function filtra(rows,corte){
    var m=new Map(),ign=0;
    rows.forEach(function(r){
      var c=r.candidato;if(c.length<8||c.length>14){ign++;return}
      var d=(r.data_pagamento||r.data_qualificado||'').slice(0,10);if(d&&d<corte){ign++;return}
      var k=r.origem+'|'+c,o=m.get(k);
      if(!o||(r.data_pagamento||'')>=(o.data_pagamento||''))m.set(k,r);
    });
    return{ok:Array.from(m.values()),ign:ign};
  }
  function el(tag,css,text){var e=document.createElement(tag);if(css)e.style.cssText=css;if(text!=null)e.textContent=text;return e}
  function mascCpf(v){return v?'•••.•••.•••-'+String(v).slice(-2):'—'}
  function iniciar(){
    var main=document.querySelector('main');if(!main)return;
    var sec=el('section',''),pre='';sec.className='card';sec.id='beExt';
    sec.appendChild(el('h2','','Cadastros HAG e Topo (aviso de RA já cadastrado no formulário)'));
    var p=el('p','','Envie a planilha do HAG (abas mensais) e/ou o arquivo do Topo. Primeiro aparece uma prévia; só depois de conferir você grava. Quem já existe é atualizado, sem duplicar. Os dados pessoais ficam em tabela protegida e o consultor só vê o cadastro do RA/CPF que digita no formulário.');p.className='hint';sec.appendChild(p);
    var linha=el('div','display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0');
    var arq=el('input','flex:1 1 280px;width:auto');arq.type='file';arq.multiple=true;arq.accept='.xlsx,.xls,.csv';
    var lab=el('label','display:flex;gap:6px;align-items:center;margin:0','Guardar a partir de');
    var corte=el('input','width:150px');corte.type='date';corte.value=CORTE;lab.appendChild(corte);
    var bLer=el('button','','Ler arquivos (prévia)');bLer.type='button';
    var bGrava=el('button','','Gravar no banco');bGrava.type='button';bGrava.disabled=true;
    [arq,lab,bLer,bGrava].forEach(function(x){linha.appendChild(x)});sec.appendChild(linha);
    var msg=el('div','margin:6px 0'),prev=el('div',''),tot=el('div','font-size:.85rem;color:#5b6577;margin-top:6px');
    [msg,prev,tot].forEach(function(x){sec.appendChild(x)});
    var hint=main.querySelector('p.hint:last-of-type');(hint&&hint.parentNode===main)?main.insertBefore(sec,hint):main.appendChild(sec);
    function say(t,cls){msg.textContent='';if(t){var d=el('div','',t);d.className='msg '+(cls||'');msg.appendChild(d)}}
    async function totais(){
      try{await Auth.ready;var t=[];
        for(var o of ['HAG','TOPO']){var r=await Auth.client.from('portal_base_externa').select('origem',{count:'exact',head:true}).eq('origem',o);t.push((o==='TOPO'?'Topo':o)+': '+(r.error?'?':r.count))}
        tot.textContent='No banco agora — '+t.join(' · ');
      }catch(e){tot.textContent=''}
    }
    var ST=null;
    window.BaseExtRotear=function(fs){var dt=new DataTransfer();fs.forEach(function(f){dt.items.add(f)});arq.files=dt.files;sec.scrollIntoView({behavior:'smooth'});bLer.click()};
    bLer.onclick=async function(){
      if(!arq.files.length)return say('Escolha ao menos um arquivo.','er');
      bLer.disabled=true;bGrava.disabled=true;ST=null;prev.textContent='';say('Lendo…');
      try{
        var tudo=[];
        for(var i=0;i<arq.files.length;i++){var r=await ler(arq.files[i]);if(!r.abas)throw new Error('"'+arq.files[i].name+'": não reconheci as colunas do HAG nem do Topo. '+(r.dica||'HAG precisa de "Candidato - CRM"; Topo precisa de "Candidato" e "Data Pago RA".'));tudo=tudo.concat(r.rows)}
        var f=filtra(tudo,corte.value||CORTE);ST=f.ok;
        var por={HAG:0,TOPO:0};f.ok.forEach(function(x){por[x.origem]++});
        var lidasHag=tudo.filter(function(x){return x.origem==='HAG'}).length,lidasTopo=tudo.length-lidasHag;
        var tb=el('table','width:100%;border-collapse:collapse;font-size:.85rem;margin-top:6px');
        [['Base','Linhas lidas','Vão para o banco'],['HAG',lidasHag,por.HAG],['Topo',lidasTopo,por.TOPO]].forEach(function(l,i){var tr=el('tr','');l.forEach(function(c){tr.appendChild(el(i?'td':'th','border-bottom:1px solid #e6e9f2;padding:4px 8px;text-align:'+(i||0?'right':'left'),String(c)))});tb.appendChild(tr)});
        prev.appendChild(tb);
        prev.appendChild(el('div','font-size:.8rem;color:#5b6577;margin:4px 0','Ignoradas: '+f.ign+' (chave inválida ou anterior a '+(corte.value||CORTE).split('-').reverse().join('/')+'). Repetidas no mesmo arquivo ficam com a mais recente.'));
        var amo=el('table','width:100%;border-collapse:collapse;font-size:.8rem');
        var cab=el('tr','');['Base','Candidato','Nome','CPF','Consultor','Data'].forEach(function(c){cab.appendChild(el('th','text-align:left;padding:3px 8px;border-bottom:1px solid #e6e9f2',c))});amo.appendChild(cab);
        f.ok.slice(0,5).forEach(function(x){var tr=el('tr','');[x.origem,x.candidato,x.nome||'—',mascCpf(x.cpf),x.consultor||'—',(x.data_pagamento||x.data_qualificado||'').slice(0,10).split('-').reverse().join('/')].forEach(function(c){tr.appendChild(el('td','padding:3px 8px',c))});amo.appendChild(tr)});
        prev.appendChild(el('div','font-weight:600;margin-top:6px','Amostra (CPF mascarado)'));prev.appendChild(amo);
        if(f.ok.length){bGrava.disabled=false;say('Prévia pronta. Confira e clique em "Gravar no banco".','ok')}else say('Nada para gravar com esses arquivos e essa data.','er');
      }catch(e){say(e.message,'er')}
      finally{bLer.disabled=false}
    };
    bGrava.onclick=async function(){
      if(!ST||!ST.length)return;bGrava.disabled=true;bLer.disabled=true;
      try{
        await Auth.ready;var stamp=new Date().toISOString(),feitas=0;
        for(var i=0;i<ST.length;i+=LOTE){
          var ch=ST.slice(i,i+LOTE).map(function(r){var o=Object.assign({},r);o.atualizado_em=stamp;return o});
          for(var t=0;;t++){
            var r=await Auth.client.from('portal_base_externa').upsert(ch,{onConflict:'origem,candidato'});
            if(!r.error)break;if(t>=2)throw new Error(r.error.message);
            await new Promise(function(ok){setTimeout(ok,1500*(t+1))});
          }
          feitas+=ch.length;say('Gravando… '+feitas+' de '+ST.length);
        }
        say('Pronto: '+feitas+' cadastros gravados/atualizados.','ok');ST=null;prev.textContent='';totais();
      }catch(e){say('Não gravou tudo: '+e.message,'er');bGrava.disabled=false}
      finally{bLer.disabled=false}
    };
    totais();
  }
  Auth.ready.then(function(){var u=Auth.current();if(!u||u.perfil==='consultor'||u.ro)return;if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar()});
})();
