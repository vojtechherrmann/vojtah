// Three tabs, each with its own address (#co-to-umi, #ukazka, #navod). Without the script all parts are
// shown one under the other and the tabs are plain links to them.
(() => {
  const list = document.querySelector(".tabs");
  const tabs = [...list.querySelectorAll("a")];
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
  list.setAttribute("role", "tablist");
  tabs.forEach((tab, i) => {
    tab.id = "tab-" + panels[i].id;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panels[i].id);
    panels[i].setAttribute("role", "tabpanel");
    panels[i].setAttribute("aria-labelledby", tab.id);
  });
  const show = hash => {
    const at = Math.max(0, tabs.findIndex(tab => tab.hash === hash));
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === at));
      tab.tabIndex = i === at ? 0 : -1;
      panels[i].hidden = i !== at;
    });
    window.dispatchEvent(new Event("resize")); // the graph measures itself only when visible
  };
  const open = tab => {
    if (location.hash !== tab.hash) history.pushState(null, "", tab.hash);
    show(tab.hash);
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      open(tab);
    });
    tab.addEventListener("keydown", event => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (event.key === " ") { event.preventDefault(); open(tab); }
      if (!step) return;
      event.preventDefault();
      const next = tabs[(i + step + tabs.length) % tabs.length];
      open(next);
      next.focus();
    });
  });
  // the button at the end of a tab opens the next one
  document.querySelectorAll("[data-tab]").forEach(link => link.addEventListener("click", event => {
    event.preventDefault();
    open(tabs.find(tab => tab.hash === link.hash));
    list.scrollIntoView();
  }));
  window.addEventListener("popstate", () => show(location.hash));
  show(location.hash);
})();
