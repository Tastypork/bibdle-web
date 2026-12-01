import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

let starting: Promise<void> | null = null;

export function startMock(): Promise<void> {
  if (!starting) {
    const worker = setupWorker(...handlers);
    starting = worker.start({
      onUnhandledRequest: "bypass",
      serviceWorker: { url: "/mockServiceWorker.js" },
      quiet: true,
    }).then(() => undefined);
  }
  return starting;
}
