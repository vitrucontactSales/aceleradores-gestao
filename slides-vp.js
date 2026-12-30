// Apresentação VP (6 slides, 16:9) no formato aprovado. Números vêm do painel; todo texto é editável. Nada de número da empresa aqui.
function SlidesVP(R,mes,ed={}){
const h=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nf=(v,d=0)=>Number.isFinite(v)?v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}):'–';
const pc=(v,d=1)=>Number.isFinite(v)?nf(v*100,d)+'%':'–';
const sn=(v,s='')=>Number.isFinite(v)?(v>0?'+':v<0?'−':'')+nf(Math.abs(v))+s:'';
const br=iso=>iso.slice(8)+'/'+iso.slice(5,7);
const NM=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const mm=+mes.slice(5),M_=NM[mm-1],Mm=M_[0].toUpperCase()+M_.slice(1),P=NM[mm%12],Pm=P[0].toUpperCase()+P.slice(1);
const[uc,ua]=R.M,ref=br(R.ref),gap=m=>m.gap,gapT=uc.gap+ua.gap;
const marca=s=>s.replace(/Uniasselvi/g,'<mark>Uniasselvi</mark>').replace(/UniCesumar/g,'<b class="uc">UniCesumar</b>');
// texto editável: o que foi digitado vale mais que o automático
const E=(id,auto,m)=>{const t=ed[id]??auto,x=h(t);return`<span contenteditable="plaintext-only" data-id="${id}" data-auto="${h(auto)}">${m?marca(x):x}</span>`};
const tab=(id,cab,lin,cls='')=>`<table class="${cls}"><tr>${cab.map((c,i)=>`<th>${E(id+'h'+i,c)}</th>`).join('')}</tr>${lin.map((l,j)=>`<tr>${l.map((c,i)=>`<td>${E(id+j+'_'+i,c)}</td>`).join('')}</tr>`).join('')}</table>`;
const card=(id,cls,rot,val,sub)=>`<div class="c ${cls}"><h4>${E(id+'r',rot)}</h4><b>${E(id+'v',val)}</b><p>${E(id+'s',sub)}</p></div>`;
const slide=(sobre,tit,corpo,nota,id)=>`<section>${sobre?`<div class="so">${E(id+'so',sobre)}</div>`:''}<h2>${E(id+'t',tit,1)}</h2>${corpo}${nota?`<div class="nota">${E(id+'n',nota,1)}</div>`:''}</section>`;

// últimas duas semanas completas
const cmp=m=>{const f=m.S.filter(s=>!s.futura&&!s.parcial);const a=f.at(-2),b=f.at(-1);return a&&b?{a,b,tot:b.t-a.t}:null};
const sem=m=>m.S.filter(s=>!s.futura);
const dd=s=>{let[i,f]=s.rot.split(' a ').map(x=>x.slice(0,2));if(s.parcial)f=R.ref.slice(8);return(i===f?i:i+'–'+f)+(s.parcial?'*':'')};
const esperado=m=>m.t/m.esp;
const conv2=v=>pc(v,v<.03?2:1);

const s1=`<section class="capa"><div class="kk">${E('1k','Vitru · Contact Sales · Sede + HAG')}</div><h1>${E('1t',`Resultados de ${M_} e plano de recuperação`)}</h1></section>`;

const queda=m=>{const c=cmp(m);return c&&c.tot<0?`Queda de ${pc(-c.tot/c.a.t,0)} na semana de ${c.b.rot}`:'–'};
const at=R.t/R.meta;
const s2=slide('',`${Mm} está em ${pc(at,0)} da meta${R.proj<R.meta?` e não fecha no mês; a decisão é recuperar em ${P}`:''}`,
 `<div class="cards">${card('2a','',`Vitru em ${M_}`,nf(R.t),`${pc(at)} de ${nf(R.meta)} · faltam ${nf(Math.max(R.meta-R.t,0))}`)}${[uc,ua].map((m,i)=>card('2b'+i,i?'ua':'uc',m.nome,pc(m.t/m.c.meta),`${nf(m.t)} de ${nf(m.c.meta)} · faltam ${nf(m.gap)}`)).join('')}${card('2d','','Tendência de fechamento','≈ '+nf(R.proj),`cerca de ${pc(R.proj/R.meta,0)} da meta`)}</div>`+
 tab('2q',['','UniCesumar','Uniasselvi'],[['Destaque','–',`${pc(ua.t/R.t,0)} das matrículas Vitru no mês`],['Ofensor',queda(uc)+', puxada por volume',`Conversão caiu de ${pc(sem(ua)[0]?.taxa)} para ${pc(cmp(ua)?.b.taxa)} em quatro semanas`],['Oportunidade','–','–'],['Ação principal','–','–']],'q'),
 `Parcial em ${ref}. Tendência é estimativa: realizado mais os dias restantes no ritmo das últimas semanas.`,'2');

