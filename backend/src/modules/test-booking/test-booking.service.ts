/**
 * Procenter: in-person tests. The applicant books one at the end of the application form, from
 * the free hours of the next working days. Times are Luanda time (UTC+1, no summer time).
 */
import { and, asc, eq, gte, inArray, lt, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import { candidateTestBookings, candidates, company, db, jobs } from "../../db";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export const DEFAULT_TEST_LOCATION =
  "Procenter — Bairro Cassequel, Av. 21 de Janeiro (em frente ao Banco BIC), Maianga, Luanda";

export const testScheduleSchema = z.object({
  enabled: z.boolean(),
  /** 1 = Monday … 7 = Sunday */
  weekdays: z.array(z.number().int().min(1).max(7)).min(1).max(7),
  /** Start hours, Luanda time */
  hours: z.array(z.number().int().min(6).max(20)).min(1).max(15),
  capacity: z.number().int().min(1).max(100),
  /** How many working days ahead can be booked */
  daysAhead: z.number().int().min(1).max(60),
  /** The first hour that can be booked is at least this far away */
  minNoticeHours: z.number().int().min(0).max(168),
  /** Days with no tests (holidays), YYYY-MM-DD */
  closedDays: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(200),
  location: z.string().trim().min(3).max(300),
});
export type TestSchedule = z.infer<typeof testScheduleSchema>;

export const DEFAULT_TEST_SCHEDULE: TestSchedule = {
  enabled: true,
  weekdays: [1, 2, 3, 4, 5],
  hours: [9, 10, 11, 12, 13, 14, 15, 16],
  capacity: 5,
  daysAhead: 10,
  minNoticeHours: 12,
  closedDays: [],
  location: DEFAULT_TEST_LOCATION,
};

const LUANDA_OFFSET_H = 1;
/** Luanda date + hour → the instant */
const luandaInstant = (y: number, m: number, d: number, h: number) => new Date(Date.UTC(y, m - 1, d, h - LUANDA_OFFSET_H));
/** The Luanda calendar day of an instant */
const luandaDay = (at: Date) => {
  const l = new Date(at.getTime() + LUANDA_OFFSET_H * 3600_000);
  return { y: l.getUTCFullYear(), m: l.getUTCMonth() + 1, d: l.getUTCDate(), wd: ((l.getUTCDay() + 6) % 7) + 1, h: l.getUTCHours() };
};
const ymd = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

const DAY_NAMES = ["segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado", "domingo"];
const MONTH_NAMES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
/** "segunda-feira, 24 de novembro de 2026, às 10:00" */
export function formatTestSlot(at: Date): string {
  const l = luandaDay(at);
  const min = new Date(at.getTime() + LUANDA_OFFSET_H * 3600_000).getUTCMinutes();
  return `${DAY_NAMES[l.wd - 1]}, ${l.d} de ${MONTH_NAMES[l.m - 1]} de ${l.y}, às ${String(l.h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

export const TEST_BOOKING_STATUSES = ["booked", "reschedule", "attended", "missed", "cancelled"] as const;
export type TestBookingStatus = (typeof TEST_BOOKING_STATUSES)[number];

export class TestSlotUnavailableError extends Error {}

export const testBookingService = {
  async getSchedule(): Promise<TestSchedule> {
    const [row] = await db.select({ s: company.testSchedule }).from(company).limit(1);
    const parsed = testScheduleSchema.partial().safeParse(row?.s ?? {});
    return { ...DEFAULT_TEST_SCHEDULE, ...(parsed.success ? parsed.data : {}) };
  },

  async setSchedule(s: TestSchedule) {
    const [row] = await db.select({ id: company.id }).from(company).limit(1);
    if (!row) return null;
    await db.update(company).set({ testSchedule: s, updatedAt: new Date() }).where(eq(company.id, row.id));
    return s;
  },

  /** Every hour that could be booked from now on, ignoring how full it is. */
  candidateSlots(s: TestSchedule, now: Date = new Date()): Date[] {
    const earliest = now.getTime() + s.minNoticeHours * 3600_000;
    const out: Date[] = [];
    const hours = [...new Set(s.hours)].sort((a, b) => a - b);
    let day = luandaDay(now);
    let cursor = luandaInstant(day.y, day.m, day.d, 12);
    let working = 0;
    for (let i = 0; i < 120 && working < s.daysAhead; i++) {
      day = luandaDay(cursor);
      if (s.weekdays.includes(day.wd) && !s.closedDays.includes(ymd(day.y, day.m, day.d))) {
        const today = hours.map((h) => luandaInstant(day.y, day.m, day.d, h)).filter((t) => t.getTime() >= earliest);
        if (today.length) { out.push(...today); working++; }
      }
      cursor = new Date(cursor.getTime() + 24 * 3600_000);
    }
    return out;
  },

  async listSlots(now: Date = new Date()) {
    const s = await this.getSchedule();
    if (!s.enabled) return { enabled: false as const, location: s.location, slots: [] };
    const slots = this.candidateSlots(s, now);
    if (!slots.length) return { enabled: true as const, location: s.location, slots: [] };
    const taken = await db
      .select({ ms: sql<string>`(extract(epoch from ${candidateTestBookings.slotAt}) * 1000)::bigint::text`, n: sql<number>`count(*)::int` })
      .from(candidateTestBookings)
      .where(and(gte(candidateTestBookings.slotAt, slots[0]!), notInArray(candidateTestBookings.status, ["cancelled", "reschedule"])))
      .groupBy(candidateTestBookings.slotAt);
    const used = new Map(taken.map((t) => [Number(t.ms), t.n]));
    return {
      enabled: true as const,
      location: s.location,
      slots: slots.map((at) => ({
        at: at.toISOString(),
        remaining: Math.max(0, s.capacity - (used.get(at.getTime()) ?? 0)),
      })),
    };
  },

  /** Books the hour inside the application's transaction; throws when it is not on offer or full. */
  async book(tx: Tx, candidateId: number, jobId: number, slotIso: string) {
    const s = await this.getSchedule();
    const at = new Date(slotIso);
    if (!s.enabled || isNaN(at.getTime()) || !this.candidateSlots(s).some((t) => t.getTime() === at.getTime())) {
      throw new TestSlotUnavailableError("Esse horário já não está disponível. Escolha outro.");
    }
    // One booking at a time, so two applicants cannot both take the last place.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('procenter-test-slots'))`);
    const [{ n }] = (await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(candidateTestBookings)
      .where(and(eq(candidateTestBookings.slotAt, at), notInArray(candidateTestBookings.status, ["cancelled", "reschedule"])))) as [{ n: number }];
    if (n >= s.capacity) throw new TestSlotUnavailableError("Esse horário acabou de ficar cheio. Escolha outro.");
    await tx.insert(candidateTestBookings).values({ candidateId, jobId, slotAt: at });
    return at;
  },

  async forCandidate(candidateId: number) {
    const [b] = await db.select().from(candidateTestBookings).where(eq(candidateTestBookings.candidateId, candidateId)).limit(1);
    return b ?? null;
  },

  /** Bookings between two instants (or all of them), with who and for which job. */
  async list(from?: Date, to?: Date) {
    return db
      .select({
        id: candidateTestBookings.id,
        slotAt: candidateTestBookings.slotAt,
        status: candidateTestBookings.status,
        rescheduleEmailAt: candidateTestBookings.rescheduleEmailAt,
        bookedAt: candidateTestBookings.createdAt,
        candidateId: candidates.id,
        candidateStatus: candidates.status,
        firstName: candidates.firstName,
        lastName: candidates.lastName,
        email: candidates.email,
        phone: candidates.phone,
        jobId: jobs.id,
        jobTitle: jobs.title,
      })
      .from(candidateTestBookings)
      .innerJoin(candidates, eq(candidates.id, candidateTestBookings.candidateId))
      .innerJoin(jobs, eq(jobs.id, candidateTestBookings.jobId))
      .where(from && to ? and(gte(candidateTestBookings.slotAt, from), lt(candidateTestBookings.slotAt, to)) : undefined)
      .orderBy(asc(candidateTestBookings.slotAt), asc(candidates.firstName));
  },

  async setStatus(id: number, status: TestBookingStatus) {
    const [row] = await db
      .update(candidateTestBookings)
      .set({ status, updatedAt: new Date() })
      .where(eq(candidateTestBookings.id, id))
      .returning();
    return row ?? null;
  },

  /** A recruiter moves a booking to another hour; capacity is not enforced for staff. */
  async move(id: number, slotIso: string) {
    const at = new Date(slotIso);
    if (isNaN(at.getTime())) return null;
    const [row] = await db
      .update(candidateTestBookings)
      .set({ slotAt: at, status: "booked", updatedAt: new Date() })
      .where(eq(candidateTestBookings.id, id))
      .returning();
    return row ?? null;
  },

  async forCandidates(ids: number[]) {
    if (!ids.length) return [];
    return db.select().from(candidateTestBookings).where(inArray(candidateTestBookings.candidateId, ids));
  },
};
