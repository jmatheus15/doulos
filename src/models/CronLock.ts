import { Schema, model, models, type Model } from "mongoose";

/** Trava de "uma vez por dia" das tarefas do cron (ADR 0053): o _id é "tarefa:YYYY-MM-DD". */
const cronLockSchema = new Schema({ _id: { type: String, required: true } }, { timestamps: true });

export const CronLock: Model<{ _id: string }> = models.CronLock ?? model("CronLock", cronLockSchema);