const nC=R.taxa*R.convs;
const s3=slide('Visão consolidada · Vitru Contact Sales','Uniasselvi responde pela maior parte das matrículas; UniCesumar, pela maior parte das conversas',
 `<div class="cards">${card('3a','','Acumulado no processo',nf(R.proc),`matrículas até ${ref}`)}${card('3b','',Mm,nf(R.t),'matrículas, sede + HAG')}${card('3c','',`Conversas em ${M_}`,nf(R.convs),'ativas e receptivas')}${card('3d','','Conversão',pc(R.taxa,2),`${nf(nC)} ÷ ${nf(R.convs)} (ver nota)`)}</div>
 <div class="duo">${[uc,ua].map((m,i)=>`<div class="bl ${i?'ua':'uc'}"><h3>${m.nome}</h3>${[['Acumulado',m.proc,R.proc],[Mm,m.t,R.t],['Conversas',m.convs,R.convs]].map(([r,v,t],j)=>`<div><p>${r}</p><b>${E(`3e${i}${j}v`,nf(v))}</b><p>${E(`3e${i}${j}s`,pc(v/t)+' da Vitru')}</p></div>`).join('')}</div>`).join('')}</div>`,
 'Conversão: UniCesumar só sede.','3');

const res=(m,i)=>tab('4'+i,[m.nome,'Resultado'],[['Matrículas no processo',`${nf(m.proc)} (${pc(m.proc/m.c.procMeta)} de ${nf(m.c.procMeta)})`],[`Matrículas em ${M_}`,nf(m.t)],['Sede · HAG',`${nf(m.sede)} · ${nf(m.hag)}`],['Conversas atendidas',nf(m.convs)],[i?'Conversão':'Conversão da sede',pc(m.taxa,2)],['Parte do resultado Vitru no mês',pc(m.t/R.t)],[`Gap de ${M_}`,nf(m.gap)]],'r '+(i?'ua':'uc'));
const s4=slide('Visão por bandeira',`UniCesumar está mais perto da meta; Uniasselvi concentra ${Math.abs(gap(ua)/gapT-.75)<.02?'três quartos':pc(gap(ua)/gapT,0)} do gap`,
 `<div class="duo">${res(uc,0)}<div>${res(ua,1)}<p class="comp">${E('4c','–')}</p></div></div>`,
 `${Mm} até ${ref}. Conversões não são comparáveis entre bandeiras: bases e regras diferentes.`,'4');

const graf=(m,i)=>{const W=526,H=170,S=m.S.filter(s=>!s.futura),pts=[...S.map((s,k)=>({l:br(m.fim[k]),v:s.ac,e:s.acE})),{l:br(m.ult),v:m.proj,e:m.c.meta,p:1}];
 const n=pts.length,bw=W/n,mx=Math.max(m.c.meta,m.proj,1)*1.18,y=v=>H-18-v/mx*(H-30),x=k=>(k+.5)*bw,cor=i?'#111':'#124E78',ln=i?'#C9B400':'#246BF7';
 return`<svg viewBox="0 0 ${W} ${H}" width="100%">${pts.map((p,k)=>`<rect x="${x(k)-25}" y="${y(p.v)}" width="50" height="${H-18-y(p.v)}" rx="4" ${p.p?'fill="none" stroke="#111" stroke-dasharray="5 4"':`fill="${cor}"`}/><text x="${x(k)}" y="${H-23}" text-anchor="middle" font-weight="700" fill="${p.p?'#14213d':'#fff'}">${p.p?'≈ ':''}${nf(p.v)}</text><text x="${x(k)}" y="${H-3}" text-anchor="middle" fill="#4a5568">${p.l}</text>`).join('')}<polyline fill="none" stroke="${ln}" stroke-width="3" points="${pts.map((p,k)=>x(k)+','+y(p.e)).join(' ')}"/>${pts.map((p,k)=>`<circle cx="${x(k)}" cy="${y(p.e)}" r="4" fill="#fff" stroke="${ln}" stroke-width="2.5"/><rect x="${x(k)-22}" y="${y(p.e)-27}" width="44" height="18" rx="3" fill="${i?'#FFEA00':ln}"/><text x="${x(k)}" y="${y(p.e)-14}" text-anchor="middle" font-weight="700" fill="${i?'#111':'#fff'}">${nf(p.e)}</text>`).join('')}</svg>`};
