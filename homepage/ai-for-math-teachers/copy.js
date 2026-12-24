// The "Kopírovat" buttons: copy the text of the element named in data-copy.
// Without the clipboard (old browser, denied permission) the text is selected instead.
document.querySelectorAll("[data-copy]").forEach(button => {
  const label = button.textContent;
  button.addEventListener("click", async () => {
    const source = document.getElementById(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(source.textContent);
      button.textContent = "Zkopírováno";
    } catch (_err) {
      window.getSelection().selectAllChildren(source);
      button.textContent = "Označeno";
    }
    setTimeout(() => { button.textContent = label; }, 2500);
  });
});
