import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Erro inesperado em produção, agrupado pela "impressão digital" (mensagem + onde) (ADR 0035). */
const errorLogSchema = new Schema({
  fingerprint: { type: String, required: true, unique: true },
  source: { type: String, enum: ["server", "client"], required: true },
  where: { type: String, required: true }, // rota ou caminho, sem a query (pode ter token)
  message: { type: String, required: true },
  count: { type: Number, default: 1 },
  firstSeen: { type: Date, required: true },
  lastSeen: { type: Date, required: true },
  alertedAt: { type: Date, default: null },
});

errorLogSchema.index({ lastSeen: 1 }, { expireAfterSeconds: 30 * 86_400 }); // some 30 dias depois da última vez

export type ErrorLogDoc = InferSchemaType<typeof errorLogSchema>;
export const ErrorLog: Model<ErrorLogDoc> = models.ErrorLog ?? model("ErrorLog", errorLogSchema);
