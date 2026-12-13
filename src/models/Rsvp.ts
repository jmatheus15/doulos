import { Schema, model, models, type InferSchemaType, type Model, Types } from "mongoose";

/** "Vou" ou "Não vou" de um discípulo num dia de encontro (ADR 0052). Fora da presença: não conta como encontro. */
const rsvpSchema = new Schema(
  {
    leader: { type: Types.ObjectId, ref: "User", required: true },
    user: { type: Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD do encontro
    going: { type: Boolean, required: true },
  },
  { timestamps: true },
);

rsvpSchema.index({ user: 1, date: 1 }, { unique: true });
rsvpSchema.index({ leader: 1, date: 1 });

export type RsvpDoc = InferSchemaType<typeof rsvpSchema>;
export const Rsvp: Model<RsvpDoc> = models.Rsvp ?? model("Rsvp", rsvpSchema);
