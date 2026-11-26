import { Schema, model, models, type InferSchemaType, type Model, Types } from "mongoose";

const prayerSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: "User", required: true, index: true },
    text: { type: String, required: true },
    answered: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export type PrayerDoc = InferSchemaType<typeof prayerSchema>;
export const Prayer: Model<PrayerDoc> = models.Prayer ?? model("Prayer", prayerSchema);
