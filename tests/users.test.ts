import { describe, expect, it } from "vitest";
import { registerUser, verifyCredentials } from "@/lib/services/users";
import { ConflictError, ValidationError } from "@/lib/errors";
import { User } from "@/models/User";
import { makeDisciple, makeLeader } from "./helpers";

describe("cadastro e login", () => {
  it("líder recebe código de convite ao se cadastrar", async () => {
    const leader = await makeLeader();
    expect(leader.inviteCode).toMatch(/^[A-Z0-9]{8}$/);
  });

  it("discípulo entra no grupo do líder pelo código", async () => {
    const leader = await makeLeader();
    const d = await makeDisciple(leader.inviteCode.toLowerCase()); // código não diferencia maiúsculas
    const doc = await User.findById(d.id).lean();
    expect(String(doc!.leader)).toBe(leader.id);
  });

  it("recusa código de convite inválido", async () => {
    const res = registerUser({ name: "Ana", email: "a@a.com", password: "senha1234", role: "disciple", inviteCode: "NAOEXISTE" });
    await expect(res).rejects.toThrow(new ValidationError("Código de convite inválido"));
  });

  it("recusa e-mail duplicado (sem diferenciar maiúsculas)", async () => {
    const leader = await makeLeader();
    const res = registerUser({ name: "Xavier", email: leader.email.toUpperCase(), password: "senha1234", role: "leader" });
    await expect(res).rejects.toBeInstanceOf(ConflictError);
  });

  it("login funciona com a senha certa e devolve só dados públicos", async () => {
    const leader = await makeLeader("Pr. João");
    const user = await verifyCredentials({ email: leader.email, password: "senha1234" });
    expect(user).toEqual({ id: leader.id, name: "Pr. João", email: leader.email, role: "leader", version: 0 });
  });

  it("login falha com senha errada", async () => {
    const leader = await makeLeader();
    expect(await verifyCredentials({ email: leader.email, password: "errada123" })).toBeNull();
  });
});
