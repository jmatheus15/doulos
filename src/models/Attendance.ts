import { Schema, model, models, type InferSchemaType, type Model, Types } from "mongoose";

/** Presença num encontro do grupo (ADR 0029): um documento por líder e data. */
const attendanceSchema = new Schema(
  {
    leader: { type: Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD do encontro
    present: [{ type: Types.ObjectId, ref: "User" }],
  },
  { timestamps: true },
);

attendanceSchema.index({ leader: 1, date: -1 }, { unique: true });

export type AttendanceDoc = InferSchemaType<typeof attendanceSchema>;
export const Attendance: Model<AttendanceDoc> = models.Attendance ?? model("Attendance", attendanceSchema);
