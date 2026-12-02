import { extractCvTextWithTimeout } from "../candidate/cv-text/extract-with-timeout";
import { autofillFromCvText, type CvAutofill } from "../candidate/cv-autofill";
import { Request, Response } from "express";
import { r2Service } from "../../shared/services/r2.service";
import { resumeUploadService } from "./resume-upload.service";
import { db } from "../../db";
import { company } from "../../db/schema";
import { eq } from "drizzle-orm";
import logger from "../../utils/logger";

export const uploadLogo = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "No file provided" });
      return;
    }

    const publicUrl = await r2Service.uploadLogo(req.file);

    const companyId = req.query.companyId ? parseInt(req.query.companyId as string) : null;

    if (companyId) {
      await db.update(company)
        .set({ logoUrl: publicUrl, updatedAt: new Date() })
        .where(eq(company.id, companyId));
    } else {
      const [firstCompany] = await db.select().from(company).limit(1);
      if (firstCompany) {
        await db.update(company)
          .set({ logoUrl: publicUrl, updatedAt: new Date() })
          .where(eq(company.id, firstCompany.id));
      }
    }

    res.status(200).json({
      data: {
        url: publicUrl,
        filename: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
      }
    });
  } catch (error) {
    logger.error("Upload error:" + error);
    res.status(500).json({ error: "Failed to upload file to storage" });
  }
};

/**
 * A CV uploaded from the careers page, before the application is sent. The uploader is anonymous,
 * so they get back a one-time upload id, which the apply request then names, and never a URL or
 * the file's key: the file is in the private bucket and cannot be opened from outside.
 */
export const uploadPublicResume = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "No file provided" });
      return;
    }

    const key = await r2Service.uploadResume(req.file);
    const uploadId = await resumeUploadService.create(key).catch(async (error) => {
      await r2Service.deleteResume(key).catch(() => undefined);
      throw error;
    });

    // Procenter: read the CV now, so the form can fill itself in. Never blocks the upload.
    let cvRead: "ok" | "empty" | "failed" = "failed";
    let autofill: CvAutofill | null = null;
    try {
      const cv = await extractCvTextWithTimeout(req.file.buffer, 15_000);
      if (cv.status === "done" && cv.text) { autofill = autofillFromCvText(cv.text); cvRead = "ok"; }
      else cvRead = "empty";
    } catch (error) {
      logger.warn(`CV autofill failed for upload ${uploadId}: ${error instanceof Error ? error.message : String(error)}`);
    }

    res.status(200).json({
      data: {
        cvRead,
        autofill,
        uploadId,
        filename: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
      }
    });
  } catch (error) {
    logger.error("Upload error:" + error);
    res.status(500).json({ error: "Failed to upload file to storage" });
  }
};
