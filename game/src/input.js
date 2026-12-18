// Emberhand input: one delegated click handler for every button/card and a
// complete keyboard map, so the duel is playable mouse-only or keys-only.
// main.js supplies the handlers object; this file only translates events.

export function bindInput(root, handlers) {
  root.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target || target.disabled) return;
    const action = target.dataset.action;
    if (action === 'card') handlers.playCardAt(Number(target.dataset.index));
    else if (action === 'difficulty') handlers.chooseDifficulty(target.dataset.value);
    else if (handlers[action]) handlers[action]();
  });

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '7') {
      handlers.selectCard(Number(key) - 1);
      event.preventDefault();
    } else if (key === 'enter' || key === ' ') {
      handlers.confirmSelection();
      event.preventDefault();
    } else if (key === 'e') {
      handlers['end-turn']();
    } else if (key === 'r') {
      handlers.restart();
    } else if (key === 'h' || key === '?') {
      handlers.help();
    } else if (key === 'm') {
      handlers.mute();
    } else if (key === 'escape') {
      handlers.escape();
    } else if (key === 'arrowleft') {
      handlers.moveSelection(-1);
      event.preventDefault();
    } else if (key === 'arrowright') {
      handlers.moveSelection(1);
      event.preventDefault();
    }
  });
}
