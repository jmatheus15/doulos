import { Schema, model, models, type InferSchemaType, type Model, Types } from "mongoose";

/**
 * Lição da trilha adaptada pelo líder (ADR 0033). Com o slug de uma lição original, substitui o conteúdo dela
 * no grupo; com custom: true, é uma lição nova, no fim da etapa escolhida.
 */
const trailLessonSchema = new Schema(
  {
    leader: { type: Types.ObjectId, ref: "User", required: true },
    slug: { type: String, required: true },
    stage: { type: String, required: true }, // id da etapa em src/lib/trail.ts
    custom: { type: Boolean, default: false },
    title: { type: String, required: true },
    passage: { type: String, default: "" },
    text: { type: [String], required: true },
    question: { type: String, required: true },
  },
  { timestamps: true },
);

trailLessonSchema.index({ leader: 1, slug: 1 }, { unique: true });

export type TrailLessonDoc = InferSchemaType<typeof trailLessonSchema>;
export const TrailLesson: Model<TrailLessonDoc> = models.TrailLesson ?? model("TrailLesson", trailLessonSchema);
