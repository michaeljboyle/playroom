// Shared by the home screen and every game: offline copy, and no accidental zooming.
{
  const root = new URL('.', document.currentScript.src);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register(new URL('sw.js', root), { scope: root.pathname }).catch(() => {});
  addEventListener('gesturestart', e => e.preventDefault());
  addEventListener('contextmenu', e => e.preventDefault());
}
