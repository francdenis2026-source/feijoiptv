/* Tela do player: abertura, ativação, guia, skins, controle remoto e tela cheia. */
(function(){
  'use strict';
  var $=function(i){return document.getElementById(i);},app=$('app'),osd=$('osd'),palco=$('palco');
  var SKINS=[
    ['envira','Via Láctea','Céu estrelado e dourado','fileiras','rio'],
    ['acai','Açaí','Roxo de açaí e verde de palmeira','grade','acai'],
    ['seringal','Seringal','Claro, cor de látex e barro','guia','seringueira'],
    ['acre','Estrela do Acre','As cores da bandeira','fileiras','estrela'],
    ['pilha','Rádio de Pilha','O aparelho antigo da varanda','televisor','espectro']];
  var FORMATOS=[['fileiras','Fileiras','Destaque em cima, categorias em linha'],['grade','Grade','Categorias ao lado, cartões grandes'],['guia','Guia','Lista numerada e vídeo ao lado'],['televisor','Televisor','Um aparelho de TV com seletor']];
  var ANIMA=[['rio','Banzeiro','Ondas do rio'],['acai','Cacho de açaí','Frutos que balançam'],['seringueira','Seringueira','Anéis da árvore'],['estrela','Estrela solitária','A estrela da bandeira'],['espectro','Espectro','Barras de som']];
  var ABAS=[['tv','TV'],['radio','Rádio'],['filmes','Filmes'],['favoritos','Favoritos'],['buscar','Buscar'],['aparencia','Aparência'],['sobre','Sobre']];
  /* Marca: um F em que o braço do meio é o play. ferramentas/icones.js lê esta linha. */
  var SIMBOLO='<path class="p1" d="M17 12h5a3 3 0 0 1 3 3v34a3 3 0 0 1-3 3h-5a3 3 0 0 1-3-3V15a3 3 0 0 1 3-3z" fill="#f6b94a"/><path class="p2" d="M17 12h31a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H17z" fill="#f6b94a"/><path class="p3" d="M30 31.4c0-2.6 2.7-4.2 5-2.9l14.4 8.3c2.300 1.300 2.300 4.600 0 5.900L35 51c-2.300 1.300-5-.3-5-2.900z" fill="#ff4f3a"/>';
  var LOGO='<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15" fill="#14161f"/>'+SIMBOLO+'</svg>';
  /* "IPTVFeijó" vira IPTV + Feijó, em duas cores; nomes com espaço separam a última palavra. */
  function partes(n){var m=/^(.*[A-Z])([A-Z][^A-Z ]+)$/.exec(n)||/^(.+ )(\S+)$/.exec(n);return m?[m[1],m[2]]:[n,''];}
  var ONDA='<svg viewBox="0 0 220 40"><path d="M5 20C25 0 40 40 60 20s35-20 55 0 35 20 55 0 30-20 45 0"/></svg>';
  var pref=Nucleo.ler('pref',{}),fav=Nucleo.ler('favoritos',[]),pontos=Nucleo.ler('pontos',{});
  var aba='tv',cat={},naTela=false,focoGuia=null,osdTempo,pilhaDlg=null,digitos='',digTempo,atual=null,foco1=null;

  function el(t,a,f){var e=document.createElement(t);a=a||{};Object.keys(a).forEach(function(k){
    if(k==='on')e.addEventListener('click',a.on);else if(k==='html')e.innerHTML=a.html;else if(k in e&&k!=='style'&&k!=='type')e[k]=a[k];else e.setAttribute(k,a[k]);});
    (f||[]).forEach(function(x){if(x!==null&&x!==undefined)e.appendChild(typeof x==='object'?x:document.createTextNode(x));});return e;}
  function salvar(){Nucleo.gravar('pref',pref);}
  function aviso(t){var a=$('aviso');a.textContent=t;a.className='on';clearTimeout(aviso.t);aviso.t=setTimeout(function(){a.className='';},3200);}
  function cfg(){return Nucleo.db.config;}
  function nomeCat(id){var c=Nucleo.db.categorias.filter(function(x){return x.id===id;})[0];return c?c.nome:'';}
  function marca(){var p=partes(cfg().nome);return el('div',{className:'marca'},[el('span',{html:LOGO,style:'display:flex'}),p[0],p[1]?el('b',{},[p[1]]):null]);}
  function hora(){var d=new Date();return('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);}

  /* ---------- aparência ---------- */
  function foto(){return'img/fotos/'+(aba==='radio'?'radio':aba==='filmes'?'filmes':document.body.getAttribute('data-skin'))+'.jpg';}
  function skinDe(id){return SKINS.filter(function(s){return s[0]===id;})[0]||SKINS[0];}
  function vestir(){
    var s=skinDe(pref.skin||cfg().skin);document.body.setAttribute('data-skin',s[0]);
    document.body.setAttribute('data-formato',pref.formato||s[3]);
    Visual.estilo(pref.anima||s[4]);var c=getComputedStyle(document.body);
    Visual.cores(['--v0','--v1','--v2','--v3'].map(function(k){return c.getPropertyValue(k).trim();}));
    Motor.ajuste(pref.ajuste||'contain');Motor.filtro(pref.filtro||'none');Motor.qualidade(pref.qualidade||'auto');
  }
  function formato(){return document.body.getAttribute('data-formato');}

  /* ---------- guia ---------- */
  function daAba(a){return Nucleo.visiveis().filter(function(c){return a==='radio'?c.tipo==='radio':a==='filmes'?c.tipo==='filme':a==='favoritos'?fav.indexOf(c.id)>=0:c.tipo==='tv'||c.tipo==='youtube'||c.tipo==='site';});}
  function grupos(a){var l=daAba(a);if(a==='favoritos')return l.length?[{id:'fav',nome:'Seus favoritos',itens:l}]:[];
    return Nucleo.db.categorias.map(function(c){return{id:c.id,nome:c.nome,itens:l.filter(function(x){return x.cat===c.id;})};}).filter(function(g){return g.itens.length;});}
  function sub(c){return c.tipo==='site'?'Site oficial':c.tipo==='youtube'?'YouTube oficial':c.regiao+(c.altura>=720?' · HD':'');}
  function classe(c,b){return b+' f'+(c.tipo==='filme'?' filme':'')+(fav.indexOf(c.id)>=0?' fav':'')+(atual&&atual.id===c.id?' tocando':'');}
  function cartao(c){
    var img=null;if(c.logo){img=el('img',{className:c.tipo==='filme'?'poster':'logo',alt:'',loading:'lazy'});img.onerror=function(){var p=img.parentNode;if(p){p.removeChild(img);p.className='capa';}};img.src=c.logo;}
    var b=el('button',{className:classe(c,'cartao'),on:function(){abrirCanal(c);}},[el('span',{className:'capa'+(img?' com':'')},[el('span',{className:'num'},[c.numero||'']),img]),el('span',{className:'nome'},[c.nome]),el('span',{className:'sub'},[c.tipo==='filme'?c.regiao:sub(c)])]);
    b.canal=c;return b;}
  function linha(c){var b=el('button',{className:classe(c,'linha'),on:function(){abrirCanal(c);}},[el('span',{className:'num'},[c.numero||'']),el('span',{className:'nome'},[c.nome]),el('span',{className:'sub'},[sub(c)])]);b.canal=c;return b;}
  function previa(){
    var p=el('div',{className:'previa',id:'previa'});
    if(!atual)p.appendChild(el('div',{className:'vazio',style:'background-image:url('+foto()+')'},[cfg().frase]));
    else{p.appendChild(el('span',{className:'legenda'},[atual.nome]));p.onclick=function(){if(atual)telaCheia(true);};}
    return p;}
  function ficha(){return el('div',{className:'ficha',id:'ficha'});}
  function mostrarFicha(c){
    var f=$('ficha');if(f){f.innerHTML='';f.appendChild(el('span',{className:'cat'},[nomeCat(c.cat)+' · '+sub(c)]));f.appendChild(el('h1',{},[c.nome]));
      f.appendChild(el('p',{},[c.desc||(c.tipo==='radio'?'Rádio ao vivo. Aperte OK para ouvir.':'Canal ao vivo. Aperte OK para assistir.')]));if(c.lic)f.appendChild(el('p',{},[c.lic]));if(c.geo)f.appendChild(el('p',{},['Este sinal só abre no Brasil.']));}
    var d=$('dial');if(d){d.style.transform='rotate('+((c.numero||0)*37%300-150)+'deg)';$('dialnum').textContent=c.numero||'–';}
  }
  function chips(gs,vert){
    return gs.map(function(g){var b=el('button',{className:'chip f'+(g.id===cat[aba]?' ativa':''),on:function(){cat[aba]=g.id;desenhar();var n=document.querySelector('[data-cat="'+g.id+'"]');if(n)focar(n);}},[g.nome]);b.setAttribute('data-cat',g.id);return b;});}
  function desenharLista(m){
    var gs=grupos(aba),f=formato();
    if(!gs.length){m.appendChild(el('p',{className:'vazia'},[aba==='favoritos'?'Você ainda não tem favoritos. Durante um canal, aperte OK e escolha “Favoritar”.':'Nada aqui ainda. O dono da plataforma pode adicionar pelo painel.']));return;}
    if(f==='fileiras'){
      m.appendChild(el('div',{className:'v-fileiras'},[el('div',{className:'destaque'},[ficha(),atual?previa():null]),el('div',{className:'pilha-filas'},gs.map(function(g){return el('section',{},[el('h2',{},[g.nome]),el('div',{className:'fila','data-trava':'1'},g.itens.map(cartao))]);}))]));
      return;}
    var g=gs.filter(function(x){return x.id===cat[aba];})[0]||gs[0];cat[aba]=g.id;
    if(f==='grade')m.appendChild(el('div',{className:'v-grade'},[el('div',{className:'lateral'},[el('div',{className:'cats'},chips(gs)),previa()]),el('div',{className:'grade'},[el('h2',{},[g.nome])].concat(g.itens.map(cartao)))]));
    else if(f==='guia')m.appendChild(el('div',{className:'v-guia'},[el('div',{className:'esq'},[el('div',{className:'chips','data-trava':'1'},chips(gs)),el('div',{className:'linhas','data-trava':'1'},g.itens.map(linha))]),el('div',{className:'dir'},[previa(),ficha()])]));
    else m.appendChild(el('div',{className:'v-televisor'},[el('div',{className:'movel vazado',style:'margin-top:1.6rem'},[el('div',{style:'position:relative'},[previa(),el('div',{className:'moldura'})]),el('div',{className:'controles'},[el('span',{className:'num',id:'dialnum'},['–']),el('div',{className:'botao-dial',id:'dial'}),el('div',{className:'grelha'})])]),el('div',{className:'baixo'},[el('div',{className:'chips','data-trava':'1'},chips(gs)),el('div',{className:'fila','data-trava':'1'},g.itens.map(cartao))])]));
  }
  function desenharBusca(m){
    var r=el('div',{className:'grade v-grade',style:'height:auto'}),inp=el('input',{className:'campo f',placeholder:'Nome do canal, rádio ou filme',value:desenharBusca.q||''});
    inp.setAttribute('aria-label','Buscar');
    function limpa(s){return s.normalize?s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase():s.toLowerCase();}
    function vai(){var q=limpa(desenharBusca.q=inp.value.trim());r.innerHTML='';if(!q)return;
      var l=Nucleo.visiveis().filter(function(c){return limpa(c.nome+' '+nomeCat(c.cat)+' '+c.regiao+' '+(c.desc||'')).indexOf(q)>=0;}).slice(0,40);
      if(!l.length)r.appendChild(el('p',{className:'vazia'},['Nenhum resultado para “'+inp.value+'”.']));l.forEach(function(c){r.appendChild(cartao(c));});}
    inp.oninput=vai;m.appendChild(el('div',{className:'rolagem'},[inp,r]));vai();
  }
  function opcoes(lista,sel,ao,amostra){return el('div',{className:'opcoes'},lista.map(function(o){return el('button',{className:'opcao f'+(o[0]===sel?' ativa':''),'data-op':o[0],on:function(){ao(o);}},[amostra?amostra(o):null,el('b',{},[o[1]]),el('small',{},[o[2]])]);}));}
  function esquema(o){
    var h={fileiras:'<i style="position:absolute;left:4%;top:8%;width:44%;height:30%"></i><i class="d" style="position:absolute;right:4%;top:8%;width:42%;height:44%"></i><i style="position:absolute;left:4%;bottom:8%;width:27%;height:28%"></i><i style="position:absolute;left:35%;bottom:8%;width:27%;height:28%"></i><i style="position:absolute;right:4%;bottom:8%;width:27%;height:28%"></i>',
      grade:'<i style="position:absolute;left:4%;top:8%;width:20%;height:80%"></i><i class="d" style="position:absolute;left:28%;top:8%;width:20%;height:36%"></i><i style="position:absolute;left:51%;top:8%;width:20%;height:36%"></i><i style="position:absolute;left:74%;top:8%;width:20%;height:36%"></i><i style="position:absolute;left:28%;top:52%;width:20%;height:36%"></i><i style="position:absolute;left:51%;top:52%;width:20%;height:36%"></i>',
      guia:'<i style="position:absolute;left:4%;top:8%;width:42%;height:14%"></i><i style="position:absolute;left:4%;top:30%;width:42%;height:14%"></i><i style="position:absolute;left:4%;top:52%;width:42%;height:14%"></i><i style="position:absolute;left:4%;top:74%;width:42%;height:14%"></i><i class="d" style="position:absolute;right:4%;top:8%;width:44%;height:58%"></i>',
      televisor:'<i style="position:absolute;left:20%;top:4%;width:60%;height:62%;border-radius:8%"></i><i class="d" style="position:absolute;left:24%;top:10%;width:40%;height:48%"></i><i style="position:absolute;left:4%;bottom:6%;width:90%;height:16%"></i>'};
    return el('div',{className:'amostra',style:'position:relative',html:h[o[0]]});}
  function desenharAparencia(m){
    var s=document.body.getAttribute('data-skin');
    function troca(k,v,extra){return function(o){var r=k==='skin'?null:0;pref[k]=o[0];if(r===null){delete pref.formato;delete pref.anima;}salvar();vestir();desenhar();var b=document.querySelector('[data-g="'+k+'"] [data-op="'+o[0]+'"]');if(b)focar(b);};}
    function bloco(t,k,lista,sel,am){return el('div',{'data-g':k},[el('h2',{},[t]),opcoes(lista,sel,troca(k),am)]);}
    m.appendChild(el('div',{className:'rolagem'},[
      bloco('Skin','skin',SKINS,s,function(o){var d=el('div',{className:'amostra cor'});d.style.background='url(img/fotos/'+o[0]+'.jpg) center/cover';
        ({envira:['#f6b94a','#e07fb4','#08090e'],acai:['#4b2259','#e58bd0','#b9e34a'],seringal:['#d1c19f','#2f6b43','#a03f1a'],acre:['#11643b','#e4322b','#ffd21f'],pilha:['#403122','#c7421a','#ff8a1e']})[o[0]].forEach(function(x,i){d.appendChild(el('i',{style:'flex:'+(3-i)+';background:'+x+';border-radius:'+(o[0]==='acai'?'1.4rem':o[0]==='pilha'?'.6rem':'0')}));});return d;}),
      bloco('Formato da tela','formato',FORMATOS,formato(),esquema),
      bloco('Animação das rádios','anima',ANIMA,pref.anima||skinDe(s)[4]),
      bloco('Encaixe da imagem','ajuste',[['contain','Original','Mostra a imagem inteira'],['cover','Preencher','Corta as bordas'],['fill','Esticar','Ocupa a tela toda']],pref.ajuste||'contain'),
      Motor.tipoMotor==='web'?bloco('Cor da imagem','filtro',[['none','Natural','Como a emissora envia'],['saturate(1.3) contrast(1.06)','Vívida','Cores mais fortes'],['contrast(1.1) saturate(.88) sepia(.08)','Cinema','Tom mais quente e sóbrio']],pref.filtro||'none'):null,
      bloco('Qualidade','qualidade',[['auto','Automática','Acompanha a sua internet'],['maxima','Máxima','Para internet boa'],['economia','Economia','Gasta menos dados']],pref.qualidade||'auto'),
      bloco('Ao abrir','inicio',[['guia','Mostrar o guia','Começa na lista de canais'],['ultimo','Último canal','Volta para onde você parou']],pref.inicio||'guia'),
      el('h2',{},['Conexão']),el('p',{},[Nucleo.online?'Conectado ao servidor '+Nucleo.base:'Usando o catálogo que veio no aplicativo.']),
      el('div',{className:'acoes'},[el('button',{className:'bt f',on:pedirServidor},['Endereço do servidor']),el('button',{className:'bt f',on:function(){location.href='painel.html';}},['Painel do dono'])])
    ]));
  }
  function pedirServidor(){
    var i=el('input',{className:'campo f',value:Nucleo.ler('servidor',''),placeholder:'https://tv.seudominio.com.br'});i.setAttribute('aria-label','Endereço do servidor');
    dialogo('Endereço do servidor','Informe o endereço onde o IPTVFeijó está hospedado. Deixe vazio para usar o catálogo do aplicativo.',[['Salvar',function(){var v=i.value.trim();if(v&&!/^https?:\/\//i.test(v))v='http://'+v;Nucleo.gravar('servidor',v||null);location.reload();}],['Cancelar']],i);
  }
  function desenharSobre(m){
    var c=cfg();function sec(t,ps){return el('section',{className:'f',tabIndex:0},[el('h2',{},[t])].concat(ps.map(function(p){return el('p',{},[p]);})));}
    m.appendChild(el('div',{className:'rolagem'},[el('div',{className:'sobre'},[
      el('div',{className:'txt'},[el('h1',{},['Canais abertos, reunidos em Feijó']),
        sec('O que é este projeto',[c.nome+' é um player local, feito no Acre, para assistir às TVs e ouvir as rádios da região e do Brasil. Ele organiza em um só lugar sinais que já estão abertos na internet.']),
        sec('Sem pirataria',['Reunimos apenas canais abertos e links públicos: transmissões que as próprias emissoras ou seus distribuidores oferecem de graça, canais oficiais no YouTube e atalhos para sites oficiais.','Não hospedamos, gravamos nem retransmitimos vídeo. Não quebramos proteção e não incluímos canais pagos.']),
        sec('Por que alguns canais abrem outro site',['Globo, Band e outras redes só liberam o sinal nas próprias plataformas. Nesses casos, o player leva você ao endereço oficial.']),
        sec('Filmes e desenhos',['São obras em domínio público ou com licença Creative Commons, servidas pelo Internet Archive. A licença aparece na ficha de cada título.']),
        sec('Direitos e retirada',['As marcas e os conteúdos pertencem às suas emissoras. Se você representa uma delas e quer corrigir ou retirar um link, '+(c.contato?'escreva para '+c.contato+'.':'fale com o desenvolvedor.')]),
        sec('Quem fez',['Criado e desenvolvido por '+c.dev+', em '+c.cidade+'. Dono da plataforma: '+c.dono+'.','Usa hls.js (licença Apache 2.0) e as fontes Bricolage Grotesque e Figtree (licença OFL).'])]),
      el('div',{className:'placa'},[el('div',{className:'foto',style:'background-image:url(img/fotos/envira.jpg)'}),el('div',{},[el('p',{className:'frase'},[c.frase]),el('p',{},['Desenvolvedor: '+c.dev]),el('p',{},[c.cidade])])])])]));
  }
  function desenhar(){
    app.innerHTML='';
    app.appendChild(el('header',{className:'topo'},[marca(),el('nav',{className:'abas','data-trava':'1'},ABAS.map(function(a){var b=el('button',{className:'aba f'+(a[0]===aba?' ativa':''),on:function(){if(aba!==a[0]){aba=a[0];desenhar();}focar(document.querySelector('.aba.ativa'));}},[a[1]]);return b;})),el('span',{className:'relogio',id:'relogio'},[hora()])]));
    var m=el('main');app.appendChild(m);
    if(aba==='buscar')desenharBusca(m);else if(aba==='aparencia')desenharAparencia(m);else if(aba==='sobre')desenharSobre(m);else desenharLista(m);
    app.appendChild(el('footer',{className:'rodape'},[el('span',{},[cfg().nome+', desenvolvido por ',el('b',{},[cfg().dev]),' em ',el('b',{},[cfg().cidade])]),el('span',{},['OK abre · Voltar sai · Números trocam de canal'])]));
    var p=m.querySelector('.cartao,.linha'),ft=$('foto');if(p)mostrarFicha(p.canal);
    if(!atual&&m.querySelector('.destaque')){ft.style.backgroundImage='linear-gradient(90deg,var(--bg),transparent 50%),linear-gradient(0deg,var(--bg) 3%,transparent 45%),url('+foto()+')';ft.hidden=false;}else ft.hidden=true;
    encaixar();
  }
  /* põe o vídeo na janela de prévia; #fundo é a "parede" com um buraco nesse lugar */
  function encaixar(){
    var f=$('fundo'),p=$('previa');document.body.classList.toggle('guia-aberto',!naTela);
    if(naTela){$('foto').hidden=true;f.style.display='none';palco.style.visibility='visible';Motor.area(null);return;}
    f.style.display='block';
    if(p&&atual){var r=p.getBoundingClientRect();f.style.left=r.left+'px';f.style.top=r.top+'px';f.style.width=r.width+'px';f.style.height=r.height+'px';palco.style.visibility='visible';Motor.area({x:r.left,y:r.top,w:r.width,h:r.height});}
    else{f.style.left=f.style.top='-10px';f.style.width=f.style.height='0';palco.style.visibility='hidden';Motor.area({x:-4,y:-4,w:2,h:2});}
  }

  /* ---------- reprodução ---------- */
  function abrirCanal(c){
    if(c.tipo==='site')return dialogo(c.nome,(c.desc||'Abre no site oficial.')+' '+c.url,[['Abrir site oficial',function(){abrirFora(c.url);}],['Voltar']]);
    if(!atual||atual.id!==c.id||Motor.estado==='erro'||Motor.estado==='parado')tocar(c);
    telaCheia(true);
  }
  function abrirFora(u){
    if(!/^https?:\/\//i.test(u))return;
    if(window.EnviraNativo)return EnviraNativo.abrirSite(u);
    try{if(window.tizen&&tizen.ApplicationControl){tizen.application.launchAppControl(new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/view',u),null,null,function(){aviso('Abra no navegador da TV: '+u);});return;}}catch(e){}
    var j=window.open(u,'_blank');if(j)j.opener=null;else aviso('Abra no navegador: '+u);
  }
  function tocar(c){
    guardarPonto();atual=c;Nucleo.gravar('ultimo',c.id);
    var rn=$('radio');rn.hidden=c.tipo!=='radio';
    if(c.tipo==='radio'){Visual.ligar();rn.innerHTML='';rn.appendChild(el('b',{},[c.nome]));rn.appendChild(el('span',{},[nomeCat(c.cat)+' · '+c.regiao]));rn.appendChild(el('span',{className:'ass'},['Por '+cfg().dev+', '+cfg().cidade]));}else Visual.desligar();
    Motor.tocar(c,c.tipo==='filme'?pontos[c.id]:0);montarOsd();
    [].forEach.call(document.querySelectorAll('.cartao,.linha'),function(b){b.classList.toggle('tocando',b.canal===c);});
  }
  function guardarPonto(){if(atual&&atual.tipo==='filme'&&Motor.dur){if(Motor.pos>30&&Motor.pos<Motor.dur-60)pontos[atual.id]=Math.floor(Motor.pos);else delete pontos[atual.id];Nucleo.gravar('pontos',pontos);}}
  function vizinho(d){
    var l=daAba(atual.tipo==='radio'?'radio':atual.tipo==='filme'?'filmes':'tv').filter(function(c){return c.tipo!=='site';});if(!l.length)return;
    var i=l.map(function(c){return c.id;}).indexOf(atual.id);tocar(l[(i+d+l.length)%l.length]);mostrarOsd();}
  function telaCheia(v){
    if(v){focoGuia=document.activeElement;naTela=true;app.hidden=true;osd.hidden=false;encaixar();mostrarOsd();}
    else{naTela=false;osd.hidden=true;osd.className='';document.body.classList.remove('sem-cursor');guardarPonto();app.hidden=false;
      var id=atual&&atual.id;
      if(atual&&aba!=='buscar'){if(!daAba(aba).some(function(x){return x.id===id;}))aba=atual.tipo==='radio'?'radio':atual.tipo==='filme'?'filmes':'tv';if(aba!=='favoritos')cat[aba]=atual.cat;}
      desenhar();var b=[].filter.call(document.querySelectorAll('.cartao,.linha'),function(x){return x.canal.id===id;})[0];focar(b||document.querySelector('.aba.ativa'));}
  }
  function montarOsd(){
    osd.innerHTML='';var c=atual,vivo=c.tipo==='tv'||c.tipo==='radio';
    osd.appendChild(el('div',{className:'alto'},[marca(),el('div',{className:'credito'},[el('b',{id:'hora2'},[hora()]),el('br'),'Por ',el('b',{},[cfg().dev]),', '+cfg().cidade])]));
    osd.appendChild(el('div',{className:'espera',id:'espera',html:ONDA+'<span id="msg">Sintonizando…</span>'}));
    var bs=[el('button',{className:'bt f',id:'btPlay',on:function(){Motor.alternar();}},['Pausar']),
      el('button',{className:'bt f',on:function(){vizinho(-1);}},['Anterior']),el('button',{className:'bt f',on:function(){vizinho(1);}},['Próximo']),
      el('button',{className:'bt f',id:'btFav',on:favoritar},[fav.indexOf(c.id)>=0?'Tirar dos favoritos':'Favoritar']),
      c.tipo==='radio'?el('button',{className:'bt f',on:function(){girar('anima',ANIMA,'Animação');}},['Trocar animação']):c.tipo==='youtube'?null:el('button',{className:'bt f',on:function(){girar('ajuste',[['contain','original'],['cover','preencher'],['fill','esticar']],'Imagem');}},['Encaixe da imagem']),
      el('button',{className:'bt f',on:function(){telaCheia(false);}},['Voltar ao guia'])];
    osd.appendChild(el('div',{className:'barra'},[el('div',{className:'linha1'},[el('span',{className:'num'},[c.numero||'']),el('div',{style:'min-width:0'},[el('h1',{},[c.nome]),el('p',{className:'info'},[nomeCat(c.cat)+' · '+sub(c)+(c.lic?' · '+c.lic:'')])]),el('div',{className:'selos'},[vivo?el('span',{className:'selo vivo'},['AO VIVO']):null,el('span',{className:'selo',id:'resol',style:'display:none'})])]),
      c.tipo==='filme'?el('button',{className:'progresso f',id:'prog','aria-label':'Avançar ou voltar com as setas'},[el('i')]):null,el('div',{className:'botoes','data-trava':'1'},bs)]));
  }
  function girar(k,l,t){var s=k==='anima'?pref.anima||skinDe(document.body.getAttribute('data-skin'))[4]:pref[k]||l[0][0],i=0;l.forEach(function(o,n){if(o[0]===s)i=n;});var o=l[(i+1)%l.length];pref[k]=o[0];salvar();vestir();aviso(t+': '+o[1]);mostrarOsd();}
  function favoritar(){var i=fav.indexOf(atual.id);if(i>=0)fav.splice(i,1);else fav.push(atual.id);Nucleo.gravar('favoritos',fav);$('btFav').textContent=i>=0?'Favoritar':'Tirar dos favoritos';aviso(i>=0?'Tirado dos favoritos':'Adicionado aos favoritos');mostrarOsd();}
  function mostrarOsd(){
    if(!naTela)return;var ja=osd.className==='on';osd.className='on';document.body.classList.add('osd-aberto');document.body.style.cursor='';clearTimeout(osdTempo);
    if(!ja||!osd.contains(document.activeElement))focar($('btPlay'));
    osdTempo=setTimeout(esconderOsd,5000);}
  function esconderOsd(){if(!naTela||Motor.estado==='pausado'||Motor.estado==='erro'||Motor.estado==='bloqueado')return;osd.className='';document.body.classList.remove('osd-aberto');document.body.style.cursor='none';if(document.activeElement)document.activeElement.blur();}
  Motor.aviso=function(e,i){
    document.body.classList.toggle('carregando',e==='carregando');
    var p=$('btPlay');if(p)p.textContent=e==='tocando'||e==='carregando'?'Pausar':'Continuar';
    var r=$('resol');if(r&&Motor.altura){r.textContent=Motor.altura+'p';r.style.display='';}
    if($('msg'))$('msg').textContent=i.denovo?'Tentando de novo…':'Sintonizando…';
    if(e==='pausado'&&naTela)mostrarOsd();
    if(e==='bloqueado'){if(naTela){mostrarOsd();aviso('Aperte OK para iniciar o som');}}
    if(e==='fim'){if(atual&&atual.tipo==='filme'){delete pontos[atual.id];Nucleo.gravar('pontos',pontos);}if(naTela)telaCheia(false);}
    if(e==='externo'){var c=atual;Motor.parar();if(naTela)telaCheia(false);dialogo(c.nome,'Este canal abre no YouTube.',[['Abrir no YouTube',function(){abrirFora(c.url.replace('/embed/videoseries','/playlist'));}],['Voltar']]);}
    if(e==='erro'){var a=atual;if(!naTela)return aviso(a.nome+' não respondeu.');
      dialogo(a.nome+' está fora do ar',i.motivo+(a.geo?' Este sinal só abre no Brasil.':' Pode ser uma pausa da emissora.'),[['Próximo canal',function(){vizinho(1);}],['Tentar de novo',function(){tocar(a);}],['Voltar ao guia',function(){telaCheia(false);}]]);}
  };

  /* ---------- diálogo ---------- */
  function dialogo(t,p,bs,extra){
    var d=$('dialogo'),volta=pilhaDlg?pilhaDlg.volta:document.activeElement;d.innerHTML='';d.hidden=false;pilhaDlg={volta:volta,fim:bs[bs.length-1][1]};
    d.appendChild(el('div',{className:'caixa',role:'dialog'},[el('h2',{},[t]),el('p',{},[p]),extra||null,el('div',{className:'acoes'},bs.map(function(b){return el('button',{className:'bt f',on:function(){fechar();if(b[1])b[1]();}},[b[0]]);}))]));
    focar(d.querySelector('.f'));}
  function fechar(){var p=pilhaDlg;pilhaDlg=null;$('dialogo').hidden=true;if(p&&p.volta&&document.contains(p.volta))focar(p.volta);return p;}

  /* ---------- foco e controle remoto ---------- */
  function rolar(e){
    var p=e.parentNode;while(p&&p!==document.body){
      var s=getComputedStyle(p),x=/hidden|auto|scroll/.test(s.overflowX);
      if(x&&(p.scrollWidth>p.clientWidth+2||p.scrollHeight>p.clientHeight+2)&&!/previa|cartao/.test(p.className)){
        var a=e.getBoundingClientRect(),b=p.getBoundingClientRect();
        if(p.scrollWidth>p.clientWidth+2)p.scrollLeft+=a.left-b.left-(b.width-a.width)/2;
        if(p.scrollHeight>p.clientHeight+2){var alvo=e;if(p.classList.contains('pilha-filas'))alvo=e.parentNode.parentNode;a=alvo.getBoundingClientRect();p.scrollTop+=p.classList.contains('pilha-filas')?a.top-b.top:a.top-b.top-(b.height-a.height)/2;}
      }p=p.parentNode;}}
  function focar(e){if(!e)return;try{e.focus({preventScroll:true});}catch(x){e.focus();}rolar(e);if(e.canal)mostrarFicha(e.canal);}
  function camada(){return !$('dialogo').hidden?$('dialogo'):!$('ativar').hidden?$('ativar'):naTela?osd:app;}
  function mover(d){
    var c=camada(),a=document.activeElement,h=d==='left'||d==='right';
    if(!a||!c.contains(a)||!a.classList.contains('f'))return focar(c.querySelector('.cartao,.linha')||c.querySelector('.f'));
    var A=a.getBoundingClientRect(),tr=a.parentNode;while(tr&&tr!==c&&!tr.getAttribute('data-trava'))tr=tr.parentNode;
    var travado=tr&&tr!==c&&(h||tr.classList.contains('linhas')),melhor=null,nota=1e9;
    function varre(raiz){[].forEach.call(raiz.querySelectorAll('.f'),function(e){
      if(e===a)return;var B=e.getBoundingClientRect();if(!B.width)return;
      var dist,desv;
      if(h){dist=d==='right'?B.left-A.left:A.left-B.left;desv=Math.max(0,B.top-A.bottom,A.top-B.bottom)*4+Math.abs((B.top+B.bottom)/2-(A.top+A.bottom)/2);if(d==='right'?B.left<A.right-4:B.right>A.left+4)return;}
      else{dist=d==='down'?B.top-A.top:A.top-B.top;desv=Math.max(0,B.left-A.right,A.left-B.right)*1.5+Math.abs((B.left+B.right)/2-(A.left+A.right)/2)*.3;if(d==='down'?B.top<A.bottom-4:B.bottom>A.top+4)return;}
      if(dist<=0)return;var n=dist*(h?1:3)+desv;if(n<nota){nota=n;melhor=e;}});}
    if(travado)varre(tr);
    if(!melhor&&(!travado||!h||(tr.classList.contains('linhas')&&d==='up')))varre(c);
    if(melhor){
      /* ao subir para as abas, cai na aba aberta */
      if(!h&&melhor.classList.contains('aba')&&!a.classList.contains('aba'))melhor=c.querySelector('.aba.ativa')||melhor;
      if(melhor.classList.contains('chip')&&!a.classList.contains('chip'))melhor=melhor.parentNode.querySelector('.ativa')||melhor;
      focar(melhor);}
  }
  function digitar(n){
    if(!$('ativar').hidden)return teclaCodigo(n);
    digitos=(digitos+n).slice(-3);var d=$('digito');d.hidden=false;d.textContent=digitos;clearTimeout(digTempo);
    digTempo=setTimeout(function(){var q=+digitos;digitos='';d.hidden=true;var c=Nucleo.visiveis().filter(function(x){return x.numero===q;})[0];if(!c)return aviso('Não existe canal '+q);if(!naTela)focoGuia=null;if(!$('dialogo').hidden)fechar();abrirCanal(c);},1500);}
  function voltar(){
    if(!$('intro').hidden){fimIntro();return true;}
    if(!$('dialogo').hidden){var p=fechar();if(p&&p.fim&&Motor.estado==='erro')p.fim();return true;}
    if(!$('ativar').hidden){if(codigo){codigo=codigo.slice(0,-1);casas();return true;}return sair();}
    if(naTela){if(osd.className==='on'&&Motor.estado==='tocando'){esconderOsd();return true;}telaCheia(false);return true;}
    if(aba!=='tv'){aba='tv';desenhar();focar(document.querySelector('.aba.ativa'));return true;}
    return sair();}
  function sair(){
    if(!window.EnviraNativo&&!window.tizen)return false;
    dialogo('Sair do '+cfg().nome+'?','Você pode voltar quando quiser. O aplicativo continua ativado.',[['Sair',function(){Motor.parar();if(window.EnviraNativo)EnviraNativo.sair();else tizen.application.getCurrentApplication().exit();}],['Ficar']]);return true;}
  window.voltar=voltar;
  document.addEventListener('keydown',function(e){
    var k=e.keyCode,inp=document.activeElement&&document.activeElement.tagName==='INPUT';
    if(!$('intro').hidden){e.preventDefault();fimIntro();return;}
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(k===10009||k===461||k===27||(k===8&&!inp)){if(voltar())e.preventDefault();return;}
    var dir={37:'left',38:'up',39:'right',40:'down'}[k];
    if(dir){
      if(inp&&(k===37||k===39))return;e.preventDefault();
      if(camada()===osd){
        if(osd.className!=='on'){if(k===38)vizinho(1);else if(k===40)vizinho(-1);else if(atual.tipo==='filme'){Motor.buscar(k===39?15:-15);mostrarOsd();focar($('prog'));}else mostrarOsd();return;}
        mostrarOsd();if(document.activeElement===$('prog')&&(k===37||k===39)){Motor.buscar(k===39?15:-15);return;}}
      return mover(dir);}
    if(k===13||(k===32&&!inp)){if(camada()===osd&&osd.className!=='on'){e.preventDefault();mostrarOsd();}else if(k===32&&naTela){e.preventDefault();Motor.alternar();}return;}
    if(!inp&&k>=48&&k<=57)return digitar(String(k-48));if(!inp&&k>=96&&k<=105)return digitar(String(k-96));
    if(!Nucleo.ativado())return;
    if(k===10252||k===179||k===415||k===19){if(atual){Motor.alternar();mostrarOsd();}}
    else if(k===413||k===178){if(naTela)telaCheia(false);atual=null;$('radio').hidden=true;Visual.desligar();Motor.parar();desenhar();}
    else if((k===427||k===33||k===10233)&&atual&&!inp){e.preventDefault();vizinho(1);}
    else if((k===428||k===34||k===10232)&&atual&&!inp){e.preventDefault();vizinho(-1);}
    else if((k===417||k===412)&&naTela){Motor.buscar(k===417?30:-30);mostrarOsd();}
    else if((k===405||(k===70&&!inp))&&naTela)favoritar();
  });
  document.addEventListener('focusin',function(e){if(e.target.canal)mostrarFicha(e.target.canal);});
  ['mousemove','touchstart'].forEach(function(n){osd.parentNode.addEventListener(n,function(){if(naTela&&$('dialogo').hidden&&osd.className!=='on')mostrarOsd();else if(naTela){clearTimeout(osdTempo);osdTempo=setTimeout(esconderOsd,5000);}});});
  document.addEventListener('visibilitychange',function(){if(document.hidden){guardarPonto();Motor.suspender();}else Motor.restaurar();});
  var rz;window.addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(function(){if(!app.hidden||naTela)encaixar();},150);});
  setInterval(function(){['relogio','hora2'].forEach(function(i){if($(i))$(i).textContent=hora();});
    var p=$('prog');if(p&&Motor.dur)p.firstChild.style.width=(Motor.pos/Motor.dur*100)+'%';},1000);

  /* ---------- ativação ---------- */
  var codigo='',enviando=false;
  function casas(erro){var cs=document.querySelectorAll('.casa');for(var i=0;i<6;i++){cs[i].textContent=codigo[i]||'';cs[i].className='casa'+(i===codigo.length?' vez':'');}if(erro!==undefined)$('erroCod').textContent=erro;}
  function teclaCodigo(n){if(enviando||codigo.length>=6)return;codigo+=n;casas('');if(codigo.length===6)enviar();}
  function enviar(){
    enviando=true;$('erroCod').textContent='Conferindo…';
    Nucleo.ativar(codigo).then(function(){$('ativar').hidden=true;entrar();aviso('Tudo certo. Bem-vindo ao '+cfg().nome+'!');},function(e){codigo='';casas(e.message);var t=document.querySelector('.casas');t.classList.remove('treme');void t.offsetWidth;t.classList.add('treme');}).then(function(){enviando=false;});}
  function pedirCodigo(){
    var a=$('ativar'),c=cfg();a.innerHTML='';a.hidden=false;a.style.backgroundImage='linear-gradient(90deg,rgba(3,3,5,.92),rgba(3,3,5,.6) 28%,rgba(3,3,5,0) 48%),url(img/fotos/ativar.jpg)';
    var ts='123456789'.split('').map(function(n){return el('button',{className:'tecla f',on:function(){teclaCodigo(n);}},[n]);});
    ts.push(el('button',{className:'tecla peq f',on:function(){codigo='';casas('');}},['Limpar']),el('button',{className:'tecla f',on:function(){teclaCodigo('0');}},['0']),el('button',{className:'tecla peq f',on:function(){codigo=codigo.slice(0,-1);casas('');}},['Apagar']));
    a.appendChild(el('div',{className:'texto'},[marca(),el('h1',{},['Digite seu código']),el('p',{},['Use o código de 6 dígitos que você recebeu. Você ativa este aparelho uma única vez.']),el('p',{className:'assina'},[c.frase,el('br'),'Desenvolvido por ',el('b',{},[c.dev]),', '+c.cidade])]));
    a.appendChild(el('div',{className:'teclado'},[el('div',{className:'casas'},[0,1,2,3,4,5].map(function(){return el('span',{className:'casa'});})),el('div',{className:'teclas'},ts),el('p',{className:'erro',id:'erroCod',role:'alert'})]));
    casas();focar(ts[4]);}

  /* ---------- abertura ---------- */
  var introFim=null,som=null;
  function tocarVinheta(){
    try{var X=window.AudioContext||window.webkitAudioContext,x=som=new X();if(x.state!=='running')return;
      [[196,0],[294,.35],[392,.7],[587,1.15],[784,1.7]].forEach(function(n){var o=x.createOscillator(),g=x.createGain(),t=x.currentTime+1.2+n[1];o.type='triangle';o.frequency.value=n[0];g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.05);g.gain.exponentialRampToValueAtTime(.0008,t+2.2);o.connect(g);g.connect(x.destination);o.start(t);o.stop(t+2.3);});}catch(e){}}
  function abertura(){
    var c=cfg();$('intro-marca').innerHTML='<i></i><i></i><i></i><svg viewBox="10 8 46 48" aria-hidden="true">'+SIMBOLO+'</svg>';
    var n=$('intro-nome'),nb=partes(c.nome)[0].length;c.nome.split('').forEach(function(l,i){n.appendChild(el('span',{className:l===' '?'esp':i>=nb?'ouro':'',style:'animation-delay:'+(1.9+i*.06)+'s'},[l]));});
    $('intro-frase').textContent=c.frase;$('intro-dev').textContent='Desenvolvido por '+c.dev+' em '+c.cidade;
    tocarVinheta();
    return new Promise(function(ok){introFim=ok;setTimeout(fimIntro,matchMedia('(prefers-reduced-motion:reduce)').matches?1800:6200);});}
  function fimIntro(){
    if(!introFim)return;var ok=introFim;introFim=null;if(som)try{som.close();}catch(e){}
    var i=$('intro');i.className='sai';ok();setTimeout(function(){i.hidden=true;i.innerHTML='';},600);i.hidden=false;}
  $('intro').addEventListener('click',fimIntro);
  function entrar(){
    app.hidden=false;desenhar();
    var u=Nucleo.visiveis().filter(function(c){return c.id===Nucleo.ler('ultimo','');})[0];
    if(pref.inicio==='ultimo'&&u&&u.tipo!=='site'){abrirCanal(u);return;}
    focar(app.querySelector('.cartao,.linha')||app.querySelector('.aba.ativa'));}

  /* ---------- partida ---------- */
  Motor.iniciar();Visual.iniciar($('visual'));
  try{if(window.tizen&&tizen.tvinputdevice)['0','1','2','3','4','5','6','7','8','9','ChannelUp','ChannelDown','MediaPlayPause','MediaPlay','MediaPause','MediaStop','MediaFastForward','MediaRewind','ColorF2Yellow'].forEach(function(k){try{tizen.tvinputdevice.registerKey(k);}catch(e){}});}catch(e){}
  Nucleo.db=Nucleo.ler('db',null)||Nucleo.ler('cache',null)||DADOS;
  document.title=cfg().nome;
  var pronto=Nucleo.iniciar();vestir();encaixar();
  Promise.all([abertura(),pronto]).then(function(){vestir();if(Nucleo.ativado())entrar();else pedirCodigo();});
  if('serviceWorker' in navigator&&location.protocol==='https:'&&!window.EnviraNativo&&!window.tizen)navigator.serviceWorker.register('sw.js').catch(function(){});
})();
