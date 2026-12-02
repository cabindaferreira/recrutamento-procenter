import type { Metadata } from "next";
import { CareersHeader, CareersInfo, CareersJobsList, pageWidth } from "./_components/careers-jobs-list";
import { getCompanyInfo, getPublicJob, getPublishedJobs } from "./_lib/careers-api";
import { jobSummary } from "./_lib/careers-utils";
import { careersMetadata } from "./_lib/job-seo";

export async function generateMetadata(): Promise<Metadata> {
  return careersMetadata(await getCompanyInfo());
}

export default async function CareersIndexPage() {
  const [rows, company] = await Promise.all([
    getPublishedJobs(),
    getCompanyInfo(),
  ]);
  // Procenter (Proposta 3 cards): a short summary of each job, from its description
  const jobs = await Promise.all(
    rows.map(async (row) => {
      const detail = await getPublicJob(row.id).catch(() => null);
      return { ...row, summary: jobSummary(detail?.description ?? null) };
    }),
  );
  const brand = company
    ? {
        name: company.name,
        logoUrl: company.logoUrl,
        description: company.description,
        website: company.website,
      }
    : null;

  return (
    <div className="min-h-screen bg-white transition-colors duration-300 dark:bg-neutral-950">
      {jobs.length === 0 ? (
        <>
          <CareersHeader brand={brand} />
          <div className={`${pageWidth} py-16 text-center`}>
            <p className="text-[15px] font-semibold text-slate-900 dark:text-neutral-100">
              De momento não há vagas abertas
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">
              As novas vagas são publicadas aqui assim que abrem. Volte a visitar-nos em breve.
            </p>
          </div>
        </>
      ) : (
        <CareersJobsList jobs={jobs} brand={brand} />
      )}
      <CareersInfo />
    </div>
  );
}
