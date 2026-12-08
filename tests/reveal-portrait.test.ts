import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { useRevealPortrait } from "../src/ui/reveal";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Harness({ url, load }: { url?: string; load: (url: string) => Promise<Blob> }): ReactElement {
  const src = useRevealPortrait(url, load);
  return createElement("span", { "data-src": src ?? "" });
}

describe("useRevealPortrait", () => {
  const created: string[] = [];
  const revoked: string[] = [];
  let n = 0;
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  let root: Root | undefined;
  let host: HTMLDivElement | undefined;

  function installUrlStubs(): void {
    URL.createObjectURL = () => {
      const url = `blob:portrait-${++n}`;
      created.push(url);
      return url;
    };
    URL.revokeObjectURL = (url: string) => {
      revoked.push(url);
    };
  }

  afterEach(() => {
    root?.unmount();
    host?.remove();
    root = undefined;
    host = undefined;
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
    created.length = 0;
    revoked.length = 0;
    n = 0;
  });

  function mount(): void {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  }

  it("revokes the object URL when the portrait URL changes and when the component unmounts", async () => {
    installUrlStubs();
    const load = () => Promise.resolve(new Blob(["portrait"], { type: "image/webp" }));
    mount();
    await act(async () => {
      root?.render(createElement(Harness, { url: "/api/portrait/a", load }));
    });
    expect(host?.querySelector("span")?.getAttribute("data-src")).toBe("blob:portrait-1");

    await act(async () => {
      root?.render(createElement(Harness, { url: "/api/portrait/b", load }));
    });
    expect(revoked).toContain("blob:portrait-1");
    expect(host?.querySelector("span")?.getAttribute("data-src")).toBe("blob:portrait-2");

    await act(async () => {
      root?.unmount();
    });
    root = undefined;
    expect(revoked).toContain("blob:portrait-2");
  });

  it("revokes an object URL that arrives after unmount", async () => {
    installUrlStubs();
    let resolveLoad: (blob: Blob) => void = () => {};
    const load = () => new Promise<Blob>((resolve) => {
      resolveLoad = resolve;
    });
    mount();
    await act(async () => {
      root?.render(createElement(Harness, { url: "/api/portrait/late", load }));
    });
    await act(async () => {
      root?.unmount();
    });
    root = undefined;
    await act(async () => {
      resolveLoad(new Blob(["late"], { type: "image/webp" }));
    });
    expect(created).toEqual(["blob:portrait-1"]);
    expect(revoked).toEqual(["blob:portrait-1"]);
  });
});
