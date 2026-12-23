/* Motor de reprodução. Escolhe sozinho: AVPlay (Samsung), ExoPlayer (app Android) ou hls.js/<video> (web e LG).
   Avisa a tela por Motor.aviso(estado, info): carregando, tocando, pausado, erro, fim, bloqueado. */
var Motor=(function(){
  var M={aviso:function(){},estado:'parado',atual:null,pos:0,dur:0,altura:0},palco,video=null,hls=null,quadro=null,vigia=null,tentativas=0,vez=0;
  var ajuste='contain',filtro='none',qualidade='auto',caixa=null,ctx=null,analisador=null,gesto=false,espectro=null;
  var tizenAV=false,nativo=null;
  function dizer(e,i){M.estado=e;M.aviso(e,i||{});}
  M.iniciar=function(){
    palco=document.getElementById('palco');nativo=window.EnviraNativo||null;
    try{tizenAV=!!(window.webapis&&webapis.avplay);}catch(e){}
    M.tipoMotor=nativo?'android':tizenAV?'tizen':'web';
    if(tizenAV){var o=document.createElement('object');o.type='application/avplayer';o.style.cssText='width:100%;height:100%';palco.appendChild(o);}
    ['keydown','pointerdown','mousedown','touchstart'].forEach(function(n){window.addEventListener(n,function(){gesto=true;if(ctx&&ctx.state==='suspended')ctx.resume();},true);});
  };
  function limparVigia(){clearTimeout(vigia);vigia=null;}
  function vigiar(ms){limparVigia();var v=vez;vigia=setTimeout(function(){if(v===vez)falhou('Sem resposta do sinal.');},ms);}
  function falhou(motivo){
    limparVigia();
    if(!M.atual)return;
    if(tentativas<1){tentativas++;var c=M.atual,v=vez;desmontar();dizer('carregando',{denovo:true});setTimeout(function(){if(v===vez)abrir(c);},1200);return;}
    desmontar();dizer('erro',{motivo:motivo});
  }
  function desmontar(){
    limparVigia();analisador=null;
    if(hls){hls.destroy();hls=null;}
    if(video){var v=video;video=null;v.pause();v.removeAttribute('src');try{v.load();}catch(e){}if(v.parentNode)v.parentNode.removeChild(v);}
    if(quadro){palco.removeChild(quadro);quadro=null;}
    if(nativo)nativo.parar();
    if(tizenAV){try{webapis.avplay.stop();}catch(e){}try{webapis.avplay.close();}catch(e){}}
  }
  M.parar=function(){vez++;M.atual=null;desmontar();dizer('parado');};
  M.tocar=function(c,desde){vez++;desmontar();M.atual=c;M.desde=desde||0;M.pos=0;M.dur=0;M.altura=0;tentativas=0;dizer('carregando');abrir(c);};
  function abrir(c){
    if(c.tipo==='youtube')return abrirYoutube(c);
    vigiar(25000);
    if(nativo)return nativo.tocar(c.url,c.tipo,Math.round(M.desde*1000));
    if(tizenAV)return abrirTizen(c);
    if(location.protocol==='https:'&&/^http:/.test(c.url)){limparVigia();return dizer('erro',{motivo:'Este sinal usa http e o navegador não abre dentro de uma página segura. No aplicativo da TV ele funciona.'});}
    abrirWeb(c,true);
  }
  /* ---------- Web ---------- */
  function abrirWeb(c,comCors){
    var meu=vez,v=video=document.createElement('video'),ehHls=/m3u8?(\?|$|;)|\/hls\/|manifest/i.test(c.url)&&!/\.(mp4|mp3|aac)(\?|$)/i.test(c.url);
    v.setAttribute('playsinline','');v.autoplay=true;v.style.objectFit=ajuste;v.style.filter=filtro;
    function vale(){return meu===vez&&video===v;}
    v.addEventListener('playing',function(){if(!vale())return;limparVigia();tentativas=0;ligarAnalisador(v);dizer('tocando');});
    v.addEventListener('pause',function(){if(vale()&&!v.ended)dizer('pausado');});
    v.addEventListener('waiting',function(){if(vale()&&M.estado==='tocando'){dizer('carregando');vigiar(20000);}});
    v.addEventListener('ended',function(){if(vale())dizer('fim');});
    v.addEventListener('resize',function(){if(vale()){M.altura=v.videoHeight;M.aviso(M.estado,{});}});
    v.addEventListener('timeupdate',function(){if(vale()){M.pos=v.currentTime;M.dur=isFinite(v.duration)?v.duration:0;}});
    v.addEventListener('loadedmetadata',function(){if(vale()&&M.desde>5)v.currentTime=M.desde;});
    v.addEventListener('error',function(){if(!vale()||hls)return;
      if(comCors&&!ehHls){v.parentNode.removeChild(v);video=null;return abrirWeb(c,false);}
      falhou('O sinal não abriu.');});
    palco.appendChild(v);
    if(ehHls&&window.Hls&&Hls.isSupported()){
      hls=new Hls({maxBufferLength:30,backBufferLength:30,manifestLoadingTimeOut:15000,capLevelToPlayerSize:false});
      var h=hls;
      h.on(Hls.Events.MANIFEST_PARSED,function(){aplicarQualidade();partir(v,vale);});
      h.on(Hls.Events.ERROR,function(_,d){if(!vale()||!d.fatal)return;
        if(d.type===Hls.ErrorTypes.MEDIA_ERROR&&!h.recuperou){h.recuperou=true;h.recoverMediaError();}
        else falhou(d.response&&d.response.code?'A emissora respondeu com erro '+d.response.code+'.':'O sinal não respondeu.');});
      h.loadSource(c.url);h.attachMedia(v);
    }else{if(!ehHls&&comCors&&c.tipo==='radio')v.crossOrigin='anonymous';v.src=c.url;partir(v,vale);}
  }
  function partir(v,vale){var p=v.play();if(p&&p.catch)p.catch(function(e){if(vale()&&e&&e.name==='NotAllowedError'){limparVigia();dizer('bloqueado');}});}
  function ligarAnalisador(v){
    if(!gesto||analisador||!M.atual||M.atual.tipo!=='radio'||!(hls||v.crossOrigin))return;
    try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
      var liga=function(){if(video!==v||analisador||ctx.state!=='running')return;var f=ctx.createMediaElementSource(v),a=ctx.createAnalyser();a.fftSize=256;a.smoothingTimeConstant=.8;f.connect(a);a.connect(ctx.destination);analisador=a;espectro=new Uint8Array(a.frequencyBinCount);};
      if(ctx.state==='running')liga();else ctx.resume().then(liga);
    }catch(e){analisador=null;}
  }
  /* Espectro real do áudio quando o navegador deixa; senão null e a animação usa um ritmo próprio. */
  M.espectro=function(){if(!analisador||M.estado!=='tocando')return null;analisador.getByteFrequencyData(espectro);return espectro;};
  /* ---------- YouTube oficial ---------- */
  M.podeYoutube=function(){return nativo||/^http/.test(location.protocol)||!!Nucleo.base;};
  function abrirYoutube(c){
    var u=c.url.indexOf('/embed/')<0?null:c.url;
    if(!u){var m=/(?:v=|youtu\.be\/|live\/)([\w-]{11})/.exec(c.url);u=m?'https://www.youtube.com/embed/'+m[1]:null;}
    if(!u||!M.podeYoutube())return dizer('externo',{url:c.url});
    u+=(u.indexOf('?')<0?'?':'&')+'autoplay=1&rel=0&enablejsapi=1&hl=pt-BR';
    if(!nativo&&location.protocol==='file:')u=Nucleo.base+'/yt.html?u='+encodeURIComponent(u);
    quadro=document.createElement('iframe');quadro.allow='autoplay; encrypted-media; fullscreen';quadro.setAttribute('allowfullscreen','');quadro.tabIndex=-1;
    quadro.referrerPolicy='strict-origin-when-cross-origin';quadro.src=u;
    var meu=vez;quadro.onload=function(){if(meu===vez)dizer('tocando');};palco.appendChild(quadro);
  }
  function comandoYt(f){if(quadro&&quadro.contentWindow)quadro.contentWindow.postMessage(JSON.stringify({event:'command',func:f,args:[]}),'*');}
  /* ---------- Samsung Tizen ---------- */
  function abrirTizen(c){
    var a=webapis.avplay,meu=vez;function vale(){return meu===vez;}
    try{a.open(c.url);
      a.setListener({
        onbufferingstart:function(){if(vale()){dizer('carregando');vigiar(20000);}},
        onbufferingcomplete:function(){if(vale()){limparVigia();dizer('tocando');}},
        oncurrentplaytime:function(t){if(vale()){M.pos=t/1000;if(M.estado==='carregando'){limparVigia();dizer('tocando');}}},
        onstreamcompleted:function(){if(vale())dizer('fim');},
        onerror:function(){if(vale())falhou('O sinal não abriu.');}});
      retanguloTizen();
      a.prepareAsync(function(){if(!vale())return;
        try{var d=a.getDuration();M.dur=d>0&&c.tipo==='filme'?d/1000:0;}catch(e){}
        try{a.getCurrentStreamInfo().forEach(function(s){if(s.type==='VIDEO')M.altura=+JSON.parse(s.extra_info).Height||0;});}catch(e){}
        function toca(){a.play();limparVigia();dizer('tocando');}
        if(M.desde>5)a.seekTo(M.desde*1000,toca,toca);else toca();
      },function(){if(vale())falhou('O sinal não abriu.');});
    }catch(e){falhou('O sinal não abriu.');}
  }
  function retanguloTizen(){
    try{var k=1920/window.innerWidth,r=caixa||{x:0,y:0,w:window.innerWidth,h:window.innerHeight};
      webapis.avplay.setDisplayRect(Math.round(r.x*k),Math.round(r.y*k),Math.round(r.w*k),Math.round(r.h*k));
      webapis.avplay.setDisplayMethod(ajuste==='fill'?'PLAYER_DISPLAY_MODE_FULL_SCREEN':ajuste==='cover'?'PLAYER_DISPLAY_MODE_ZOOM_THREE_QUARTERS':'PLAYER_DISPLAY_MODE_LETTER_BOX');}catch(e){}
  }
  /* ---------- Comandos ---------- */
  M.alternar=function(){
    if(!M.atual)return;
    var toca=M.estado==='tocando'||M.estado==='carregando';
    if(quadro){comandoYt(toca?'pauseVideo':'playVideo');return dizer(toca?'pausado':'tocando');}
    if(nativo){if(toca)nativo.pausar();else nativo.continuar();return;}
    if(tizenAV){try{if(toca)webapis.avplay.pause();else webapis.avplay.play();dizer(toca?'pausado':'tocando');}catch(e){}return;}
    if(video){if(video.paused)partir(video,function(){return true;});else video.pause();}
  };
  M.buscar=function(delta){
    if(!M.dur)return;var alvo=Math.max(0,Math.min(M.dur-1,M.pos+delta));M.pos=alvo;
    if(nativo)nativo.buscar(Math.round(alvo*1000));
    else if(tizenAV){try{webapis.avplay.seekTo(alvo*1000);}catch(e){}}
    else if(video)video.currentTime=alvo;
  };
  /* r = null ocupa a tela toda */
  M.area=function(r){
    caixa=r;var s=palco.style;
    if(r){s.left=r.x+'px';s.top=r.y+'px';s.width=r.w+'px';s.height=r.h+'px';}else{s.left=s.top='0';s.width=s.height='100%';}
    if(nativo){var W=window.innerWidth,H=window.innerHeight;nativo.area(r?r.x/W:0,r?r.y/H:0,r?r.w/W:1,r?r.h/H:1);}
    if(tizenAV)retanguloTizen();
  };
  M.ajuste=function(a){ajuste=a;if(video)video.style.objectFit=a;if(nativo)nativo.ajuste(a);if(tizenAV)retanguloTizen();};
  M.filtro=function(f){filtro=f;if(video)video.style.filter=f;};
  function aplicarQualidade(){
    if(!hls)return;var l=hls.levels||[],k=-1;
    if(qualidade==='economia'&&l.length)k=l.reduce(function(b,x,i){var h=x.height||0;return h<=480&&h>=(l[b].height||0)||(l[b].height||0)>480?i:b;},0);
    if(qualidade==='maxima')k=l.length-1;
    hls.currentLevel=k;
  }
  M.qualidade=function(q){qualidade=q;aplicarQualidade();if(nativo)nativo.qualidade(q);
    if(tizenAV)try{webapis.avplay.setStreamingProperty('ADAPTIVE_INFO',q==='economia'?'STARTBITRATE=LOWEST|SKIPBITRATE=LOWEST':q==='maxima'?'STARTBITRATE=HIGHEST':'STARTBITRATE=AVERAGE');}catch(e){}};
  /* chamado pelo app Android */
  M.evento=function(e,i){if(!M.atual||quadro)return;i=i||{};
    if(e==='tempo'){M.pos=i.pos;M.dur=M.atual.tipo==='filme'?i.dur:0;if(i.altura)M.altura=i.altura;return;}
    if(e==='erro')return falhou(i.motivo||'O sinal não abriu.');
    if(e==='tocando'){limparVigia();tentativas=0;}if(e==='carregando')vigiar(25000);
    dizer(e,i);};
  M.suspender=function(){if(tizenAV)try{webapis.avplay.suspend();}catch(e){}};
  M.restaurar=function(){if(tizenAV&&M.atual&&!quadro)try{webapis.avplay.restore();}catch(e){}};
  return M;
})();
