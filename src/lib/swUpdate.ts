const CHECK_INTERVAL_MS = 30 * 60 * 1000;

/**
 * The PWA's service worker (registerType: "autoUpdate") only checks for a
 * new deploy on a fresh navigation. A game left open — or an iOS PWA just
 * brought back from the background, which doesn't count as a navigation —
 * can sit on a stale build indefinitely. Poll `registration.update()`
 * periodically and whenever the page regains visibility so it notices new
 * deploys without the user having to force-quit and relaunch.
 */
export function watchForServiceWorkerUpdates(): void {
  if (!("serviceWorker" in navigator)) return;

  navigator.serviceWorker.ready.then((registration) => {
    const check = () => void registration.update();

    setInterval(check, CHECK_INTERVAL_MS);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") check();
    });
  });
}
