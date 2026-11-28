import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { connectDB } from "@/lib/db";
import { ConflictError, ValidationError } from "@/lib/errors";
import { loginSchema, parse, registerSchema } from "@/lib/validation";
import { User } from "@/models/User";
import type { SessionUser } from "@/types";

export const BCRYPT_ROUNDS = 12;
export const MAX_FAILED_LOGINS = 5;
export const LOCK_MINUTES = 15;

// Hash falso: compara mesmo quando o e-mail não existe, para o tempo de resposta não revelar quem tem conta.
const DUMMY_HASH = "$2b$12$678LkEB/0Mkm5YoJ3mV4y.ibB2tOmZVu5G33ZNYDLyHmtIw/M4cfW";

function newInviteCode() {
  return randomBytes(6).toString("base64url").replace(/[-_]/g, "X").slice(0, 8).toUpperCase();
}

/** Cria a conta e devolve o usuário (sem senha). Lança ValidationError ou ConflictError. */
export async function registerUser(input: unknown): Promise<SessionUser> {
  const { name, email, password, role, inviteCode } = parse(registerSchema, input);

  await connectDB();
  if (await User.exists({ email })) throw new ConflictError("E-mail já cadastrado");

  let leader;
  if (role === "disciple") {
    leader = await User.findOne({ inviteCode, role: "leader" }).select("_id");
    if (!leader) throw new ValidationError("Código de convite inválido");
  }

  try {
    // Campos montados um a um: nada além disso vindo da requisição chega ao banco (mass assignment).
    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, BCRYPT_ROUNDS),
      role,
      leader: leader?._id,
      inviteCode: role === "leader" ? newInviteCode() : undefined,
    });
    return { id: String(user._id), name: user.name, email: user.email, role: user.role };
  } catch (e) {
    if ((e as { code?: number }).code === 11000) throw new ConflictError("E-mail já cadastrado");
    throw e;
  }
}

/** Retorna o usuário ou null. Mesma resposta para e-mail inexistente, senha errada ou conta bloqueada. */
export async function verifyCredentials(input: unknown): Promise<SessionUser | null> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return null;
  const { email, password } = parsed.data;

  await connectDB();
  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
    return null;
  }
  if (user.lockUntil && user.lockUntil > new Date()) return null;

  if (!(await bcrypt.compare(password, user.password))) {
    const updated = await User.findByIdAndUpdate(user._id, { $inc: { failedLogins: 1 } }, { returnDocument: "after" });
    if (updated && updated.failedLogins >= MAX_FAILED_LOGINS) {
      await User.updateOne(
        { _id: user._id },
        { failedLogins: 0, lockUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) },
      );
    }
    return null;
  }

  if (user.failedLogins || user.lockUntil) {
    await User.updateOne({ _id: user._id }, { failedLogins: 0, $unset: { lockUntil: 1 } });
  }
  return { id: String(user._id), name: user.name, email: user.email, role: user.role };
}
