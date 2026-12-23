/* SHA-256 em JS puro: TVs antigas e páginas http não têm crypto.subtle. */
var Resumo=(function(){
  var H0=[1779033703,-1150833019,1013904242,-1521486534,1359893119,-1694144372,528734635,1541459225],
    K=[1116352408,1899447441,-1245643825,-373957723,961987163,1508970993,-1841331548,-1424204075,-670586216,310598401,607225278,1426881987,1925078388,-2132889090,-1680079193,-1046744716,-459576895,-272742522,264347078,604807628,770255983,1249150122,1555081692,1996064986,-1740746414,-1473132947,-1341970488,-1084653625,-958395405,-710438585,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,-2117940946,-1838011259,-1564481375,-1474664885,-1035236496,-949202525,-778901479,-694614492,-200395387,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,-2067236844,-1933114872,-1866530822,-1538233109,-1090935817,-965641998];
  /* Soma em metades de 16 bits: nunca passa de 32 bits, então não depende de como o motor arredonda. */
  function som(){var l=0,h=0;for(var i=0;i<arguments.length;i++){l+=arguments[i]&65535;h+=arguments[i]>>>16;}return((h+(l>>>16))&65535)<<16|l&65535;}
  function g(x,k){return x>>>k|x<<(32-k);}
  function sha256(s){
    s=unescape(encodeURIComponent(s));
    var b=[],i,l=s.length,t=(((l+8)>>6)+1)*16;for(i=0;i<t;i++)b[i]=0;
    for(i=0;i<l;i++)b[i>>2]|=s.charCodeAt(i)<<(24-(i%4)*8);
    b[l>>2]|=0x80<<(24-(l%4)*8);b[t-1]=l*8;
    var h=H0.slice(),w=[];
    for(var o=0;o<t;o+=16){
      var a=h.slice();
      for(i=0;i<64;i++){
        if(i<16)w[i]=b[o+i];else{var x=w[i-15],y=w[i-2];w[i]=som(w[i-16],w[i-7],g(x,7)^g(x,18)^(x>>>3),g(y,17)^g(y,19)^(y>>>10));}
        var e=a[4],c=a[0];
        var t1=som(a[7],g(e,6)^g(e,11)^g(e,25),(e&a[5])^(~e&a[6]),K[i],w[i]);
        var t2=som(g(c,2)^g(c,13)^g(c,22),(c&a[1])^(c&a[2])^(a[1]&a[2]));
        a=[som(t1,t2),a[0],a[1],a[2],som(a[3],t1),a[4],a[5],a[6]];
      }
      for(i=0;i<8;i++)h[i]=som(h[i],a[i]);
    }
    return h.map(function(v){return('00000000'+(v>>>0).toString(16)).slice(-8);}).join('');
  }
  function embaralhar(codigo){var h='envira-feijo-acre:'+codigo;for(var i=0;i<300;i++)h=sha256(h);return h;}
  return{sha256:sha256,embaralhar:embaralhar};
})();
if(typeof module!=='undefined')module.exports=Resumo;
