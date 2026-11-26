import { Schema, model, models, type InferSchemaType, type Model, Types } from "mongoose";

const devotionalSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    passage: { type: String, default: "" },
    reflection: { type: String, required: true },
  },
  { timestamps: true },
);

// Um devocional por dia por discípulo.
devotionalSchema.index({ user: 1, date: -1 }, { unique: true });

export type DevotionalDoc = InferSchemaType<typeof devotionalSchema>;
export const Devotional: Model<DevotionalDoc> =
  models.Devotional ?? model("Devotional", devotionalSchema);
