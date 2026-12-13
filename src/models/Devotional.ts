import { Schema, model, models, type InferSchemaType, type Model, Types } from "mongoose";

const devotionalSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    passage: { type: String, default: "" },
    reflection: { type: String, required: true },
    private: { type: Boolean, default: false }, // só o discípulo lê; o líder vê apenas que o dia foi feito
    reply: { type: String, default: "" }, // resposta do líder
    amen: { type: Boolean, default: false }, // "🙏 Amém" do líder
    leaderSeen: { type: Boolean, default: false }, // saiu da caixa "Para responder" do líder (ADR 0041)
    highlight: { type: Boolean, default: false }, // o líder destacou para a pauta do encontro (ADR 0045)
  },
  { timestamps: true },
);

// Um devocional por dia por discípulo.
devotionalSchema.index({ user: 1, date: -1 }, { unique: true });

export type DevotionalDoc = InferSchemaType<typeof devotionalSchema>;
export const Devotional: Model<DevotionalDoc> =
  models.Devotional ?? model("Devotional", devotionalSchema);
