(function(){
function css(v){return getComputedStyle(document.documentElement).getPropertyValue(v).trim();}
function fmt(v,d){ if(!isFinite(v)) return "—";
  var r=Math.round(v*Math.pow(10,d))/Math.pow(10,d);
  if(Math.abs(r)<1e-9) r=0; return r.toFixed(d).replace(/(\.\d*?)0+$/,"$1").replace(/\.$/,"").replace(".",",").replace("-","−")||"0"; }

window.parabola = function(id, cfg){
  var root=document.getElementById(id); if(!root) return;
  var cv=root.querySelector("canvas"), sl=root.querySelector("input[type=range]"),
      out=root.querySelector(".readout"), lab=root.querySelector(".pval");
  var ctx=cv.getContext("2d");
  var xmin=cfg.xmin!==undefined?cfg.xmin:-12, xmax=cfg.xmax!==undefined?cfg.xmax:12,
      ymin=cfg.ymin!==undefined?cfg.ymin:-12, ymax=cfg.ymax!==undefined?cfg.ymax:12;

  function resize(){
    var w=cv.clientWidth||600, h=Math.round(w*(cfg.ratio||0.62)), dpr=window.devicePixelRatio||1;
    cv.width=w*dpr; cv.height=h*dpr; cv.style.height=h+"px"; ctx.setTransform(dpr,0,0,dpr,0,0); draw();
  }
  function X(x){return (x-xmin)/(xmax-xmin)*cv.clientWidth;}
  function Y(y){return cv.clientHeight-(y-ymin)/(ymax-ymin)*cv.clientHeight;}

  function draw(){
    var p=parseFloat(sl.value), C=cfg.coef(p), A=C[0], B=C[1], Cc=C[2];
    var w=cv.clientWidth, h=cv.clientHeight;
    var INK=css("--ink"), FAINT=css("--ink-faint"), LINE=css("--line"),
        ACC=css("--accent"), OK=css("--ok"), BAD=css("--bad"), WARN=css("--warn"), CARD=css("--bg-card");
    ctx.clearRect(0,0,w,h); ctx.fillStyle=CARD; ctx.fillRect(0,0,w,h);

    // mřížka
    ctx.strokeStyle=LINE; ctx.lineWidth=1;
    var stepx=cfg.stepx||2, stepy=cfg.stepy||2;
    for(var gx=Math.ceil(xmin/stepx)*stepx; gx<=xmax; gx+=stepx){ ctx.beginPath(); ctx.moveTo(X(gx),0); ctx.lineTo(X(gx),h); ctx.stroke(); }
    for(var gy=Math.ceil(ymin/stepy)*stepy; gy<=ymax; gy+=stepy){ ctx.beginPath(); ctx.moveTo(0,Y(gy)); ctx.lineTo(w,Y(gy)); ctx.stroke(); }
    // osy
    ctx.strokeStyle=FAINT; ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.moveTo(0,Y(0)); ctx.lineTo(w,Y(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(0),0); ctx.lineTo(X(0),h); ctx.stroke();
    ctx.fillStyle=FAINT; ctx.font="12px system-ui,sans-serif";
    ctx.textAlign="center"; ctx.textBaseline="top";
    for(var lx=Math.ceil(xmin/stepx)*stepx; lx<=xmax; lx+=stepx){ if(Math.abs(lx)<1e-9) continue;
      ctx.fillText(String(lx).replace("-","−"), X(lx), Y(0)+4); }
    ctx.textAlign="right"; ctx.textBaseline="middle";
    for(var ly=Math.ceil(ymin/stepy)*stepy; ly<=ymax; ly+=stepy){ if(Math.abs(ly)<1e-9) continue;
      ctx.fillText(String(ly).replace("-","−"), X(0)-5, Y(ly)); }
    ctx.fillText("y", X(0)-5, 9); ctx.textAlign="center"; ctx.fillText("x", w-7, Y(0)+4);

    // křivka
    var D=B*B-4*A*Cc, lin=Math.abs(A)<1e-12;
    ctx.strokeStyle = lin ? css("--hi") : ACC; ctx.lineWidth=2.6; ctx.beginPath();
    var first=true;
    for(var i=0;i<=w;i++){
      var xx=xmin+(xmax-xmin)*i/w, yy=A*xx*xx+B*xx+Cc, py=Y(yy);
      if(py< -3000) py=-3000; if(py>h+3000) py=h+3000;
      if(first){ctx.moveTo(i,py); first=false;} else ctx.lineTo(i,py);
    }
    ctx.stroke();

    // vrchol
    if(!lin){
      var vx=-B/(2*A), vy=A*vx*vx+B*vx+Cc;
      if(vx>xmin&&vx<xmax&&vy>ymin&&vy<ymax){
        ctx.fillStyle=FAINT; ctx.beginPath(); ctx.arc(X(vx),Y(vy),3.4,0,6.3); ctx.fill();
      }
      ctx.strokeStyle=FAINT; ctx.setLineDash([4,4]); ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(X(vx),0); ctx.lineTo(X(vx),h); ctx.stroke(); ctx.setLineDash([]);
    }

    // kořeny
    var roots=[];
    if(lin){ if(Math.abs(B)>1e-12) roots=[-Cc/B]; }
    else if(D>1e-10) roots=[(-B-Math.sqrt(D))/(2*A), (-B+Math.sqrt(D))/(2*A)];
    else if(Math.abs(D)<=1e-10) roots=[-B/(2*A)];
    var rc = lin?css("--hi") : (roots.length===2?OK:(roots.length===1?WARN:BAD));
    roots.forEach(function(r){
      if(r<xmin||r>xmax) return;
      ctx.fillStyle=rc; ctx.strokeStyle=CARD; ctx.lineWidth=2.4;
      ctx.beginPath(); ctx.arc(X(r),Y(0),6.2,0,6.3); ctx.fill(); ctx.stroke();
    });

    // popisek
    var st = lin ? (cfg.linText||"lineární rovnice → 1 kořen")
                 : (D>1e-10?"D > 0 → dva různé kořeny"
                 : (Math.abs(D)<=1e-10?"D = 0 → jeden dvojnásobný kořen":"D < 0 → žádný reálný kořen"));
    ctx.font="600 13.5px system-ui,sans-serif"; ctx.textAlign="left"; ctx.textBaseline="top";
    var tw=ctx.measureText(st).width;
    ctx.fillStyle=CARD; ctx.globalAlpha=.88; ctx.fillRect(8,8,tw+18,25); ctx.globalAlpha=1;
    ctx.fillStyle=rc; ctx.fillText(st,17,15);

    if(lab) lab.textContent=fmt(p,2);
    if(out) out.innerHTML=cfg.readout(p,A,B,Cc,D,roots,fmt);
  }

  sl.addEventListener("input",draw);
  root.querySelectorAll(".pill").forEach(function(b){
    b.addEventListener("click",function(){ sl.value=b.dataset.v; draw(); });
  });
  window.addEventListener("resize",resize);
  resize();
};
})();
