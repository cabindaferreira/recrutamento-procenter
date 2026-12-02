import { formatTestSlot, testBookingService } from "../../modules/test-booking/test-booking.service";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "../../db";
import {
  candidateCustomAnswerSelections,
  candidateCustomAnswers,
  jobCustomQuestionOptions,
  jobCustomQuestions,
  jobs,
} from "../../db/schema";
import type { Candidate } from "../../db/schema/candidates";
import logger from "../../utils/logger";
import { getCompanyName } from "./candidate-mailer";
import {
  emailButton,
  emailDetailRow,
  emailDetails,
  emailParagraph,
  escapeHtml,
  renderEmailLayout,
} from "./email-layout";
import { mailService } from "./mail.service";
import { r2Service } from "./r2.service";

/** Every question of the job with what this candidate answered, in the form's order. */
async function formAnswersHtml(candidateId: number, jobId: number): Promise<string> {
  const questions = await db
    .select()
    .from(jobCustomQuestions)
    .where(eq(jobCustomQuestions.jobId, jobId))
    .orderBy(asc(jobCustomQuestions.position));
  if (questions.length === 0) return "";

  const [texts, picks] = await Promise.all([
    db.select().from(candidateCustomAnswers).where(eq(candidateCustomAnswers.candidateId, candidateId)),
    db.select().from(candidateCustomAnswerSelections).where(eq(candidateCustomAnswerSelections.candidateId, candidateId)),
  ]);
  const optionIds = picks.map((p) => p.optionId);
  const options = optionIds.length
    ? await db.select().from(jobCustomQuestionOptions).where(inArray(jobCustomQuestionOptions.id, optionIds))
    : [];
  const optionLabel = new Map(options.map((o) => [o.id, o.label]));

  const rows = questions.map((q) => {
    const text = texts.find((t) => t.questionId === q.id)?.answerText?.trim();
    const chosen = picks
      .filter((p) => p.questionId === q.id)
      .map((p) => optionLabel.get(p.optionId))
      .filter((l): l is string => Boolean(l));
    let answer: string;
    if (text && /^https?:\/\/\S+$/i.test(text)) {
      const safe = escapeHtml(text);
      answer = `<a href="${safe}" style="color:#f91b28;font-weight:600;word-break:break-all">${safe}</a>`;
    } else if (text) {
      answer = escapeHtml(text).replace(/\n/g, "<br>");
    } else if (chosen.length) {
      answer = chosen.map(escapeHtml).join("<br>");
    } else {
      answer = '<span style="color:#9ca3af">Sem resposta</span>';
    }
    return (
      '<div style="padding:12px 0;border-top:1px solid #e5e7eb">' +
      `<div style="font-size:13px;line-height:1.4;color:#6b7280;margin-bottom:4px">${escapeHtml(q.title)}</div>` +
      `<div style="font-size:14px;line-height:1.5;color:#111827">${answer}</div>` +
      "</div>"
    );
  });
  return (
    '<h2 style="margin:28px 0 4px;font-size:16px;font-weight:700;color:#111827">Respostas do formulário</h2>' +
    rows.join("")
  );
}

/**
 * Tells the recruitment inbox (RECRUITMENT_EMAIL, comma-separated for several) about a new
 * application, with the CV attached. Off when RECRUITMENT_EMAIL is empty. Never throws.
 */
export async function sendRecruiterApplicationEmail(candidate: Candidate, jobId: number) {
  const to = process.env.RECRUITMENT_EMAIL?.trim();
  if (!to) return;
  try {
    const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1);
    const jobTitle = job?.title ?? `Vaga #${jobId}`;
    const fullName = `${candidate.firstName} ${candidate.lastName}`.trim();

    const resume = candidate.resumeKey ? await r2Service.getResume(candidate.resumeKey) : null;
    const safeName = fullName.replace(/[^\p{L}\p{N} _-]/gu, "").trim().replace(/\s+/g, "_") || "candidato";

    const booking = await testBookingService.forCandidate(candidate.id);
    const panelUrl = `${(process.env.FRONTEND_URL ?? "").replace(/\/$/, "")}/candidates/${candidate.id}`;
    const html = renderEmailLayout({
      companyName: await getCompanyName(),
      subtitle: jobTitle,
      heading: `Nova candidatura: ${fullName}`,
      bodyHtml: [
        emailParagraph(
          resume
            ? "Recebemos uma nova candidatura. O CV segue em anexo."
            : "Recebemos uma nova candidatura (sem CV anexado).",
        ),
        emailDetails([
          emailDetailRow("Nome", escapeHtml(fullName)),
          emailDetailRow("Email", escapeHtml(candidate.email)),
          emailDetailRow("Telefone", escapeHtml(candidate.phone ?? "-")),
          emailDetailRow("Vaga", escapeHtml(jobTitle)),
          emailDetailRow("Teste presencial", booking ? escapeHtml(formatTestSlot(new Date(booking.slotAt))) : "-"),
        ]),
        emailButton(panelUrl, "Ver no painel"),
        await formAnswersHtml(candidate.id, jobId),
      ].join(""),
    });

    await mailService.sendEmail({
      to,
      subject: `Nova candidatura: ${fullName} - ${jobTitle}`,
      html,
      replyTo: candidate.email,
      ...(resume
        ? { attachments: [{ filename: `CV_${safeName}.pdf`, content: resume, contentType: "application/pdf" }] }
        : {}),
    });
  } catch (err) {
    logger.error("Failed to send recruiter application email:", err);
  }
}
