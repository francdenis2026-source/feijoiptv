/* Animações das rádios. */
var Visual=(function(){
  var V={},cv,c,W=960,H=540,rodando=false,estilo='rio',cores=[],ult=0,niveis=[],t0=0,ruido=[];
  for(var i=0;i<400;i++)ruido.push(Math.abs(Math.sin(i*127.1+3.7)*43758.5453)%1);
  function r(i){return ruido[((i%400)+400)%400];}
  /* Meandros do Rio Envira: x em função de y */
  function curso(y,larg,alt){var k=y/alt;return larg*(.5+.2*Math.sin(k*7.2+.6)+.07*Math.sin(k*17+1.5)+.03*Math.sin(k*31));}
  V.curso=curso;
  V.iniciar=function(canvas){cv=canvas;c=cv.getContext('2d');cv.width=W;cv.height=H;for(var i=0;i<32;i++)niveis[i]=0;};
  V.estilo=function(e){estilo=e;};
  V.cores=function(a){cores=a;};
  V.ligar=function(){if(rodando)return;rodando=true;cv.style.display='block';t0=t0||Date.now();requestAnimationFrame(passo);};
  V.desligar=function(){rodando=false;cv.style.display='none';};
  function medir(t){
    var e=Motor.espectro(),toca=Motor.estado==='tocando',i,v;
    for(i=0;i<32;i++){
      if(e)v=e[2+Math.floor(i*i/14)+i]/255||0;
      else if(toca){var b=Math.pow(Math.max(0,Math.sin(t*Math.PI*1.95)),6),k=i/32;v=(.25+.35*(1-k))*(.55+.45*Math.sin(t*(1.7+k*5)+r(i*7)*9))+b*(1-k)*.45;}
      else v=.03;
      niveis[i]+=(v-niveis[i])*(v>niveis[i]?.5:.14);
    }
  }
  function media(a,b){var s=0;for(var i=a;i<b;i++)s+=niveis[i];return s/(b-a);}
  function passo(agora){
    if(!rodando)return;requestAnimationFrame(passo);
    if(agora-ult<32)return;ult=agora;
    var t=(Date.now()-t0)/1000;medir(t);c.globalAlpha=1;c.fillStyle=cores[0];c.fillRect(0,0,W,H);
    (D[estilo]||D.rio)(t);c.globalAlpha=1;
  }
  var D={
    rio:function(t){
      var s=media(0,5);c.globalAlpha=.95;c.fillStyle=cores[2];c.beginPath();c.arc(W*.5,H*.47,70+s*42,0,7);c.fill();
      c.globalAlpha=.12;c.beginPath();c.arc(W*.5,H*.47,125+s*110,0,7);c.fill();
      for(var k=0;k<6;k++){
        var y=H*(.5+k*.085),a=8+k*4+niveis[k*5]*46;c.globalAlpha=1;c.fillStyle=k%2?cores[1]:cores[0];c.beginPath();c.moveTo(0,H);
        for(var x=0;x<=W;x+=12)c.lineTo(x,y+Math.sin(x*.008+t*(.9-k*.1)+k*1.7)*a*.6+Math.sin(x*.019-t*.7+k)*a*.32);
        c.lineTo(W,H);c.fill();
        c.globalAlpha=.55;c.strokeStyle=k%2?cores[2]:cores[3];c.lineWidth=1.5+niveis[k*4]*4;c.beginPath();
        for(x=0;x<=W;x+=12){var yy=y+Math.sin(x*.008+t*(.9-k*.1)+k*1.7)*a*.6+Math.sin(x*.019-t*.7+k)*a*.32;x?c.lineTo(x,yy):c.moveTo(x,yy);}c.stroke();
      }
    },
    acai:function(t){
      for(var g=0;g<11;g++){
        var bx=W*(.04+g*.092),bal=Math.sin(t*.8+g*.6)*10,n=niveis[g*2+1];
        c.globalAlpha=.8;c.strokeStyle=cores[3];c.lineWidth=2.5;c.beginPath();c.moveTo(bx,-10);
        c.quadraticCurveTo(bx+bal,H*.3,bx+bal*2,H*(.5+n*.3));c.stroke();
        for(var b=0;b<15;b++){
          var k=b/15,yy=H*(.03+k*(.5+n*.32)),lado=(b%2?1:-1)*(12+r(g*17+b)*7),xx=bx+bal*2*k*k+lado,rr=9+n*9*(.5+r(b*3+g));
          c.globalAlpha=1;c.fillStyle=(b+g)%5===0?cores[2]:cores[1];c.beginPath();c.arc(xx,yy,rr,0,7);c.fill();
          c.globalAlpha=.4;c.fillStyle='#fff';c.beginPath();c.arc(xx-rr*.35,yy-rr*.35,rr*.2,0,7);c.fill();
        }
      }
    },
    seringueira:function(t){
      c.save();c.translate(W/2,H/2);c.rotate(t*.05);
      for(var k=17;k>=0;k--){
        var n=niveis[k],R=16+k*21+n*24;c.globalAlpha=.25+n*.9;c.strokeStyle=k%4===0?cores[2]:cores[3];c.lineWidth=2+n*9;c.beginPath();
        for(var a=0;a<=60;a++){var f=a/60*Math.PI*2,q=R+Math.sin(f*3+k*.4)*(5+k*.7)+Math.sin(f*7+t*.6+k)*n*9;a?c.lineTo(Math.cos(f)*q,Math.sin(f)*q):c.moveTo(Math.cos(f)*q,Math.sin(f)*q);}
        c.stroke();}
      c.restore();
    },
    estrela:function(t){
      var s=media(0,4),i,a;c.save();c.translate(W/2,H/2);
      for(i=0;i<64;i++){a=i/64*Math.PI*2+t*.08;var n=niveis[i<32?i:63-i],q=150+n*170;c.globalAlpha=.35+n*.65;c.strokeStyle=i%2?cores[2]:cores[3];c.lineWidth=7;c.beginPath();c.moveTo(Math.cos(a)*140,Math.sin(a)*140);c.lineTo(Math.cos(a)*q,Math.sin(a)*q);c.stroke();}
      c.globalAlpha=1;c.fillStyle=cores[1];c.beginPath();var R=88+s*42;
      for(i=0;i<10;i++){a=-Math.PI/2+i*Math.PI/5;var z=i%2?R*.42:R;c.lineTo(Math.cos(a)*z,Math.sin(a)*z);}c.fill();c.restore();
    },
    espectro:function(){
      var l=W/32;for(var i=0;i<32;i++){var h=niveis[i]*H*.72,n=Math.max(1,Math.round(h/15));for(var k=0;k<n;k++){c.globalAlpha=1;c.fillStyle=k>18?cores[1]:k>11?cores[2]:cores[3];c.fillRect(i*l+4,H*.86-k*15,l-8,10);}
        c.globalAlpha=.16;c.fillRect(i*l+4,H*.86+16,l-8,Math.min(60,h*.2));}
    }
  };
  return V;
})();
