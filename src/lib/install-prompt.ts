/**
 * Instalação do app (PWA). O Chrome/Edge avisa com `beforeinstallprompt` logo no carregamento, às vezes antes
 * de o React montar; por isso o evento é guardado aqui, num módulo importado pelos Providers.
 */
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

export type InstallMode = "loading" | "installed" | "prompt" | "ios" | "manual";

let deferred: InstallPromptEvent | null = null;
let installedNow = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installedNow = true;
    notify();
  });
}

/** Regra pura (testada): o que mostrar neste aparelho. */
export function installMode({ standalone, ios, canPrompt }: { standalone: boolean; ios: boolean; canPrompt: boolean }): InstallMode {
  if (standalone) return "installed";
  if (canPrompt) return "prompt";
  return ios ? "ios" : "manual";
}

export const subscribeInstall = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const readInstallMode = (): InstallMode =>
  installMode({
    standalone: installedNow || matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true,
    ios: /iPad|iPhone|iPod/.test(navigator.userAgent),
    canPrompt: !!deferred,
  });

/** Abre a janela de instalação do navegador. */
export async function promptInstall() {
  const event = deferred;
  if (!event) return;
  deferred = null; // o navegador só deixa usar o evento uma vez
  await event.prompt();
  if ((await event.userChoice).outcome === "accepted") installedNow = true;
  notify();
}
