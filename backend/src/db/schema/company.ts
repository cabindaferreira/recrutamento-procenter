import {
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/pg-core";

export const company = pgTable("company", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  website: varchar("website", { length: 500 }),
  phone: varchar("phone", { length: 50 }),
  address: text("address"),
  description: text("description"),
  logoUrl: varchar("logo_url", { length: 1000 }),
  // IANA name, such as "Asia/Colombo". Dates and times in emails are written in this zone.
  timeZone: varchar("time_zone", { length: 64 }).notNull().default("UTC"),
  // Procenter: look of the public application form (classic | cards | steps | conversation | sidebar)
  applicationFormStyle: varchar("application_form_style", { length: 32 }).notNull().default("classic"),
  /** Procenter: days, hours and places of the in-person tests (null = defaults, see test-booking.service.ts) */
  testSchedule: jsonb("test_schedule"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const departments = pgTable(
  "departments",
  {
    id: serial("id").primaryKey(),
    companyId: integer("company_id")
      .notNull()
      .references(() => company.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [unique().on(t.companyId, t.name)],
);

export type Company = typeof company.$inferSelect;
export type NewCompany = typeof company.$inferInsert;

export type Department = typeof departments.$inferSelect;
export type NewDepartment = typeof departments.$inferInsert;
