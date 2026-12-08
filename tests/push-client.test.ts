import { describe, expect, it } from "vitest";
import { base64UrlToBytes } from "@/lib/push-client";

describe("chave VAPID para o navegador", () => {
  it("converte base64url (sem padding, com - e _) para os bytes certos", () => {
    const bytes = [0, 255, 254, 62, 63, 1, 2];
    const b64url = Buffer.from(bytes).toString("base64url");
    expect(b64url).toMatch(/[-_]/);
    expect(Array.from(base64UrlToBytes(b64url))).toEqual(bytes);
  });

  it("uma chave pública VAPID tem 65 bytes (ponto P-256 não comprimido)", () => {
    const key = Buffer.alloc(65, 4).toString("base64url");
    expect(base64UrlToBytes(key)).toHaveLength(65);
  });
});
