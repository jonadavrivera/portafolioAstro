const EMAIL = "jonadavidrivera@gmail.com";

export function initContactDialog() {
  const dialog = document.getElementById("contact-dialog");
  const closers = document.querySelectorAll("[data-contact-close]");
  const copyBtn = document.querySelector("[data-contact-copy]");
  const feedback = document.querySelector("[data-contact-feedback]");
  if (!dialog) return;

  let lastFocus = null;

  function openDialog() {
    lastFocus = document.activeElement;
    dialog.hidden = false;
    const closeBtn = dialog.querySelector("[data-contact-close]");
    if (closeBtn) closeBtn.focus();
  }

  function closeDialog() {
    dialog.hidden = true;
    if (feedback) feedback.hidden = true;
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  document.addEventListener("click", (event) => {
    const opener = event.target instanceof Element ? event.target.closest("[data-contact-open]") : null;
    if (!opener) return;
    event.preventDefault();
    openDialog();
  });

  closers.forEach((button) => button.addEventListener("click", closeDialog));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !dialog.hidden) closeDialog();
  });

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(EMAIL);
      } catch {
        const area = document.createElement("textarea");
        area.value = EMAIL;
        area.setAttribute("readonly", "");
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      }
      if (feedback) feedback.hidden = false;
    });
  }
}
