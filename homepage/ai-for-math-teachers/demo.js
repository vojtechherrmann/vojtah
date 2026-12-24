// The two live graphs of the sample topic (ukazka/graf.js and 02-vyklad.js), drawn in the page itself.
(function(){
function fmt(v,d){ if(!isFinite(v)) return "—";
  var r=Math.round(v*Math.pow(10,d))/Math.pow(10,d);
  if(Math.abs(r)<1e-9) r=0; return r.toFixed(d).replace(/(\.\d*?)0+$/,"$1").replace(/\.$/,"").replace(".",",").replace("-","−")||"0"; }

function parabola(id, cfg){
  var root=document.getElementById(id); if(!root) return;
  function css(v){return getComputedStyle(root).getPropertyValue(v).trim();}
  root.hidden=false;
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

    // grid
    ctx.strokeStyle=LINE; ctx.lineWidth=1;
    var stepx=cfg.stepx||2, stepy=cfg.stepy||2;
    for(var gx=Math.ceil(xmin/stepx)*stepx; gx<=xmax; gx+=stepx){ ctx.beginPath(); ctx.moveTo(X(gx),0); ctx.lineTo(X(gx),h); ctx.stroke(); }
    for(var gy=Math.ceil(ymin/stepy)*stepy; gy<=ymax; gy+=stepy){ ctx.beginPath(); ctx.moveTo(0,Y(gy)); ctx.lineTo(w,Y(gy)); ctx.stroke(); }
    // axes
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

    // curve
    var D=B*B-4*A*Cc, lin=Math.abs(A)<1e-12;
    ctx.strokeStyle = lin ? css("--hi") : ACC; ctx.lineWidth=2.6; ctx.beginPath();
    var first=true;
    for(var i=0;i<=w;i++){
      var xx=xmin+(xmax-xmin)*i/w, yy=A*xx*xx+B*xx+Cc, py=Y(yy);
      if(py< -3000) py=-3000; if(py>h+3000) py=h+3000;
      if(first){ctx.moveTo(i,py); first=false;} else ctx.lineTo(i,py);
    }
    ctx.stroke();

    // vertex
    if(!lin){
      var vx=-B/(2*A), vy=A*vx*vx+B*vx+Cc;
      if(vx>xmin&&vx<xmax&&vy>ymin&&vy<ymax){
        ctx.fillStyle=FAINT; ctx.beginPath(); ctx.arc(X(vx),Y(vy),3.4,0,6.3); ctx.fill();
      }
      ctx.strokeStyle=FAINT; ctx.setLineDash([4,4]); ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(X(vx),0); ctx.lineTo(X(vx),h); ctx.stroke(); ctx.setLineDash([]);
    }

    // roots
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

    if(lab) lab.textContent=fmt(p,2);
    if(out) out.innerHTML=cfg.readout(p,A,B,Cc,D,roots,fmt);
  }

  sl.addEventListener("input",draw);
  root.querySelectorAll(".pill").forEach(function(b){
    b.addEventListener("click",function(){ sl.value=b.dataset.v; draw(); });
  });
  window.addEventListener("resize",resize);
  resize();
}

const phone = matchMedia("(max-width: 640px)").matches;
parabola("graf-a", {
  xmin: -6.5, xmax: 6.5, ymin: -8.5, ymax: 9.9, stepx: 2, stepy: 2, ratio: phone ? 0.9 : 0.5,
  coef: a => [a, 0, 0],
  readout: (a, A, B, C, D, roots, f) => {
    if (Math.abs(A) < 1e-12) return "y = 0<br><b>přímka, ne parabola</b>";
    const size = Math.abs(A), start = size === 1 ? (A < 0 ? "−" : "") : f(A, 2);
    return `y = ${start}x²<br><b>otevřená ${A > 0 ? "nahoru" : "dolů"}, ${size > 1 ? "užší než" : size < 1 ? "širší než" : "stejně široká jako"} y = x²</b>`;
  },
});
parabola("graf-m", {
  xmin: -8.5, xmax: 8.5, ymin: -2.5, ymax: 11.9, stepx: 2, stepy: 2, ratio: phone ? 0.9 : 0.5,
  coef: m => [1, -2 * m, m * m + 1],
  readout: (m, A, B, C, D, roots, f) => {
    const shift = m === 0 ? "x²" : `(x ${m > 0 ? "−" : "+"} ${f(Math.abs(m), 2)})²`;
    return `y = ${shift} + 1<br><b>vrchol V = [${f(m, 2)}; 1]</b>`;
  },
});
})();
