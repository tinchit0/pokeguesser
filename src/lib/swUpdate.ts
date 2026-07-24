const CHECK_INTERVAL_MS = 30 * 60 * 1000;

/**
 * The PWA's service worker (registerType: "autoUpdate") only checks for a
 * new deploy on a fresh navigation. A game left open — or an iOS PWA just
 * brought back from the background, which doesn't count as a navigation —
 * can sit on a stale build indefinitely. Poll `registration.update()`
 * periodically and whenever the page regains visibility so it notices new
 * deploys without the user having to force-quit and relaunch.
 *
 * The generated dist/registerSW.js only calls `.register()` — it has no
 * `controllerchange` handling, so once a new worker activates (it
 * self-activates via skipWaiting/clientsClaim, both on by default for
 * "autoUpdate") the already-open page is silently handed off to it but
 * never reloads to show the new build. Do that reload here.
 */
export function watchForServiceWorkerUpdates(): void {
  if (!("serviceWorker" in navigator)) return;

  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  });

  navigator.serviceWorker.ready.then((registration) => {
    const check = () => void registration.update();

    setInterval(check, CHECK_INTERVAL_MS);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") check();
    });
  });
}