const semanal=(m,i)=>{let a;const L=sem(m).map(s=>{const r=[dd(s),nf(s.meta),nf(s.t),a?sn((s.t/a.t-1)*100,'%'):'',nf(s.conv),a&&!s.parcial?sn((s.conv/a.conv-1)*100,'%'):'',conv2(s.taxa)];if(s.parcial)r[3]='';a=s;return r});
 return`<div><h3 class="${i?'ua':'uc'}">${m.nome} (${i?'segunda a domingo':'terça a segunda'})</h3>${graf(m,i)}${tab('5'+i,['Semana','Meta','Real','Var.','Conversas','Var.','Conv.'],L,'w '+(i?'ua':'uc'))}</div>`};
const s5=slide(`Evolução semanal · ${M_} · matrículas acumuladas, sede + HAG`,`Abaixo do esperado nas duas: UniCesumar em ${pc(esperado(uc),0)} e Uniasselvi em ${pc(esperado(ua),0)} até ${ref}`,
 `<p class="leg"><b>Barras:</b> onde estamos (acumulado) · <b>Linha:</b> esperado (meta acumulada) · <b>Barra vazada:</b> projeção</p><div class="duo">${semanal(uc,0)}${semanal(ua,1)}</div>`,
 '* Parcial. UniCesumar: conversas e conversão só da sede.','5');

const diag=(m,i)=>{const c=cmp(m),L=[];
 if(c){const{a,b}=c,vol=(b.conv-a.conv)*a.taxa,cv=(b.taxa-a.taxa)*b.conv,dC=a.conv?pc(Math.abs(b.conv/a.conv-1),0):'–';
  L.push([`Variação total (${nf(a.t)} → ${nf(b.t)})`,sn(c.tot)],[`Menos conversas${i?'':' na sede'} (${b.conv<a.conv?'−':'+'}${dC})`,sn(vol)],[`Conversão${i?'':' da sede'} (${conv2(a.taxa)} → ${conv2(b.taxa)})`,sn(cv)]);
  if(!i)L.push([`HAG (${nf(a.hag)} → ${nf(b.hag)}), sem conversas na base`,sn(b.hag-a.hag)])}
 const porDia=m.convAnt/(m.diasConv||1),cl=i?'ua':'uc';
 return`<div><h3 class="${cl}">${i?'Uniasselvi: faltaram volume e conversão':'UniCesumar: faltou volume'}</h3>${tab('6a'+i,['Por que caiu na última semana','Matrículas'],L,'d '+cl)}
 <div class="trio">${card(`6g${i}`,cl,`Gap de ${M_}`,nf(m.gap),`≈ ${nf(m.nec/1000,1)} mil conv.`)}${card(`6f${i}`,cl,'Fecha em','≈ '+nf(m.proj),`${pc(m.proj/m.c.meta,0)} de ${nf(m.c.meta)}`)}${card(`6j${i}`,cl,i?Pm:Pm+', sede','–',`conv./dia, hoje ${nf(Math.round(porDia/100)*100)}`)}</div>
 ${tab('6b'+i,['Ação proposta','Alvo'],Array.from({length:4},()=>['–','–']),'d al '+cl)}</div>`};
const s6=slide('Diagnóstico e plano de ação','UniCesumar: recompor volume. Uniasselvi: volume e conversão',`<div class="duo">${diag(uc,0)}${diag(ua,1)}</div>`,
 `Semanas comparadas: as duas últimas completas de cada bandeira. Projeções e alvos são estimativas a validar.`,'6');
