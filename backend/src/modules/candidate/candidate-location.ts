/**
 * Procenter: where applicants live, from the answers to the location questions of the form
 * ("País", "Província / Estado", "Município", "Bairro onde reside", and the older free-text
 * "Onde reside atualmente? (bairro e município…)"). Used to filter the candidate list.
 */
import { sql, type SQL } from "drizzle-orm";
import { db } from "../../db";
import { candidates } from "../../db/schema";

const PROVINCE_Q = "^Prov[ií]ncia";
const MUNICIPALITY_Q = "^Munic[ií]pio";
/** The bairro question, and the old free-text one that asks for bairro and município together */
const BAIRRO_Q = "^(Bairro|Onde reside)";

const ACCENTED = "áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ";
const PLAIN = "aaaaaeeeeiiiiooooouuuucaaaaaeeeeiiiiooooouuuuc";
/** Lower case, no accents, single spaces, so "Kilamba  Kiaxi" = "kilamba kiaxi" and "Maiánga" = "maianga" */
const norm = (e: SQL) => sql`regexp_replace(lower(translate(trim(${e}), ${ACCENTED}, ${PLAIN})), '\\s+', ' ', 'g')`;
const normText = (v: string) =>
  v.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");

function answered(titleRe: string, match: SQL) {
  return sql`exists (
    select 1 from candidate_custom_answers loc_a
    join job_custom_questions loc_q on loc_q.id = loc_a.question_id
    where loc_a.candidate_id = ${candidates.id} and loc_q.title ~* ${titleRe} and ${match}
  )`;
}

export interface LocationFilters {
  province?: string | undefined;
  /** One or more municípios (any of them) */
  municipalities?: string[] | undefined;
  /** Text searched for inside the bairro answers */
  bairro?: string | undefined;
}

export function locationConditions(f: LocationFilters): SQL[] {
  const out: SQL[] = [];
  if (f.province) out.push(answered(PROVINCE_Q, sql`${norm(sql`loc_a.answer_text`)} = ${normText(f.province)}`));
  if (f.municipalities?.length) {
    const list = f.municipalities.map(normText);
    out.push(answered(MUNICIPALITY_Q, sql`${norm(sql`loc_a.answer_text`)} in (${sql.join(list.map((m) => sql`${m}`), sql`, `)})`));
  }
  if (f.bairro?.trim()) {
    const pattern = `%${normText(f.bairro).replace(/[\\%_]/g, "\\$&")}%`;
    out.push(answered(BAIRRO_Q, sql`${norm(sql`loc_a.answer_text`)} like ${pattern}`));
  }
  return out;
}

const cleanList = (raw: unknown, max: number) =>
  (Array.isArray(raw) ? raw : raw === undefined ? [] : [raw])
    .flatMap((v) => String(v).split("|"))
    .map((v) => v.trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, max);

/** ?province=Luanda&municipality=Maianga|Ingombota&bairro=Cassequel */
export function parseLocationFilters(q: Record<string, unknown>): LocationFilters {
  const province = cleanList(q.province, 1)[0];
  const municipalities = cleanList(q.municipality, 40);
  const bairro = cleanList(q.bairro, 1)[0];
  return {
    province: province || undefined,
    municipalities: municipalities.length ? municipalities : undefined,
    bairro: bairro || undefined,
  };
}

export interface LocationOptions {
  provinces: { name: string; count: number; municipalities: { name: string; count: number }[] }[];
  /** Answers to the "Bairro onde reside" question, most common first */
  bairros: { name: string; count: number }[];
}

/** The provinces, municípios and bairros applicants gave, with how many applicants each. */
export async function locationOptions(jobId?: number): Promise<LocationOptions> {
  const jobCond = jobId ? sql`and c.job_id = ${jobId}` : sql``;
  const pick = (re: string) => sql`(
    select a.answer_text from candidate_custom_answers a join job_custom_questions q on q.id = a.question_id
    where a.candidate_id = c.id and q.title ~* ${re} and trim(coalesce(a.answer_text, '')) <> '' limit 1)`;
  // Grouped without accents/case, shown as the spelling most applicants used.
  const pairs = await db.execute<{ province: string | null; municipality: string | null; n: number }>(sql`
    with loc as (
      select ${pick(PROVINCE_Q)} as p, ${pick(MUNICIPALITY_Q)} as m from candidates c where true ${jobCond}
    ), keyed as (
      select ${norm(sql`p`)} as pk, ${norm(sql`m`)} as mk, trim(p) as p, trim(m) as m from loc
    )
    select (select mode() within group (order by k2.p) from keyed k2 where k2.pk = k.pk) as province,
           (select mode() within group (order by k3.m) from keyed k3 where k3.mk = k.mk) as municipality,
           count(*)::int as n
    from keyed k where k.pk is not null
    group by k.pk, k.mk
  `);
  const bairros = await db.execute<{ name: string; n: number }>(sql`
    select mode() within group (order by trim(a.answer_text)) as name, count(distinct c.id)::int as n
    from candidates c
    join candidate_custom_answers a on a.candidate_id = c.id
    join job_custom_questions q on q.id = a.question_id
    where q.title ~* '^Bairro' and trim(coalesce(a.answer_text, '')) <> '' ${jobCond}
    group by ${norm(sql`a.answer_text`)} order by 2 desc, 1 limit 300
  `);
  const byProvince = new Map<string, { count: number; muns: Map<string, number> }>();
  for (const r of pairs.rows) {
    if (!r.province) continue;
    const p = byProvince.get(r.province) ?? { count: 0, muns: new Map<string, number>() };
    p.count += r.n;
    if (r.municipality) p.muns.set(r.municipality, (p.muns.get(r.municipality) ?? 0) + r.n);
    byProvince.set(r.province, p);
  }
  return {
    provinces: [...byProvince.entries()]
      .sort((a, b) => b[1].count - a[1].count)
      .map(([name, p]) => ({
        name,
        count: p.count,
        municipalities: [...p.muns.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([m, count]) => ({ name: m, count })),
      })),
    bairros: bairros.rows.map((r) => ({ name: r.name, count: r.n })),
  };
}
