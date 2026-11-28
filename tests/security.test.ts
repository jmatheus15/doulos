/**
 * Testes de ataques comuns (OWASP Top 10) contra a aplicação.
 * XSS fica em security-xss.test.tsx; acesso por rota em security-access.test.ts.
 */
import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { securityHeaders } from "../next.config";
import { saveTodayDevotional } from "@/lib/services/devotionals";
import { getDiscipleDetail } from "@/lib/services/group";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { createPrayer, deletePrayer, listPrayers, setPrayerAnswered } from "@/lib/services/prayers";
import { MAX_FAILED_LOGINS, registerUser, verifyCredentials } from "@/lib/services/users";
import { Prayer } from "@/models/Prayer";
import { User } from "@/models/User";
import { makeDisciple, makeLeader, validDevotional } from "./helpers";

describe("A03 Injeção NoSQL", () => {
  it("login com operador $ne no e-mail/senha não autentica", async () => {
    await makeLeader();
    expect(await verifyCredentials({ email: { $ne: null }, password: { $ne: null } })).toBeNull();
    expect(await verifyCredentials({ email: { $gt: "" }, password: "senha1234" })).toBeNull();
  });

  it("cadastro com operador no código de convite não entra em grupo qualquer", async () => {
    await makeLeader();
    await expect(registerUser({ name: "Eva", email: "eva@x.com", password: "senha1234", role: "disciple", inviteCode: { $ne: null } })).rejects.toThrow(ValidationError);
    expect(await User.exists({ email: "eva@x.com" })).toBeNull();
  });

  it("apagar pedido com id { $ne: null } não apaga nada", async () => {
    const { inviteCode } = await makeLeader();
    const d = await makeDisciple(inviteCode);
    await createPrayer(d.id, { text: "Pedido importante" });
    await expect(deletePrayer(d.id, { $ne: null })).rejects.toThrow(NotFoundError);
    expect(await Prayer.countDocuments()).toBe(1);
  });

  it("líder não lista discípulo passando operador como id", async () => {
    const leader = await makeLeader();
    await makeDisciple(leader.inviteCode);
    expect(await getDiscipleDetail(leader.id, { $ne: null })).toBeNull();
  });
});

describe("A01 Controle de acesso quebrado (IDOR)", () => {
  it("discípulo não altera nem apaga pedido de oração de outro", async () => {
    const { inviteCode } = await makeLeader();
    const vitima = await makeDisciple(inviteCode);
    const atacante = await makeDisciple(inviteCode);
    await createPrayer(vitima.id, { text: "Pedido da vítima" });
    const [p] = await listPrayers(vitima.id);

    await expect(setPrayerAnswered(atacante.id, p.id, { answered: true })).rejects.toThrow(NotFoundError);
    await expect(deletePrayer(atacante.id, p.id)).rejects.toThrow(NotFoundError);
    expect((await listPrayers(vitima.id))[0]).toMatchObject({ answered: false });
  });

  it("líder não vê discípulo de outro grupo", async () => {
    const liderA = await makeLeader();
    const liderB = await makeLeader();
    const d = await makeDisciple(liderA.inviteCode);
    await saveTodayDevotional(d.id, validDevotional);
    expect(await getDiscipleDetail(liderB.id, d.id)).toBeNull();
  });

  it("líder não abre outro líder como se fosse discípulo", async () => {
    const liderA = await makeLeader();
    const liderB = await makeLeader();
    expect(await getDiscipleDetail(liderA.id, liderB.id)).toBeNull();
  });

  it("id malformado não derruba o servidor", async () => {
    const leader = await makeLeader();
    expect(await getDiscipleDetail(leader.id, "../../etc/passwd")).toBeNull();
  });
});

describe("Escalada de privilégio / mass assignment", () => {
  it("não aceita papel inventado como 'admin'", async () => {
    await expect(registerUser({ name: "Hacker", email: "h@x.com", password: "senha1234", role: "admin" })).rejects.toThrow(ValidationError);
  });

  it("campos extras do formulário são ignorados no cadastro", async () => {
    const liderA = await makeLeader();
    const liderB = await makeLeader();
    await registerUser({
      name: "Intruso",
      email: "intruso@x.com",
      password: "senha1234",
      role: "disciple",
      inviteCode: liderA.inviteCode,
      leader: liderB.id, // tenta entrar no grupo B sem código
      inviteCode2: "X",
      failedLogins: -999,
      lockUntil: null,
    });
    const u = (await User.findOne({ email: "intruso@x.com" }).lean())!;
    expect(String(u.leader)).toBe(liderA.id);
    expect(u.failedLogins).toBe(0);
    expect(u.inviteCode).toBeUndefined();
  });
});

describe("A07 Falhas de autenticação", () => {
  it("bloqueia a conta após várias senhas erradas (força bruta)", async () => {
    const leader = await makeLeader();
    for (let i = 0; i < MAX_FAILED_LOGINS; i++) {
      await verifyCredentials({ email: leader.email, password: `chute${i}` });
    }
    // mesmo a senha certa é recusada enquanto bloqueado
    expect(await verifyCredentials({ email: leader.email, password: "senha1234" })).toBeNull();

    await User.updateOne({ email: leader.email }, { lockUntil: new Date(Date.now() - 1000) });
    expect(await verifyCredentials({ email: leader.email, password: "senha1234" })).not.toBeNull();
  });

  it("não revela se o e-mail existe (enumeração de usuários)", async () => {
    const leader = await makeLeader();
    const inexistente = await verifyCredentials({ email: "ninguem@x.com", password: "senha1234" });
    const senhaErrada = await verifyCredentials({ email: leader.email, password: "errada123" });
    expect(inexistente).toBe(senhaErrada);
  });

  it("recusa senha fraca", async () => {
    for (const password of ["123", "abcdefgh", "12345678"]) {
      await expect(registerUser({ name: "Ana", email: "ana@x.com", password, role: "leader" })).rejects.toThrow(ValidationError);
    }
  });
});

describe("A02 Falhas de criptografia", () => {
  it("senha é guardada com bcrypt, nunca em texto puro", async () => {
    const leader = await makeLeader();
    const u = (await User.findOne({ email: leader.email }).select("+password").lean())!;
    expect(u.password).not.toBe("senha1234");
    expect(u.password).toMatch(/^\$2[aby]\$12\$/);
    expect(await bcrypt.compare("senha1234", u.password)).toBe(true);
  });

  it("hash da senha não sai em consultas comuns", async () => {
    const leader = await makeLeader();
    const u = await User.findById(leader.id).lean();
    expect(u).not.toHaveProperty("password");
  });
});

describe("Negação de serviço por payload gigante", () => {
  it("recusa reflexão acima de 5000 caracteres", async () => {
    const { inviteCode } = await makeLeader();
    const d = await makeDisciple(inviteCode);
    await expect(saveTodayDevotional(d.id, { ...validDevotional, reflection: "a".repeat(5001) })).rejects.toThrow(ValidationError);
  });

  it("recusa e-mail enorme no login sem consultar o banco", async () => {
    expect(await verifyCredentials({ email: `${"a".repeat(100_000)}@x.com`, password: "x" })).toBeNull();
  });
});

describe("A05 Configuração de segurança", () => {
  it("envia cabeçalhos contra clickjacking e MIME sniffing", () => {
    const h = Object.fromEntries(securityHeaders.map((x) => [x.key, x.value]));
    expect(h["X-Frame-Options"]).toBe("DENY");
    expect(h["X-Content-Type-Options"]).toBe("nosniff");
  });
});
