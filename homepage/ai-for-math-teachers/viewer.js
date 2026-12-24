// A click on a picture opens it over the page; a click outside it, the cross or Esc closes it.
// Without the script (or with Ctrl/Cmd held) the link opens the picture file as before.
(() => {
  const dialog = document.createElement("dialog");
  if (!dialog.showModal) return;
  dialog.className = "viewer";
  dialog.setAttribute("aria-label", "Náhled obrázku");
  const close = document.createElement("button");
  close.type = "button";
  close.className = "viewer-close";
  close.setAttribute("aria-label", "Zavřít");
  close.textContent = "×";
  const picture = document.createElement("img");
  dialog.append(close, picture);
  document.body.append(dialog);

  dialog.addEventListener("click", event => { if (event.target !== picture) dialog.close(); });
  document.querySelectorAll(".shot-link").forEach(link => link.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const shot = link.querySelector("img");
    picture.src = link.href;
    picture.alt = shot.alt;
    picture.width = shot.getAttribute("width");
    picture.height = shot.getAttribute("height");
    // a long page keeps a readable width and scrolls; everything else fits the window
    dialog.classList.toggle("long", shot.getAttribute("height") > 1.6 * shot.getAttribute("width"));
    dialog.showModal();
    dialog.scrollTop = 0;
  }));
})();
