/* Painel do dono. Com servidor, tudo vale para todos os aparelhos; sem servidor, só para este. */
(function(){
  'use strict';
  const $=i=>document.getElementById(i),corpo=$('corpo');
  let token='',db=null,pag='geral',filtro={q:'',cat:'',st:''},limite=100;const saude={};
  const PAGS=[['geral','Visão geral'],['canais','Canais'],['categorias','Categorias'],['listas','Listas M3U'],['codigos','Códigos'],['aparelhos','Aparelhos'],['player','Player'],['seguranca','Segurança e cópia']];
  const TIPOS={tv:'TV ao vivo',radio:'Rádio',filme:'Filme ou vídeo',youtube:'YouTube oficial',site:'Atalho para site'};
  function el(t,a,...f){const e=document.createElement(t);for(const k in a||{}){if(k==='on')e.addEventListener('click',a.on);else if(k in e)e[k]=a[k];else e.setAttribute(k,a[k]);}f.flat(Infinity).forEach(x=>{if(x!==null&&x!==undefined&&x!==false)e.append(x);});return e;}
  function nota(t,mal){const n=$('nota');n.textContent=t;n.className='on'+(mal?' mal':'');clearTimeout(nota.t);nota.t=setTimeout(()=>n.className='',mal?6000:3000);}
  const api=(m,c,b)=>Nucleo.pedir('/api/admin/'+c,{metodo:m,corpo:b,token,espera:45000}).catch(e=>{if(e.status===401){token='';sessionStorage.removeItem('envira.token');$('painel').hidden=true;$('entrada').hidden=false;}throw e;});
  const online=()=>Nucleo.online;
  const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'item';
  const idLivre=(s,l)=>{let b=slug(s),i=b,n=2;const u=new Set(l.map(x=>x.id));while(u.has(i))i=b+'-'+n++;return i;};
  const nomeCat=id=>(db.categorias.find(c=>c.id===id)||{}).nome||id;
  const catalogo=d=>({versao:1,config:d.config,categorias:d.categorias,canais:d.canais});
  /* aplica a mudança em uma cópia e só troca se for salva */
  async function mudar(f,ok){
    const novo=JSON.parse(JSON.stringify(db));f(novo);
    try{if(online())await api('PUT','catalogo',catalogo(novo));else if(!Nucleo.gravar('db',catalogo(novo)))throw new Error('Este navegador não deixou salvar. A memória pode estar cheia.');db=novo;nota(ok||'Salvo.');desenhar();return true;}
    catch(e){nota(e.message,true);return false;}}

  /* ---------- entrada ---------- */
  async function abrir(){db=online()?await api('GET','tudo'):Object.assign({codigos:[],aparelhos:[]},JSON.parse(JSON.stringify(Nucleo.ler('db',null)||DADOS)));$('entrada').hidden=true;$('painel').hidden=false;desenhar();}
  $('entrada').addEventListener('submit',async e=>{e.preventDefault();const c=$('cod').value.trim(),er=$('erroEntrada');er.textContent='';
    try{if(online()){token=(await Nucleo.pedir('/api/admin/entrar',{metodo:'POST',corpo:{codigo:c}})).token;sessionStorage.setItem('envira.token',token);}
      else{const l=Nucleo.codigoLocal(c);if(!l||!l.dono)throw new Error('Esse não é o código do dono.');}
      $('cod').value='';await abrir();}catch(x){er.textContent=x.message;}});

  /* ---------- páginas ---------- */
  const cab=(t,...b)=>el('div',{className:'cab'},el('h1',{},t),b);
  const P={
    geral(){
      const n=t=>db.canais.filter(c=>c.tipo===t).length,ruins=Object.values(saude).filter(s=>!s.ok).length;
      corpo.append(cab('Visão geral',el('button',{on:()=>{location.href='index.html';}},'Abrir o player')),
        el('div',{className:'modo'+(online()?' on':'')},online()?'Conectado ao servidor. O que você muda aqui aparece em todos os aparelhos ligados a ele.':'Sem servidor: as mudanças valem só neste aparelho. Para controlar códigos e canais de todas as TVs, abra o painel pelo endereço do seu servidor.'),
        el('div',{className:'nums'},[[n('tv'),'canais de TV'],[n('radio'),'rádios'],[n('filme'),'filmes e desenhos'],[n('youtube'),'canais do YouTube'],[n('site'),'atalhos oficiais'],...(online()?[[db.codigos.filter(c=>c.ativo).length,'códigos ativos'],[db.aparelhos.length,'aparelhos ativados']]:[])].map(([a,b])=>el('div',{},el('b',{},a),el('span',{},b)))),
        el('div',{className:'bloco'},el('h2',{},'Saúde dos canais'),el('p',{},Object.keys(saude).length?Object.keys(saude).length+' testados agora. '+ruins+' sem resposta.':'Teste todos os sinais e veja quais pararam de responder.'),el('button',{className:'pri',id:'btTodos',on:testarTodos},'Testar todos os canais'),ruins?el('button',{style:'margin-left:8px',on:()=>{filtro={q:'',cat:'',st:'mal'};ir('canais');}},'Ver os que falharam'):null),
        online()?el('div',{className:'bloco'},el('h2',{},'Playlist pública'),el('p',{},'Este endereço funciona em qualquer aplicativo que aceite lista M3U.'),el('input',{readOnly:true,value:Nucleo.base+'/playlist.m3u','aria-label':'Endereço da playlist',onfocus(){this.select();}})):null);
    },
    canais(){
      const q=slug(filtro.q||'').replace(/^item$/,''),l=db.canais.filter(c=>(!filtro.cat||c.cat===filtro.cat)&&(!q||slug(c.nome+' '+c.regiao+' '+c.url).includes(q))&&(!filtro.st||(filtro.st==='oculto'?c.oculto:saude[c.id]&&!saude[c.id].ok))).sort((a,b)=>a.numero-b.numero);
      const bus=el('input',{type:'search',placeholder:'Buscar por nome, estado ou link',value:filtro.q,'aria-label':'Buscar canais',oninput(){filtro.q=this.value;limite=100;const p=this.selectionStart;desenhar();const n=corpo.querySelector('input[type=search]');n.focus();n.setSelectionRange(p,p);}});
      const sc=el('select',{'aria-label':'Categoria',onchange(){filtro.cat=this.value;limite=100;desenhar();}},el('option',{value:''},'Todas as categorias'),db.categorias.map(c=>el('option',{value:c.id},c.nome)));sc.value=filtro.cat;
      const ss=el('select',{'aria-label':'Situação',onchange(){filtro.st=this.value;desenhar();}},[['','Todos'],['oculto','Ocultos'],['mal','Com falha']].map(o=>el('option',{value:o[0]},o[1])));ss.value=filtro.st;
      corpo.append(cab('Canais',el('button',{className:'pri',on:()=>editar()},'Adicionar canal')),el('div',{className:'filtros'},bus,sc,ss),
        el('div',{className:'tab'},el('table',{},el('thead',{},el('tr',{},['Nº','Nome','Categoria','Tipo','Link','Sinal',''].map(x=>el('th',{},x)))),el('tbody',{},l.slice(0,limite).map(c=>el('tr',{className:c.oculto?'off':''},el('td',{},c.numero),el('td',{},el('b',{},c.nome),el('br'),c.regiao),el('td',{},nomeCat(c.cat)),el('td',{},TIPOS[c.tipo]),el('td',{className:'url',title:c.url},c.url),el('td',{},selo(c)),
          el('td',{className:'ac'},c.tipo==='tv'||c.tipo==='radio'||c.tipo==='filme'?el('button',{on:e=>testarUm(c,e.target)},'Testar'):null,el('button',{on:()=>editar(c)},'Editar'),el('button',{on:()=>mudar(d=>{const x=d.canais.find(y=>y.id===c.id);if(x.oculto)delete x.oculto;else x.oculto=true;},c.oculto?c.nome+' voltou ao player.':c.nome+' ficou oculto.')},c.oculto?'Mostrar':'Ocultar'),el('button',{className:'per',on:()=>confirmar('Apagar '+c.nome+'?','O canal sai do player e da playlist.','Apagar canal',()=>mudar(d=>{d.canais=d.canais.filter(y=>y.id!==c.id);},c.nome+' foi apagado.'))},'Apagar')))))),
          l.length?null:el('p',{className:'mais'},'Nenhum canal com esse filtro.'),l.length>limite?el('div',{className:'mais'},el('button',{on:()=>{limite+=200;desenhar();}},'Mostrar mais '+(l.length-limite))):null));
    },
    categorias(){
      const mover=(i,d)=>mudar(x=>{const [c]=x.categorias.splice(i,1);x.categorias.splice(i+d,0,c);},'Ordem salva.');
      corpo.append(cab('Categorias',el('button',{className:'pri',on:()=>perguntar('Nova categoria','Nome','',v=>mudar(d=>d.categorias.push({id:idLivre(v,d.categorias),nome:v}),'Categoria criada.'))},'Nova categoria')),
        el('div',{className:'tab'},el('table',{},el('thead',{},el('tr',{},['Nome','Canais',''].map(x=>el('th',{},x)))),el('tbody',{},db.categorias.map((c,i)=>{const n=db.canais.filter(x=>x.cat===c.id).length;return el('tr',{},el('td',{},el('b',{},c.nome)),el('td',{},n),el('td',{className:'ac'},el('button',{disabled:!i,on:()=>mover(i,-1)},'Subir'),el('button',{disabled:i===db.categorias.length-1,on:()=>mover(i,1)},'Descer'),el('button',{on:()=>perguntar('Renomear categoria','Nome',c.nome,v=>mudar(d=>{d.categorias[i].nome=v;}))},'Renomear'),
          el('button',{className:'per',on:()=>confirmar('Apagar '+c.nome+'?',n?'Os '+n+' canais desta categoria também serão apagados.':'A categoria está vazia.','Apagar categoria',()=>mudar(d=>{d.categorias=d.categorias.filter(x=>x.id!==c.id);d.canais=d.canais.filter(x=>x.cat!==c.id);},'Categoria apagada.'))},'Apagar')));})))));
    },
    listas(){
      const ta=el('textarea',{id:'m3u',placeholder:'#EXTM3U\n#EXTINF:-1 group-title="Acre",Nome do canal\nhttps://...'}),u=el('input',{id:'m3uUrl',type:'url',placeholder:'https://exemplo.com/lista.m3u'});
      const arq=el('input',{id:'m3uArq',type:'file',accept:'.m3u,.m3u8,.txt',async onchange(){if(this.files[0]){ta.value=await this.files[0].text();nota('Arquivo carregado. Confira e importe.');}}});
      corpo.append(cab('Listas M3U'),
        el('div',{className:'bloco'},el('h2',{},'Importar'),el('p',{},'Inclua só canais abertos. Links repetidos são ignorados e grupos novos viram categorias.'),
          el('label',{htmlFor:'m3uUrl'},'Endereço da lista'),u,el('button',{async onclick(){this.disabled=true;try{ta.value=online()?(await api('POST','baixar',{url:u.value.trim()})).texto:await(await fetch(u.value.trim())).text();nota('Lista carregada. Confira e importe.');}catch(e){nota(online()?e.message:'Não consegui baixar daqui. Baixe o arquivo e envie abaixo.',true);}this.disabled=false;}},'Buscar lista'),
          el('label',{htmlFor:'m3uArq'},'Ou um arquivo'),arq,el('label',{htmlFor:'m3u'},'Ou cole o conteúdo'),ta,
          el('button',{className:'pri',on:()=>importar(ta.value)},'Importar canais')),
        el('div',{className:'bloco'},el('h2',{},'Exportar'),el('p',{},'Baixa a sua lista para usar em outros aplicativos. Atalhos de sites e canais do YouTube ficam de fora, porque não são sinais diretos.'),el('button',{on:()=>baixar('iptvfeijo.m3u',M3U.escrever(db.canais,db.categorias),'audio/x-mpegurl')},'Baixar lista M3U')));
    },
    codigos(){
      if(!online())return semServidor('Códigos','Os códigos de fábrica funcionam no aplicativo sem servidor. Para criar, bloquear e contar usos, abra o painel pelo servidor.');
      corpo.append(cab('Códigos',el('button',{className:'pri',on:novoCodigo},'Criar código')),
        el('div',{className:'tab'},el('table',{},el('thead',{},el('tr',{},['Código','Para quem','Aparelhos','Situação',''].map(x=>el('th',{},x)))),el('tbody',{},db.codigos.map(c=>{const n=db.aparelhos.filter(a=>a.codigo===c.codigo).length;return el('tr',{className:c.ativo?'':'off'},el('td',{className:'cod'},c.codigo),el('td',{},c.nome),el('td',{},n+(c.limite?' de '+c.limite:', sem limite')),el('td',{},el('span',{className:'st '+(c.ativo?'ok':'mal')},c.dono?'Dono':c.ativo?'Ativo':'Desativado')),
          el('td',{className:'ac'},c.dono?null:[el('button',{on:()=>acao('PUT','codigos',{codigo:c.codigo,ativo:!c.ativo},c.ativo?'Código desativado.':'Código ativado.')},c.ativo?'Desativar':'Ativar'),el('button',{className:'per',on:()=>confirmar('Apagar o código '+c.codigo+'?',n?'Os '+n+' aparelhos que usam este código vão pedir ativação de novo.':'Ninguém está usando este código.','Apagar código',()=>acao('DELETE','codigos',{codigo:c.codigo},'Código apagado.'))},'Apagar')]));})))));
    },
    aparelhos(){
      if(!online())return semServidor('Aparelhos','A lista de aparelhos ativados fica no servidor.');
      const dt=s=>new Date(s).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
      corpo.append(cab('Aparelhos'),db.aparelhos.length?el('div',{className:'tab'},el('table',{},el('thead',{},el('tr',{},['Aparelho','Código','Ativado em','Visto por último',''].map(x=>el('th',{},x)))),el('tbody',{},db.aparelhos.map(a=>el('tr',{},el('td',{},el('b',{},a.nome),el('br'),a.id),el('td',{},a.codigo),el('td',{},dt(a.em)),el('td',{},dt(a.visto)),el('td',{className:'ac'},el('button',{className:'per',on:()=>confirmar('Remover este aparelho?','Ele vai pedir um código na próxima vez que abrir.','Remover aparelho',()=>acao('DELETE','aparelhos',{id:a.id},'Aparelho removido.'))},'Remover'))))))):el('p',{},'Nenhum aparelho ativado ainda. Quando alguém digitar um código no player, ele aparece aqui.'));
    },
    player(){
      const c=db.config,cs=[['nome','Nome do player'],['frase','Frase de abertura'],['dev','Desenvolvedor'],['dono','Dono da plataforma'],['cidade','Cidade'],['contato','Contato para emissoras (aparece em “Sobre”)']],ins={};
      const sk=el('select',{id:'c-skin'},[['envira','Rio Envira'],['acai','Açaí'],['seringal','Seringal'],['acre','Estrela do Acre'],['pilha','Rádio de Pilha']].map(o=>el('option',{value:o[0]},o[1])));sk.value=c.skin;
      corpo.append(cab('Player'),el('div',{className:'bloco'},cs.map(([k,t])=>[el('label',{htmlFor:'c-'+k},t),ins[k]=el('input',{id:'c-'+k,value:c[k]||''})]),el('label',{htmlFor:'c-skin'},'Skin inicial'),sk,el('p',{},'Cada pessoa ainda pode trocar a skin no próprio aparelho.'),el('button',{className:'pri',on:()=>{if(!ins.nome.value.trim())return nota('O player precisa de um nome.',true);mudar(d=>{cs.forEach(([k])=>d.config[k]=ins[k].value.trim());d.config.skin=sk.value;},'Player atualizado.');}},'Salvar mudanças')));
    },
    seguranca(){
      const n=el('input',{id:'nv',inputMode:'numeric',maxLength:6});
      const arq=el('input',{id:'bk',type:'file',accept:'.json',async onchange(){try{const j=JSON.parse(await this.files[0].text());if(!j.canais||!j.categorias||!j.config)throw 0;confirmar('Restaurar esta cópia?','Ela substitui os '+db.canais.length+' canais atuais por '+j.canais.length+'. Os códigos não mudam.','Restaurar cópia',()=>mudar(d=>Object.assign(d,catalogo(j)),'Cópia restaurada.'));}catch(e){nota('Esse arquivo não é uma cópia do IPTVFeijó.',true);}this.value='';}});
      corpo.append(cab('Segurança e cópia'),
        online()?el('div',{className:'bloco'},el('h2',{},'Código do dono'),el('p',{},'Ele abre este painel. Não dê este código a espectadores: crie outros em Códigos.'),el('label',{htmlFor:'nv'},'Novo código, com 6 números'),n,el('button',{on:async()=>{try{await api('POST','dono',{novo:n.value.trim()});nota('Código trocado. Entre de novo.');sair();}catch(e){nota(e.message,true);}}},'Trocar código')):null,
        el('div',{className:'bloco'},el('h2',{},'Cópia de segurança'),el('p',{},'Guarda canais, categorias e textos do player.'),el('button',{on:()=>baixar('iptvfeijo-copia.json',JSON.stringify(catalogo(db),null,1),'application/json')},'Baixar cópia'),el('label',{htmlFor:'bk'},'Restaurar de um arquivo'),arq),
        online()?null:el('div',{className:'bloco'},el('h2',{},'Voltar ao original'),el('p',{},'Desfaz as mudanças feitas neste aparelho.'),el('button',{className:'per',on:()=>confirmar('Voltar ao catálogo original?','As mudanças feitas neste aparelho serão perdidas.','Voltar ao original',()=>{Nucleo.gravar('db',null);abrir();nota('Catálogo original de volta.');})},'Voltar ao original')),
        el('button',{on:sair},'Sair do painel'));
    }
  };
  function semServidor(t,p){corpo.append(cab(t),el('div',{className:'modo'},p));}
  async function sair(){if(online())api('POST','sair',{}).catch(()=>{});token='';sessionStorage.removeItem('envira.token');$('painel').hidden=true;$('entrada').hidden=false;$('cod').focus();}
  async function acao(m,c,b,ok){try{const r=await api(m,c,b);db=await api('GET','tudo');desenhar();nota(ok);return r;}catch(e){nota(e.message,true);}}
  function ir(p){pag=p;desenhar();scrollTo(0,0);}
  function desenhar(){
    $('nomeP').textContent=db.config.nome;$('devP').textContent=db.config.dev;$('cidP').textContent=db.config.cidade;
    $('menu').replaceChildren(...PAGS.map(p=>el('button',{className:p[0]===pag?'on':'',on:()=>ir(p[0])},p[1])));corpo.replaceChildren();P[pag]();}
  function baixar(n,t,m){const a=el('a',{href:URL.createObjectURL(new Blob([t],{type:m})),download:n});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);}

  /* ---------- diálogos ---------- */
  function dlg(t,campos,ok,ao){const d=$('dlg'),f=el('form',{method:'dialog'},el('h2',{},t),campos,el('div',{className:'pe'},el('button',{type:'button',on:()=>d.close()},'Cancelar'),el('button',{className:'pri'},ok)));
    f.addEventListener('submit',async e=>{e.preventDefault();if(await ao()!==false)d.close();});d.replaceChildren(f);d.showModal();}
  const confirmar=(t,p,ok,ao)=>dlg(t,el('p',{style:'margin-top:10px'},p),ok,()=>{ao();});
  const perguntar=(t,r,v,ao)=>{const i=el('input',{id:'perg',value:v,required:true});dlg(t,[el('label',{htmlFor:'perg'},r),i],'Salvar',()=>{const x=i.value.trim();if(!x)return false;return ao(x);});i.focus();};
  function novoCodigo(){const c=el('input',{id:'nc',inputMode:'numeric',maxLength:6,placeholder:'Vazio: o sistema sorteia'}),n=el('input',{id:'nn',required:true,placeholder:'Ex.: Sala da Maria'}),l=el('input',{id:'nl',type:'number',min:0,value:1});
    dlg('Criar código',[el('label',{htmlFor:'nn'},'Para quem é'),n,el('label',{htmlFor:'nc'},'Código de 6 números'),c,el('label',{htmlFor:'nl'},'Quantos aparelhos (0 = sem limite)'),l],'Criar código',async()=>{const r=await acao('POST','codigos',{codigo:c.value.trim(),nome:n.value,limite:l.value},'Código criado.');if(!r)return false;nota('Código criado: '+r.codigo);});}
  function editar(c){
    const n=c||{nome:'',url:'',tipo:'tv',cat:filtro.cat||db.categorias[0]?.id,regiao:'AC',numero:Math.max(0,...db.canais.map(x=>x.numero))+1,logo:'',desc:''},i={};
    const cp=(k,t,a)=>el('div',{},el('label',{htmlFor:'e-'+k},t),i[k]=el('input',Object.assign({id:'e-'+k,value:n[k]??''},a)));
    i.tipo=el('select',{id:'e-tipo'},Object.entries(TIPOS).map(([v,t])=>el('option',{value:v},t)));i.tipo.value=n.tipo;i.cat=el('select',{id:'e-cat'},db.categorias.map(x=>el('option',{value:x.id},x.nome)));i.cat.value=n.cat;
    i.geo=el('input',{type:'checkbox',checked:!!n.geo});
    dlg(c?'Editar canal':'Adicionar canal',[cp('nome','Nome',{required:true}),cp('url','Link (m3u8, mp3, mp4, YouTube ou site)',{required:true,type:'url'}),el('div',{className:'duas'},el('div',{},el('label',{htmlFor:'e-tipo'},'Tipo'),i.tipo),el('div',{},el('label',{htmlFor:'e-cat'},'Categoria'),i.cat),cp('numero','Número no controle',{type:'number',min:1}),cp('regiao','Estado ou país')),cp('logo','Link do logotipo (opcional)',{type:'url'}),cp('desc','Descrição (opcional)'),el('label',{className:'ck'},i.geo,'Só abre no Brasil')],c?'Salvar canal':'Adicionar canal',()=>{
      const url=i.url.value.trim();if(!/^https?:\/\//i.test(url)){nota('O link precisa começar com http:// ou https://.',true);return false;}
      const num=+i.numero.value||0,rep=db.canais.find(x=>x.numero===num&&x.id!==(c&&c.id));if(num&&rep){nota('O número '+num+' já é de '+rep.nome+'.',true);return false;}
      return mudar(d=>{let x=c&&d.canais.find(y=>y.id===c.id);if(!x){x={id:idLivre(i.nome.value,d.canais)};d.canais.push(x);}
        Object.assign(x,{nome:i.nome.value.trim(),url,tipo:i.tipo.value,cat:i.cat.value,numero:num,regiao:i.regiao.value.trim(),logo:i.logo.value.trim(),desc:i.desc.value.trim()});if(i.geo.checked)x.geo=true;else delete x.geo;},c?'Canal salvo.':'Canal adicionado.');});}
  function importar(t){
    const l=M3U.ler(t),tem=new Set(db.canais.map(c=>c.url)),novos=l.filter(x=>!tem.has(x.url)&&tem.add(x.url));
    if(!l.length)return nota('Não achei canais nesse texto. Confira se é uma lista M3U.',true);if(!novos.length)return nota('Todos os '+l.length+' canais dessa lista já estão no player.');
    confirmar('Importar '+novos.length+' canais?',(l.length-novos.length)+' repetidos serão ignorados. Você é responsável por incluir apenas canais abertos.','Importar canais',()=>mudar(d=>{
      let n=Math.max(0,...d.canais.map(c=>c.numero));const ids=new Set(d.canais.map(c=>c.id)),cat={};d.categorias.forEach(c=>cat[slug(c.nome)]=c.id);
      novos.forEach(x=>{const g=slug(x.grupo);if(!cat[g]){const id=idLivre(x.grupo,d.categorias);d.categorias.push({id,nome:x.grupo});cat[g]=id;}
        let b=slug(x.nome),id=b,k=2;while(ids.has(id))id=b+'-'+k++;ids.add(id);d.canais.push({id,numero:++n,nome:x.nome,cat:cat[g],tipo:x.tipo,regiao:x.regiao,url:x.url,logo:x.logo});});},novos.length+' canais importados.'));}

  /* ---------- teste de sinal ---------- */
  const selo=c=>{const s=saude[c.id];return s?el('span',{className:'st '+(s.ok?'ok':'mal'),title:s.motivo||''},s.ok?'No ar'+(s.altura?' '+s.altura+'p':''):'Falhou: '+s.motivo):'—';};
  async function testar(c){try{if(online())return await api('POST','testar',{url:c.url});
      const r=await fetch(c.url,{signal:AbortSignal.timeout(12000)});if(r.body)r.body.cancel();return{ok:r.ok,motivo:'HTTP '+r.status};}catch(e){return{ok:false,motivo:online()?e.message:'o navegador não alcançou'};}}
  async function testarUm(c,b){b.disabled=true;b.textContent='Testando…';saude[c.id]=await testar(c);desenhar();}
  async function testarTodos(){const l=db.canais.filter(c=>['tv','radio','filme'].includes(c.tipo));let i=0,f=0;const b=()=>$('btTodos');b().disabled=true;
    await Promise.all(Array.from({length:8},async()=>{while(i<l.length&&!$('painel').hidden){const c=l[i++];saude[c.id]=await testar(c);f++;if(b()){b().disabled=true;b().textContent='Testando '+f+' de '+l.length;}}}));
    nota('Teste terminado: '+l.filter(c=>saude[c.id]&&saude[c.id].ok).length+' de '+l.length+' no ar.');if(pag==='geral'||pag==='canais')desenhar();}

  Nucleo.iniciar().then(async()=>{token=sessionStorage.getItem('envira.token')||'';if(token&&online())try{await abrir();return;}catch(e){}$('cod').focus();});
})();
