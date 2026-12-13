import { Schema, model, models, type InferSchemaType, type Model, Types } from "mongoose";

/** Lição da trilha concluída por um discípulo, com a resposta à pergunta (ADR 0028). */
const lessonProgressSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: "User", required: true },
    lesson: { type: String, required: true }, // slug em src/lib/trail.ts
    answer: { type: String, required: true },
    completedAt: { type: Date, required: true },
    leaderSeen: { type: Boolean, default: false }, // saiu da caixa "Para responder" do líder (ADR 0041)
  },
  { timestamps: true },
);

lessonProgressSchema.index({ user: 1, lesson: 1 }, { unique: true });

export type LessonProgressDoc = InferSchemaType<typeof lessonProgressSchema>;
export const LessonProgress: Model<LessonProgressDoc> = models.LessonProgress ?? model("LessonProgress", lessonProgressSchema);
