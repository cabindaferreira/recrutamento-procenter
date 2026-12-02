import { integer, pgTable, serial, timestamp, varchar, index } from "drizzle-orm/pg-core";
import { candidates } from "./candidates";
import { jobs } from "./jobs";

/** Procenter: the in-person test each applicant books at the end of the application form. */
export const candidateTestBookings = pgTable(
  "candidate_test_bookings",
  {
    id: serial("id").primaryKey(),
    candidateId: integer("candidate_id").notNull().unique().references(() => candidates.id, { onDelete: "cascade" }),
    jobId: integer("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
    slotAt: timestamp("slot_at", { withTimezone: true }).notNull(),
    // booked | reschedule (a aguardar nova data) | attended | missed | cancelled
    status: varchar("status", { length: 16 }).notNull().default("booked"),
    /** When the "your test will be rescheduled" email went out */
    rescheduleEmailAt: timestamp("reschedule_email_at", { withTimezone: true }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("candidate_test_bookings_slot_idx").on(t.slotAt)],
);
