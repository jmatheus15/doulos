import { Schema, model, models, type InferSchemaType, type Model, Types } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false }, // hash bcrypt, nunca sai nas consultas
    role: { type: String, enum: ["leader", "disciple"], required: true },
    leader: { type: Types.ObjectId, ref: "User", index: true },
    inviteCode: { type: String, unique: true, sparse: true },
    // Leitura do grupo, só no líder (ADR 0021)
    reading: { passage: String, book: String, note: String, since: String }, // book: plano de um capítulo por dia (ADR 0029)
    // Próximo encontro do grupo, só no líder (ADR 0026)
    meeting: { date: String, time: String, place: String },
    // Encontros fixos da semana, só no líder (ADR 0049). skipped: datas em que aquele encontro não vai ter
    schedule: {
      type: [
        {
          title: { type: String, default: "" },
          weekday: { type: Number, required: true }, // 0 = domingo
          time: { type: String, required: true },
          place: { type: String, required: true },
          skipped: { type: [String], default: [] },
        },
      ],
      default: undefined,
    },
    emailReminders: { type: Boolean, default: false }, // lembrete diário também por e-mail (ADR 0022)
    reminderHour: { type: Number }, // hora do lembrete em Brasília, 6 a 22; sem valor = 20h (ADR 0053)
    remindedOn: { type: String }, // YYYY-MM-DD do último lembrete: nunca dois no mesmo dia
    // Redefinição de senha: só o hash do token fica no banco, com validade curta (ADR 0022)
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
    resetRequestedAt: { type: Date },
    // Sobe a cada troca de senha; JWT com versão diferente deixa de valer (ADR 0026)
    sessionVersion: { type: Number, default: 0 },
    onboardedAt: { type: Date }, // viu as boas-vindas do primeiro acesso (ADR 0030)
    birthDate: { type: String }, // YYYY-MM-DD, opcional; só o líder vê (ADR 0043)
    // "Quero conversar": o discípulo pede uma conversa ao líder (ADR 0042)
    talkRequest: { type: { _id: false, at: { type: Date, required: true }, note: { type: String, default: "" } }, default: undefined },
    // Jornada do discípulo marcada pelo líder: etapa e data (ADR 0044)
    journey: { type: [{ _id: false, step: { type: String, required: true }, date: { type: String, required: true } }], default: undefined },
    failedLogins: { type: Number, default: 0 },
    lockUntil: { type: Date },
  },
  { timestamps: true },
);

export type UserDoc = InferSchemaType<typeof userSchema>;
export const User: Model<UserDoc> = models.User ?? model("User", userSchema);
