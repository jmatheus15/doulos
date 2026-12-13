import { Schema, model, models, type InferSchemaType, type Model, Types } from "mongoose";

const prayerSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: "User", required: true, index: true },
    text: { type: String, required: true },
    answered: { type: Boolean, default: false },
    answeredAt: { type: Date },
    prayingBy: [{ type: Types.ObjectId, ref: "User" }], // quem tocou "Estou orando" (ADR 0026)
    // Atualizações do autor ("minha avó saiu do hospital"), da mais antiga para a mais nova (ADR 0031)
    updates: [{ _id: false, text: { type: String, required: true }, createdAt: { type: Date, required: true } }], // quando foi marcado "Deus respondeu" (resumo da semana, ADR 0025)
    // "leader": só o líder vê; "group": aparece no mural do grupo. Pedidos antigos sem o campo contam como "leader".
    visibility: { type: String, enum: ["group", "leader"], default: "leader" },
    leaderSeen: { type: Boolean, default: false }, // saiu da caixa "Para responder"; volta com atualização ou resposta (ADR 0041)
  },
  { timestamps: true },
);

export type PrayerDoc = InferSchemaType<typeof prayerSchema>;
export const Prayer: Model<PrayerDoc> = models.Prayer ?? model("Prayer", prayerSchema);
