import { useEffect } from "react";

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (import.meta.env.PROD && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // The app is still usable if offline support is unavailable.
      });
    }
  }, []);

  return null;
}
