import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { requireAdmin, requireManager } from "../../middlewares/role.middleware";
import logger from "../../utils/logger";
import { getErrorMessage } from "../../utils/error.utils";
import { TEST_BOOKING_STATUSES, testBookingService, testScheduleSchema } from "./test-booking.service";

/** Procenter: dashboard side of the in-person tests (mounted at /api/test-bookings). */
const router: Router = Router();
router.use((_req, res, next) => { res.set("Cache-Control", "no-store, private"); next(); });

const fail = (res: Response, what: string, error: unknown) => {
  logger.error(`Test bookings: ${what}: ${getErrorMessage(error)}`);
  res.status(500).json({ error: "Não foi possível concluir o pedido" });
};

router.get("/schedule", async (_req: Request, res: Response) => {
  try { res.json({ data: await testBookingService.getSchedule() }); } catch (e) { fail(res, "get schedule", e); }
});

router.put("/schedule", requireAdmin, async (req: Request, res: Response) => {
  const parsed = testScheduleSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Horário inválido", details: parsed.error.flatten().fieldErrors }); return; }
  try {
    const saved = await testBookingService.setSchedule(parsed.data);
    if (!saved) { res.status(400).json({ error: "Configure primeiro os dados da empresa" }); return; }
    logger.info(`Test schedule changed by user ${req.user?.id}`);
    res.json({ data: saved });
  } catch (e) { fail(res, "set schedule", e); }
});

router.get("/slots", async (_req: Request, res: Response) => {
  try { res.json({ data: await testBookingService.listSlots() }); } catch (e) { fail(res, "slots", e); }
});

const rangeSchema = z.object({ from: z.string().datetime({ offset: true }), to: z.string().datetime({ offset: true }) }).partial();
router.get("/", async (req: Request, res: Response) => {
  const parsed = rangeSchema.safeParse(req.query);
  if (!parsed.success || Boolean(parsed.data.from) !== Boolean(parsed.data.to)) { res.status(400).json({ error: "Indique from e to (ISO), ou nenhum" }); return; }
  const { from, to } = parsed.data;
  try { res.json({ data: await testBookingService.list(from ? new Date(from) : undefined, to ? new Date(to) : undefined) }); } catch (e) { fail(res, "list", e); }
});

router.get("/candidate/:id", async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  try { res.json({ data: await testBookingService.forCandidate(id) }); } catch (e) { fail(res, "candidate", e); }
});

const updateSchema = z.object({
  status: z.enum(TEST_BOOKING_STATUSES).optional(),
  slotAt: z.string().datetime({ offset: true }).optional(),
}).refine((b) => b.status || b.slotAt, "Nada para alterar");
router.put("/:id", requireManager, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const parsed = updateSchema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) { res.status(400).json({ error: "Pedido inválido" }); return; }
  try {
    let row = parsed.data.slotAt ? await testBookingService.move(id, parsed.data.slotAt) : null;
    if (parsed.data.status) row = await testBookingService.setStatus(id, parsed.data.status);
    if (!row) { res.status(404).json({ error: "Marcação não encontrada" }); return; }
    res.json({ data: row });
  } catch (e) { fail(res, "update", e); }
});

export default router;
