/** Rascunho (ADR 0037), aviso com Desfazer (ADR 0038), tamanho da letra e grupo de escolha (ADR 0039). */
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Sun, Moon } from "lucide-react";
import { ChoiceGroup } from "@/components/molecules/choice-group";
import { DraftNotice } from "@/components/molecules/draft-notice";
import { clearDrafts } from "@/hooks/use-draft";
import { api } from "@/lib/api/client";
import { applyTextSize, parseTextSize, TEXT_SIZE_CLASS } from "@/lib/theme";
import { useToast } from "@/store/toast";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("aviso com Desfazer", () => {
  beforeEach(() => useToast.setState({ toast: null }));

  it("Desfazer cancela a ação pendente: o DELETE nunca vai", () => {
    const commit = vi.fn();
    const undo = vi.fn();
    useToast.getState().show({ message: "Pedido apagado.", undo, commit });
    useToast.getState().undo();
    expect(undo).toHaveBeenCalledOnce();
    expect(commit).not.toHaveBeenCalled();
    expect(useToast.getState().toast).toBeNull();
  });

  it("quando o aviso some (tempo, fechar, sair da página), a ação acontece uma vez só", () => {
    const commit = vi.fn();
    useToast.getState().show({ message: "Pedido apagado.", undo: vi.fn(), commit });
    useToast.getState().dismiss();
    useToast.getState().dismiss(); // pagehide depois do tempo: não apaga duas vezes
    expect(commit).toHaveBeenCalledOnce();
  });

  it("um aviso novo confirma o anterior (dois itens apagados seguidos vão os dois)", () => {
    const first = vi.fn();
    useToast.getState().show({ message: "Pedido apagado.", undo: vi.fn(), commit: first });
    useToast.getState().show({ message: "Anotação apagada.", undo: vi.fn(), commit: vi.fn() });
    expect(first).toHaveBeenCalledOnce();
    expect(useToast.getState().toast?.message).toBe("Anotação apagada.");
  });

  it("o DELETE vai com keepalive, para chegar mesmo se a página fechar logo depois", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 204 }));
    await api("DELETE", "/api/prayers/1");
    await api("PATCH", "/api/prayers/1", { answered: true });
    expect(spy.mock.calls[0][1]).toMatchObject({ keepalive: true });
    expect(spy.mock.calls[1][1]).toMatchObject({ keepalive: false });
  });
});

describe("rascunho", () => {
  it("sair da conta apaga só os rascunhos do Doulos deste aparelho", () => {
    const store = new Map([
      ["doulos:draft:u1:2026-12-13", "texto"],
      ["doulos:draft:u1:lesson:oracao", "resposta"],
      ["outra-coisa", "fica"],
    ]);
    vi.stubGlobal("localStorage", {
      removeItem: (k: string) => store.delete(k),
      ...Object.fromEntries(store), // Object.keys(localStorage) lista as chaves guardadas
    });
    clearDrafts();
    expect([...store.keys()]).toEqual(["outra-coisa"]);
  });

  it("sem armazenamento (navegação anônima), sair não quebra", () => {
    vi.stubGlobal("localStorage", undefined);
    expect(() => clearDrafts()).not.toThrow();
  });

  it("o aviso de texto recuperado é anunciado e tem Descartar", () => {
    const html = renderToStaticMarkup(<DraftNotice onDiscard={() => {}} />);
    expect(html).toContain('role="status"');
    expect(html).toContain("Recuperamos o texto");
    expect(html).toContain("Descartar");
  });
});

describe("tamanho da letra", () => {
  it("só aceita grande; qualquer outro valor do cookie fica normal", () => {
    expect(parseTextSize("large")).toBe("large");
    for (const v of [undefined, "", "normal", "huge", "large; path=/", "<script>"]) expect(parseTextSize(v)).toBe("normal");
  });

  it("aplica a classe no <html> e guarda o cookie por um ano", () => {
    const classes = new Set<string>();
    const doc = { cookie: "", documentElement: { classList: { toggle: (c: string, on: boolean) => (on ? classes.add(c) : classes.delete(c)) } } };
    vi.stubGlobal("document", doc);
    applyTextSize("large");
    expect([...classes]).toEqual([TEXT_SIZE_CLASS]);
    expect(doc.cookie).toBe("text=large; path=/; max-age=31536000; samesite=lax");
    applyTextSize("normal");
    expect([...classes]).toEqual([]);
  });

  it("os textos de leitura usam rem, então crescem com a letra grande", async () => {
    const { readFileSync } = await import("node:fs");
    for (const f of ["src/components/organisms/devotional-form.tsx", "src/components/organisms/lesson-form.tsx", "src/components/molecules/devotional-item.tsx"]) {
      expect(readFileSync(f, "utf8"), f).not.toMatch(/text-\[\d+px\]/);
    }
  });
});

describe("grupo de escolha (tema, tamanho da letra)", () => {
  const options = [
    { value: "light", label: "Claro", Icon: Sun },
    { value: "dark", label: "Escuro", Icon: Moon },
  ];

  it("é um grupo de rádio com nome visível; só a opção marcada entra no Tab", () => {
    const html = renderToStaticMarkup(<ChoiceGroup label="Tema" options={options} value="dark" onChange={() => {}} />);
    expect(html).toMatch(/<p id="([^"]+)"[^>]*>Tema<\/p><div role="radiogroup" aria-labelledby="\1"/);
    expect(html).toMatch(/role="radio" aria-checked="false" tabindex="-1"[^>]*>.*Claro/);
    expect(html).toMatch(/role="radio" aria-checked="true" tabindex="0"[^>]*>.*Escuro/);
  });
});
