import { z } from "zod";

export * from "./util/slug.js";
export * from "./queues.js";

// CSV parser is NOT re-exported from this entry — it pulls in `csv-parse`, which Vite
// can't resolve through workspace-linked deps. Import from "@tagg/shared/csv" instead
// (only api and worker need it; web doesn't).

// Shared Zod schemas between API and web. Keeps validation rules in lockstep.

export const userPublicSchema = z.object({
  id: z.string().uuid(),
  username: z.string(),
  email: z.string().email(),
  displayName: z.string().nullable(),
  isAdmin: z.boolean(),
});
export type UserPublic = z.infer<typeof userPublicSchema>;

export const attendanceStatus = z.enum([
  "interested",
  "attending",
  "attended",
  "missed",
  "cancelled",
]);
export type AttendanceStatus = z.infer<typeof attendanceStatus>;