return s1+s2+s3+s4+s5+s6;
}
SlidesVP.css=`
@font-face{font-family:IV;src:url(https://cdn.jsdelivr.net/npm/@fontsource/inter@5/files/inter-latin-400-normal.woff2);font-weight:400}
@font-face{font-family:IV;src:url(https://cdn.jsdelivr.net/npm/@fontsource/inter@5/files/inter-latin-600-normal.woff2);font-weight:600}
@font-face{font-family:IV;src:url(https://cdn.jsdelivr.net/npm/@fontsource/inter@5/files/inter-latin-700-normal.woff2);font-weight:700}
#pv-deck{margin-top:8px}
#pv-deck section{position:relative;width:1100px;height:619px;margin:0 0 12px;background:#FAFAF7;color:#14213d;font:14px/1.3 IV,Inter,sans-serif;overflow:hidden;box-sizing:border-box;padding:50px 73px 0;text-align:left;zoom:var(--z,1)}
#pv-deck section *{box-sizing:border-box;margin:0;padding:0;letter-spacing:0;text-transform:none}
#pv-deck .capa{background:#14213d;color:#FAFAF7;padding-top:221px}.capa .kk{color:#F2B63D;font-weight:600;font-size:16px;margin-bottom:20px!important}
#pv-deck h1,#pv-deck h2,#pv-deck h3,#pv-deck h4,#pv-deck .c>b,#pv-deck .bl b{font-family:"Liberation Sans",Arial,Helvetica,sans-serif;font-weight:700}
#pv-deck h1{font-size:54px;line-height:1.08;color:#FAFAF7}
#pv-deck h2{font-size:29.5px;line-height:1.17;color:#124E78;margin-bottom:16px}
#pv-deck .so{font-size:16px;font-weight:600;color:#4a5568;margin-bottom:13px}
#pv-deck mark{background:#FFEA00;color:#111;padding:0 4px;border-radius:2px}#pv-deck .nota .uc{color:#124E78}#pv-deck h2 b{font-weight:inherit}
#pv-deck .nota{position:absolute;left:73px;right:73px;bottom:26px;font-size:13.5px;color:#4a5568}
#pv-deck .cards{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-bottom:16px}
#pv-deck .c{background:#EDEFF4;border-top:4px solid #124E78;border-radius:9px;padding:14px 18px;height:150px}
#pv-deck .c h4{font-size:20px;line-height:1.2}#pv-deck .c>b{display:block;font-size:36px;line-height:1.2}#pv-deck .c p{font-size:15.5px;line-height:1.45}
#pv-deck .c.uc,#pv-deck .bl.uc{background:#124E78;color:#fff;border:0;border-bottom:6px solid #246BF7}
#pv-deck .c.ua,#pv-deck .bl.ua{background:#FFEA00;color:#111;border:0;border-bottom:6px solid #000}
#pv-deck .duo{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start}
#pv-deck .bl{border-radius:9px;padding:14px 23px 18px;height:159px;display:grid;grid-template-columns:repeat(3,1fr);align-content:start;row-gap:6px}
#pv-deck .bl h3{grid-column:1/-1;font-size:20px}#pv-deck .bl b{font-size:31px}#pv-deck .bl p{font-size:13.5px}
#pv-deck table{width:100%;border-collapse:collapse;font-size:15.5px;background:none}
#pv-deck th,#pv-deck td{padding:8px 10px;text-align:left;border:0;border-bottom:1px solid #d5d9e0;vertical-align:middle;font-size:inherit;color:inherit;background:none}
#pv-deck th{background:#124E78;color:#fff;font-weight:700;border:0}#pv-deck table.ua th{background:#000;color:#FFEA00}
#pv-deck table.q th:last-child{background:#000;color:#FFEA00}#pv-deck .q td:first-child{font-weight:700;width:130px}#pv-deck .q td:nth-child(2){width:426px}
#pv-deck .r td{padding:7.5px 10px}#pv-deck .r td:last-child,#pv-deck .r th:last-child{width:200px}#pv-deck .r tr:nth-child(3) td:last-child,#pv-deck .r tr:last-child td:last-child{font-weight:700}
#pv-deck .comp{font-size:15.5px;margin-top:12px!important}
#pv-deck .duo{column-gap:28px}#pv-deck h3.uc,#pv-deck h3.ua{font-size:19px;color:#124E78;border-bottom:3px solid #246BF7;padding-bottom:5px;margin-bottom:8px}#pv-deck h3.ua{color:#111;border-color:#FFEA00}
#pv-deck .leg{margin:-6px 0 10px!important;font-size:15.5px}
#pv-deck svg{display:block;font:13.5px IV,Inter,sans-serif}
#pv-deck .w{font-size:13.5px}#pv-deck .w th,#pv-deck .w td{padding:4px 4px}
#pv-deck .d{font-size:13.5px}#pv-deck .d th,#pv-deck .d td{padding:3px 4px}#pv-deck .d td:last-child,#pv-deck .d th:last-child{width:118px;white-space:nowrap}#pv-deck .d:not(.al) tr:nth-child(2) td:last-child{font-weight:700}
#pv-deck .trio{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin:9px 0}
#pv-deck .trio .c{height:113px;padding:9px 10px;border-radius:9px}#pv-deck .trio h4{font:400 14px IV,Inter,sans-serif}#pv-deck .trio .c>b{font-size:27px}#pv-deck .trio p{font-size:13.5px;line-height:1.3}
@media print{
 @page{size:1920px 1080px;margin:0}
 body:has(#inicio:not([hidden]) #pv-deck section) :not(:has(#pv-deck),#pv-deck,#pv-deck *){display:none!important}
 body:has(#inicio:not([hidden]) #pv-deck section),body :has(#pv-deck){display:block!important;zoom:1!important;margin:0!important;padding:0!important;border:0!important;max-width:none!important;width:auto!important;background:none!important}
 #pv-deck{margin:0}
 #pv-deck section{height:618px;zoom:1.74545!important;margin:0;break-after:page}#pv-deck section:last-child{break-after:auto}
 #pv-deck *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
}`;
