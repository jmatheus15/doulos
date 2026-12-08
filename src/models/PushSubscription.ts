import { Schema, model, models, type InferSchemaType, type Model, Types } from "mongoose";

/** Um aparelho/navegador que aceitou receber lembretes (ADR 0019). Um usuário pode ter vários. */
const pushSubscriptionSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: "User", required: true, index: true },
    endpoint: { type: String, required: true, unique: true },
    keys: {
      p256dh: { type: String, required: true },
      auth: { type: String, required: true },
    },
  },
  { timestamps: true },
);

export type PushSubscriptionDoc = InferSchemaType<typeof pushSubscriptionSchema>;
export const PushSubscription: Model<PushSubscriptionDoc> = models.PushSubscription ?? model("PushSubscription", pushSubscriptionSchema);
