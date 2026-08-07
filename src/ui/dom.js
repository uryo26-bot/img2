export function showEl(el, show) {
  el.style.display = show ? "" : "none";
}

export function setButtonDisabled(buttons, disabled) {
  for (const button of buttons) {
    button.disabled = disabled;
  }
}

export function showLoading(container, text) {
  container.innerHTML = "";
  const spinner = document.createElement("div");
  spinner.className = "spinner";
  const span = document.createElement("span");
  span.textContent = text;
  container.appendChild(spinner);
  container.appendChild(span);
}
