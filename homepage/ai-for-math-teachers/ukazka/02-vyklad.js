window.addEventListener("DOMContentLoaded", function(){
  parabola("g1", {
    xmin:-6, xmax:6, ymin:-8, ymax:8, stepx:2, stepy:2,
    coef: function(a){ return [a, 0, 0]; },
    linText: "a = 0 → funkce už není kvadratická (je to konstanta y = 0)",
    readout: function(a, A, B, C, D, roots, fmt){
      var s = "a = <b>" + fmt(A,2) + "</b><br>";
      if (Math.abs(A) < 1e-12) return s + "a = 0 → graf není parabola";
      s += (A>0 ? "otevřená nahoru (a &gt; 0) → vrchol je minimum" : "otevřená dolů (a &lt; 0) → vrchol je maximum");
      s += "<br>" + (Math.abs(A)>1 ? "užší než y = x²" : (Math.abs(A)<1 ? "širší než y = x²" : "stejně široká jako y = x²"));
      return s;
    }
  });
  parabola("g2", {
    xmin:-8, xmax:8, ymin:-4, ymax:12, stepx:2, stepy:2,
    coef: function(m){ return [1, -2*m, m*m+1]; },
    readout: function(m, A, B, C, D, roots, fmt){
      return "y = (x − (" + fmt(m,2) + "))² + 1 &nbsp;=&nbsp; x² " + (B>=0?"+ ":"− ") + fmt(Math.abs(B),2) + "x + " + fmt(C,2) +
             "<br>vrchol V = [" + fmt(m,2) + "; 1] — svislá poloha se nemění, jen vodorovná";
    }
  });
});
