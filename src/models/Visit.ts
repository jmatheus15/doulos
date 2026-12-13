import { Schema, model, models, type InferSchemaType, type Model, Types } from "mongoose";

/** Visita do líder à casa de um discípulo (ADR 0050). Data futura é agenda; hoje ou antes, visita feita. */
const visitSchema = new Schema(
  {
    leader: { type: Types.ObjectId, ref: "User", required: true },
    disciple: { type: Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    time: { type: String, default: "" }, // HH:MM ou ""
    note: { type: String, default: "" }, // privada do líder, como as anotações
  },
  { timestamps: true },
);

visitSchema.index({ leader: 1, date: -1 });

export type VisitDoc = InferSchemaType<typeof visitSchema>;
export const Visit: Model<VisitDoc> = models.Visit ?? model("Visit", visitSchema);
