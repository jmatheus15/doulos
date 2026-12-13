import { Schema, model, models, type InferSchemaType, type Model, Types } from "mongoose";

/** Anotação privada do líder sobre um discípulo (ADR 0021). Só o líder que escreveu lê. */
const noteSchema = new Schema(
  {
    leader: { type: Types.ObjectId, ref: "User", required: true },
    disciple: { type: Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true },
    followUpOn: { type: String }, // YYYY-MM-DD: "voltar a falar" nesse dia (ADR 0043)
    doneAt: { type: Date }, // o próximo passo foi feito
  },
  { timestamps: true },
);

noteSchema.index({ leader: 1, disciple: 1, createdAt: -1 });

export type NoteDoc = InferSchemaType<typeof noteSchema>;
export const Note: Model<NoteDoc> = models.Note ?? model("Note", noteSchema);
