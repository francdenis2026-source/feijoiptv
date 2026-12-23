/* Núcleo: guarda preferências, fala com o servidor quando existe e cuida da ativação. */
var Nucleo=(function(){
  var P='envira.',mem={},N={online:false,db:null,base:''};
  N.ler=function(k,padrao){try{var v=localStorage.getItem(P+k);return v===null?(k in mem?mem[k]:padrao):JSON.parse(v);}catch(e){return k in mem?mem[k]:padrao;}};
  N.gravar=function(k,v){mem[k]=v;try{if(v===null)localStorage.removeItem(P+k);else localStorage.setItem(P+k,JSON.stringify(v));return true;}catch(e){return false;}};
  N.aparelho=N.ler('aparelho','');
  if(!N.aparelho){N.aparelho='ap-'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);N.gravar('aparelho',N.aparelho);}
  N.nomeAparelho=function(){var u=navigator.userAgent;return /Tizen/i.test(u)?'TV Samsung':/Web0S|webOS/i.test(u)?'TV LG':window.EnviraNativo?'Android TV / Android':/iPhone|iPad/i.test(u)?'iPhone ou iPad':/Android/i.test(u)?'Navegador Android':'Navegador';};
  N.pedir=function(caminho,o){
    o=o||{};
    var c={method:o.metodo||'GET',headers:{}};
    if(o.corpo!==undefined){c.body=JSON.stringify(o.corpo);c.headers['Content-Type']='application/json';}
    if(o.token)c.headers.Authorization='Bearer '+o.token;
    var espera=new Promise(function(_,no){setTimeout(function(){no(new Error('O servidor demorou demais para responder.'));},o.espera||10000);});
    return Promise.race([fetch(N.base+caminho,c),espera]).then(function(r){
      return r.text().then(function(t){var j=null;try{j=JSON.parse(t);}catch(e){}
        if(!r.ok||!j){var er=new Error(j&&j.erro||'O servidor respondeu com erro '+r.status+'.');er.status=r.status;throw er;}return j;});});
  };
  function acharBase(){
    var s=N.ler('servidor','')||(typeof IPTVFEIJO_SERVIDOR!=='undefined'?IPTVFEIJO_SERVIDOR:'');
    if(s)return s.replace(/\/+$/,'');
    if(/^https?:$/.test(location.protocol)&&!window.EnviraNativo)return location.origin;
    return'';
  }
  /* Sempre termina bem: sem servidor, usa a cópia local. */
  N.iniciar=function(){
    N.base=acharBase();N.db=N.ler('db',null)||N.ler('cache',null)||DADOS;
    /* um catálogo embutido mais novo substitui a cópia do servidor, nunca as edições locais */
    if(!N.base)return Promise.resolve(N);
    return N.pedir('/api/ping',{espera:3000}).then(function(r){
      if(!r.envira)throw new Error('não é um servidor IPTVFeijó');
      N.online=true;
      return N.pedir('/api/catalogo',{espera:8000}).then(function(db){N.db=db;N.gravar('cache',db);});
    }).then(function(){
      if(!N.ativado())return;
      return N.pedir('/api/estado?aparelho='+encodeURIComponent(N.aparelho)).then(function(e){if(e.bloqueado)N.gravar('ativacao',null);});
    }).catch(function(){}).then(function(){return N;});
  };
  N.ativado=function(){return !!N.ler('ativacao',null);};
  N.ativar=function(codigo){
    codigo=String(codigo).replace(/\D/g,'');
    if(N.online)return N.pedir('/api/ativar',{metodo:'POST',corpo:{codigo:codigo,aparelho:N.aparelho,nome:N.nomeAparelho()}}).then(function(){N.gravar('ativacao',{em:Date.now(),modo:'servidor'});});
    return new Promise(function(ok,no){setTimeout(function(){
      if(N.codigoLocal(codigo)){N.gravar('ativacao',{em:Date.now(),modo:'local'});ok();}
      else no(new Error('Código não encontrado. Confira os números e tente de novo.'));},250);});
  };
  N.codigoLocal=function(codigo){var h=Resumo.embaralhar(codigo);return CODIGOS_LOCAIS.filter(function(c){return c.h===h;})[0]||null;};
  N.visiveis=function(){return N.db.canais.filter(function(c){return !c.oculto;});};
  return N;
})();
