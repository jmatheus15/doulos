import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { connectDB } from "@/lib/db";
import { isValidObjectId } from "mongoose";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { DEFAULT_REMINDER_HOUR } from "@/lib/reminder-hours";
import { confirmPasswordSchema, joinGroupSchema, loginSchema, parse, passwordChangeSchema, profileSchema, registerSchema } from "@/lib/validation";
import { Attendance } from "@/models/Attendance";
import { Devotional } from "@/models/Devotional";
import { LessonProgress } from "@/models/LessonProgress";
import { Note } from "@/models/Note";
import { Prayer } from "@/models/Prayer";
import { PushSubscription } from "@/models/PushSubscription";
import { TrailLesson } from "@/models/TrailLesson";
import { Rsvp } from "@/models/Rsvp";
import { User } from "@/models/User";
import { Visit } from "@/models/Visit";
import { Visitor } from "@/models/Visitor";
import type { AccountDTO, SessionUser } from "@/types";

export const BCRYPT_ROUNDS = 12;
export const MAX_FAILED_LOGINS = 5;
export const LOCK_MINUTES = 15;

// Hash falso: compara mesmo quando o e-mail não existe, para o tempo de resposta não revelar quem tem conta.
const DUMMY_HASH = "$2b$12$678LkEB/0Mkm5YoJ3mV4y.ibB2tOmZVu5G33ZNYDLyHmtIw/M4cfW";

export function newInviteCode() {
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
export async function verifyCredentials(input: unknown): Promise<(SessionUser & { version: number }) | null> {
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
  return { id: String(user._id), name: user.name, email: user.email, role: user.role, version: user.sessionVersion ?? 0 };
}

// ---------- Minha conta (ADR 0018) ----------

/** Usuário que ainda existe no banco, ou null (conta apagada: o JWT antigo deixa de valer). */
export async function findSessionUser(id: unknown, version = 0): Promise<SessionUser | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const u = await User.findById(id).select("name email role sessionVersion").lean();
  // JWT de antes da última troca de senha (ADR 0026); tokens antigos sem versão valem como 0
  if (!u || (u.sessionVersion ?? 0) !== version) return null;
  return { id: String(u._id), name: u.name, email: u.email, role: u.role };
}

export async function getAccount(userId: string): Promise<AccountDTO> {
  await connectDB();
  const u = await User.findById(userId).select("name email role inviteCode leader emailReminders reminderHour onboardedAt birthDate talkRequest journey").populate<{ leader: { name: string } | null }>("leader", "name").lean();
  if (!u) throw new NotFoundError("Conta não encontrada");
  return {
    id: String(u._id),
    name: u.name,
    email: u.email,
    role: u.role,
    inviteCode: u.role === "leader" ? (u.inviteCode ?? null) : null,
    leaderName: u.leader?.name ?? null,
    emailReminders: !!u.emailReminders,
    reminderHour: u.reminderHour ?? DEFAULT_REMINDER_HOUR,
    onboarded: !!u.onboardedAt,
    birthDate: u.birthDate ?? null,
    talkRequest: u.talkRequest ? { at: u.talkRequest.at.toISOString(), note: u.talkRequest.note ?? "" } : null,
    // A jornada marcada pelo líder também é do discípulo (ADR 0054)
    journey: (u.journey ?? []).map((j) => ({ step: j.step, date: j.date })),
  };
}

export async function updateProfile(userId: string, input: unknown): Promise<AccountDTO> {
  const { name, emailReminders, reminderHour, onboarded, birthDate } = parse(profileSchema, input);
  await connectDB();
  // Só os campos enviados; o resto do corpo é ignorado (mass assignment)
  await User.updateOne(
    { _id: userId },
    {
      $set: {
        ...(name !== undefined && { name }),
        ...(emailReminders !== undefined && { emailReminders }),
        ...(reminderHour !== undefined && { reminderHour }),
        ...(onboarded && { onboardedAt: new Date() }),
        ...(birthDate && { birthDate }),
      },
      ...(birthDate === "" && { $unset: { birthDate: 1 } }),
    },
  );
  return getAccount(userId);
}

/** Confere a senha atual; lança ValidationError se não bater. */
async function checkPassword(userId: string, password: string) {
  await connectDB();
  const u = await User.findById(userId).select("+password");
  if (!u) throw new NotFoundError("Conta não encontrada");
  if (!(await bcrypt.compare(password, u.password))) throw new ValidationError("Senha atual incorreta");
}

export async function changePassword(userId: string, input: unknown): Promise<void> {
  const { currentPassword, newPassword } = parse(passwordChangeSchema, input);
  await checkPassword(userId, currentPassword);
  // Derruba as sessões abertas em outros aparelhos, inclusive esta (o app pede para entrar de novo)
  await User.updateOne({ _id: userId }, { $set: { password: await bcrypt.hash(newPassword, BCRYPT_ROUNDS) }, $inc: { sessionVersion: 1 } });
}

/**
 * Apaga a conta e tudo o que é dela (LGPD). Se for líder, os discípulos ficam sem grupo
 * (mantêm as contas e podem entrar em outro grupo com um código).
 */
export async function deleteAccount(userId: string, input: unknown): Promise<void> {
  const { password } = parse(confirmPasswordSchema, input);
  await checkPassword(userId, password);
  await Promise.all([
    Devotional.deleteMany({ user: userId }),
    Prayer.deleteMany({ user: userId }),
    PushSubscription.deleteMany({ user: userId }),
    LessonProgress.deleteMany({ user: userId }),
    Note.deleteMany({ $or: [{ leader: userId }, { disciple: userId }] }),
    Visit.deleteMany({ $or: [{ leader: userId }, { disciple: userId }] }),
    Visitor.deleteMany({ leader: userId }),
    Rsvp.deleteMany({ $or: [{ leader: userId }, { user: userId }] }),
    Attendance.deleteMany({ leader: userId }),
    TrailLesson.deleteMany({ leader: userId }),
    Attendance.updateMany({ present: userId }, { $pull: { present: userId } }),
    Prayer.updateMany({ prayingBy: userId }, { $pull: { prayingBy: userId } }),
    User.updateMany({ leader: userId }, { $unset: { leader: 1 } }),
  ]);
  await User.deleteOne({ _id: userId });
}

/** Discípulo entra (ou troca) de grupo pelo código de convite do líder. */
export async function joinGroup(userId: string, input: unknown): Promise<AccountDTO> {
  const { inviteCode } = parse(joinGroupSchema, input);
  await connectDB();
  const leader = await User.findOne({ inviteCode, role: "leader" }).select("_id");
  if (!leader) throw new ValidationError("Código de convite inválido");
  // O pedido de conversa era para o líder anterior (ADR 0042)
  await User.updateOne({ _id: userId, role: "disciple" }, { $set: { leader: leader._id }, $unset: { talkRequest: 1 } });
  // Trocou de grupo: as anotações do líder anterior sobre ele somem (ADR 0021)
  await Note.deleteMany({ disciple: userId, leader: { $ne: leader._id } });
  await Visit.deleteMany({ disciple: userId, leader: { $ne: leader._id } });
  await Rsvp.deleteMany({ user: userId, leader: { $ne: leader._id } });
  await Attendance.updateMany({ present: userId, leader: { $ne: leader._id } }, { $pull: { present: userId } });
  return getAccount(userId);
}
