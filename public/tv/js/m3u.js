/* Leitura e escrita de listas M3U. Usado no player, no painel e no servidor. */
var M3U=(function(){
  function tipoDe(url,grupo){
    if(/youtube\.com|youtu\.be/i.test(url))return'youtube';
    if(/\.(mp4|mkv|webm|avi)(\?|$)/i.test(url))return'filme';
    if(/r[aá]dio/i.test(grupo||'')||/\.(mp3|aac|ogg)(\?|$)/i.test(url))return'radio';
    return'tv';
  }
  function ler(txt){
    var saida=[],info=null;
    String(txt).split(/\r?\n/).forEach(function(l){
      l=l.trim();if(!l)return;
      if(/^#EXTINF/i.test(l)){
        var a={},re=/([\w-]+)="([^"]*)"/g,m;while((m=re.exec(l)))a[m[1].toLowerCase()]=m[2];
        /* a vírgula que separa o nome é a primeira fora de aspas */
        var asp=false,v=-1;for(var i=0;i<l.length;i++){if(l[i]==='"')asp=!asp;else if(l[i]===','&&!asp){v=i;break;}}
        info={nome:(v<0?'':l.slice(v+1).trim())||a['tvg-name']||'',logo:a['tvg-logo']||'',grupo:a['group-title']||'',regiao:a['tvg-country']||''};
      }else if(/^#EXTGRP:/i.test(l)){if(info&&!info.grupo)info.grupo=l.slice(8).trim();}
      else if(l[0]!=='#'){
        if(/^https?:\/\//i.test(l)){var f=info||{};saida.push({nome:f.nome||l.split('/').pop()||'Sem nome',url:l,logo:f.logo||'',grupo:f.grupo||'Importados',regiao:f.regiao||'',tipo:tipoDe(l,f.grupo)});}
        info=null;
      }
    });
    return saida;
  }
  function limpo(s){return String(s||'').replace(/["\r\n]/g,' ');}
  /* Itens do tipo "site" e "youtube" não são streams: ficam fora da lista M3U. */
  function escrever(canais,cats){
    var nomes={};cats.forEach(function(c){nomes[c.id]=c.nome;});
    return'#EXTM3U\n'+canais.filter(function(c){return c.tipo!=='site'&&c.tipo!=='youtube'&&!c.oculto;}).map(function(c){
      return'#EXTINF:-1 tvg-id="'+limpo(c.id)+'" tvg-chno="'+(c.numero||'')+'" tvg-logo="'+limpo(c.logo)+'" tvg-country="'+limpo(c.regiao)+'" group-title="'+limpo(nomes[c.cat]||c.cat)+'",'+limpo(c.nome)+'\n'+c.url;
    }).join('\n')+'\n';
  }
  return{ler:ler,escrever:escrever,tipoDe:tipoDe};
})();
if(typeof module!=='undefined')module.exports=M3U;
