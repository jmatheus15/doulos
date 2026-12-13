import { Schema, model, models, type InferSchemaType, type Model, Types } from "mongoose";

/** Visitante do encontro (ADR 0050): alguém de fora do app que o líder acompanha. Sem telefone (ADR 0025). */
const visitorSchema = new Schema(
  {
    leader: { type: Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    invitedBy: { type: String, default: "" },
    note: { type: String, default: "" },
    visits: { type: [String], default: [] }, // YYYY-MM-DD dos encontros em que veio, do mais novo ao mais antigo
    status: { type: String, enum: ["active", "joined", "archived"], default: "active" },
    contactedAt: { type: Date }, // o líder falou com ele depois da última visita
  },
  { timestamps: true },
);

visitorSchema.index({ leader: 1, status: 1 });

export type VisitorDoc = InferSchemaType<typeof visitorSchema>;
export const Visitor: Model<VisitorDoc> = models.Visitor ?? model("Visitor", visitorSchema);
