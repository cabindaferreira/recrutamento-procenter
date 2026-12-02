/**
 * Procenter: fills in the application form from the text of the CV, with plain rules (no AI).
 * Everything is a suggestion: the form shows it to the candidate, who can correct it, and the
 * recruiter is told the data is checked at the test. A field is left out when the CV does not
 * say it clearly, so the form asks for it instead.
 */
import { AO_GEO } from "./geo-ao";

export type EducationGuess = "secondary" | "in_progress" | "bachelor" | "master" | "doctorate";
export type MaritalGuess = "single" | "married" | "partner" | "divorced" | "widowed";

export interface CvAutofill {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  age?: number;
  maritalStatus?: MaritalGuess;
  /** Where the candidate lives now. Never the place of birth. */
  residence?: { country?: string; province?: string; municipality?: string; text?: string };
  education?: EducationGuess;
}

const strip = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const MONTHS: Record<string, number> = {
  janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6, julho: 7, agosto: 8,
  setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
};

function titleCase(word: string): string {
  const lower = word.toLocaleLowerCase("pt");
  if (/^(da|de|do|das|dos|e)$/.test(lower)) return lower;
  return lower.charAt(0).toLocaleUpperCase("pt") + lower.slice(1);
}

const NOT_A_NAME = /curr[ií]cul|vitae|\bcv\b|resum|perfil|dados|pessoa|contact|informa|objectiv|objetiv|experi|forma[cç]|habilita|compet|endere|morada|telefone|email|e-mail|nacionalidade|angola|luanda|candidat|profissional|t[eé]cnic|engenh|gestor|assistente|licenciad|estudante|motorista|vaga|carta|apresenta|sobre|refer|idiomas|l[ií]nguas|skills|portf[oó]lio|aptid|qualifica|biografia|projecto|projeto/i;

const NAME_STOP = /universidade|faculdade|instituto|escola|col[eé]gio|curso|ensino|administra|planej|planeam|mapas|bases|gest[aã]o|contabil|inform[aá]tic|rua\b|bairro|avenida|cidade|prov[ií]ncia|munic[ií]pio|rep[uú]blica|minist[eé]rio|empresa|\blda\b|banco|centro|sistemas|microsoft|excel|office|conhecimento|ingl[eê]s|portugu[eê]s|franc[eê]s|l[ií]ngua|n[ií]vel|\bdata\b|cargo|fun[cç][aã]o|per[ií]odo|activid|atividad|responsabil|principa|sector|setor|filho|filha|enga?\b|eng\.|dr\.|sr\.|sra\./i;

function guessName(lines: string[], email?: string): { firstName: string; lastName: string } | undefined {
  const local = strip((email ?? "").split("@")[0] ?? "").replace(/[^a-z]/g, "");
  let full: string | undefined;
  for (const line of lines.slice(0, 60)) {
    const m = /^\s*[-•]?\s*nome(\s+completo)?\s*[:\-–]\s*(.+)$/i.exec(line);
    if (m && !NOT_A_NAME.test(m[2]!) && !NAME_STOP.test(m[2]!)) { full = m[2]!.trim(); break; }
  }
  if (!full) {
    let best = -1;
    lines.slice(0, 15).forEach((raw, i) => {
      const line = raw.replace(/\s+/g, " ").trim();
      const words = line.split(" ");
      if (words.length < 2 || words.length > 6) return;
      if (NOT_A_NAME.test(line) || NAME_STOP.test(line)) return;
      if (!words.every((w) => /^[\p{Lu}][\p{L}'’-]*$/u.test(w) || /^(da|de|do|das|dos|e)$/i.test(w))) return;
      // a word of the name in the email ("cecividal1998" → Vidal) makes it far more likely
      const inEmail = words.filter((w) => w.length >= 3 && local.includes(strip(w))).length;
      const score = inEmail * 3 + (i < 3 ? 2 : 0);
      if (score > best && (inEmail > 0 || i < 3)) { best = score; full = line; }
    });
  }
  if (!full) return undefined;
  const words = full.replace(/[^\p{L}\s'’-]/gu, " ").split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 7) return undefined;
  const parts = words.map(titleCase);
  return { firstName: parts[0]!, lastName: parts.slice(1).join(" ") };
}

const PROCENTER_EMAIL = /@procenter\./i;
function guessEmail(text: string): string | undefined {
  for (const m of text.matchAll(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi)) {
    if (PROCENTER_EMAIL.test(m[0])) continue;
    let e = m[0].toLowerCase().replace(/^e-?mail[-:.]?/, "");
    // text glued to the address by the PDF ("gmail.comevaristov", "gmail.come")
    const known = /@(gmail|hotmail|outlook|yahoo|live|icloud)\.(com|co\.ao|pt|com\.br)/.exec(e);
    if (known) e = e.slice(0, known.index + known[0].length);
    return e;
  }
  return undefined;
}

function guessPhone(text: string): string | undefined {
  // Angola first: 9XX XXX XXX, with or without +244 / 00244
  const ao = /(?:(?:\+|00)\s?244[\s.-]*)?(?<![\d])(9\d{2})[\s.-]?(\d{3})[\s.-]?(\d{3})(?![\d])/.exec(text);
  if (ao) return `+244 ${ao[1]} ${ao[2]} ${ao[3]}`;
  const intl = /(?:\+|00)(\d{2,3})[\s.-]?(\d[\d\s.-]{7,13}\d)/.exec(text);
  if (intl) return `+${intl[1]} ${intl[2]!.replace(/[^\d]/g, "").replace(/(\d{3})(?=\d)/g, "$1 ")}`;
  return undefined;
}

function ageFrom(y: number, mo: number, d: number, today: Date): number | undefined {
  if (y < 1940 || mo < 1 || mo > 12 || d < 1 || d > 31) return undefined;
  let age = today.getFullYear() - y;
  if (today.getMonth() + 1 < mo || (today.getMonth() + 1 === mo && today.getDate() < d)) age--;
  return age >= 16 && age <= 80 ? age : undefined;
}

function guessAge(lines: string[], today: Date): number | undefined {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const direct = /\bidade\s*[:\-–]?\s*(\d{2})\b/i.exec(line) ?? /\b(\d{2})\s+anos\s+de\s+idade\b/i.exec(line);
    if (direct) {
      const a = +direct[1]!;
      if (a >= 16 && a <= 80) return a;
    }
    if (!/nascimento|nascid[oa]|nasceu|\bd\.\s?n\.?/i.test(line)) continue;
    // the date is on the same line, after the label, or on the next one
    const after = line.replace(/^.*?(nascimento|nascid[oa]|nasceu|d\.\s?n\.?)/i, "");
    for (const chunk of [after, lines[i + 1] ?? ""]) {
      const num = /\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})\b/.exec(chunk);
      if (num) return ageFrom(+num[3]!, +num[2]!, +num[1]!, today);
      const iso = /\b(\d{4})[\/.-](\d{1,2})[\/.-](\d{1,2})\b/.exec(chunk);
      if (iso) return ageFrom(+iso[1]!, +iso[2]!, +iso[3]!, today);
      const words = /\b(\d{1,2})\s*(?:de\s+)?([a-zç]+)\s*(?:de\s+)?(\d{4})\b/i.exec(strip(chunk));
      if (words && MONTHS[words[2]!]) return ageFrom(+words[3]!, MONTHS[words[2]!]!, +words[1]!, today);
    }
  }
  return undefined;
}

function guessMarital(lines: string[]): MaritalGuess | undefined {
  for (let i = 0; i < lines.length; i++) {
    if (!/estado\s+civil/i.test(lines[i]!)) continue;
    const v = strip(lines[i]!.replace(/^.*estado\s+civil/i, "") + " " + (lines[i + 1] ?? ""));
    if (/uniao|facto/.test(v)) return "partner";
    if (/solteir/.test(v)) return "single";
    if (/casad/.test(v)) return "married";
    if (/divorciad|separad/.test(v)) return "divorced";
    if (/viuv/.test(v)) return "widowed";
  }
  return undefined;
}

// Municipality names, longest first, so "Kilamba Kiaxi" wins over "Kilamba".
const MUNICIPALITIES = AO_GEO.flatMap((p) => p.items.map((m) => ({ province: p.name, name: m, key: strip(m) })))
  .sort((a, b) => b.key.length - a.key.length);
const PROVINCES = AO_GEO.map((p) => ({ name: p.name, key: strip(p.name) })).sort((a, b) => b.key.length - a.key.length);
const wordRe = (key: string) => new RegExp(`(^|[^a-z])${esc(key)}([^a-z]|$)`);

const RESIDENCE_LABEL = /\b(morada|resid[eê]ncia|residente|reside|endere[cç]o|localiza[cç][aã]o|bairro)\b/i;
const NOT_RESIDENCE = /naturalidade|natural\s+de|nascimento|nascid|e-?mail|electr[oó]nico|eletr[oó]nico|web|linkedin/i;

function guessResidence(lines: string[]): CvAutofill["residence"] {
  let found: string | undefined;
  for (let i = 0; i < lines.length && !found; i++) {
    const line = lines[i]!;
    if (!RESIDENCE_LABEL.test(line) || NOT_RESIDENCE.test(line)) continue;
    let value = line.replace(/^.*?\b(morada|resid[eê]ncia(\s+a(c)?tual)?|residente(\s+(em|no|na))?|reside(\s+(em|no|na))?|endere[cç]o|localiza[cç][aã]o)\b\s*(\(s\))?\s*[:\-–]?\s*/i, "").trim();
    // the label alone on its line: the address is on the next one
    if (value.length < 3 && lines[i + 1] && !NOT_RESIDENCE.test(lines[i + 1]!)) value = lines[i + 1]!.trim();
    if (value.length >= 3) found = value.replace(/\s*[•|].*$/, "").replace(/[;.]+$/, "").trim().slice(0, 150);
  }
  if (!found) return undefined;
  found = found.replace(/(morada|resid[eê]ncia|endere[cç]o|localiza[cç][aã]o)\s*:\s*/gi, "").replace(/^[\d\s+()-]{7,}/, "").trim();
  // a sentence glued to the address by the PDF: keep only the place
  const glued = found.length > 80 || /\b(que|para|assegurando|comprovada|desempenho|dados)\b|[a-z]\.[A-Z]/.test(found);
  if (glued) found = found.slice(-40);
  const key = strip(found);
  const mun = MUNICIPALITIES.find((m) => wordRe(m.key).test(key));
  if (mun) return { country: "Angola", province: mun.province, municipality: mun.name, text: glued ? `${mun.name}, ${mun.province}` : found };
  if (glued) return undefined;
  const prov = PROVINCES.find((p) => wordRe(p.key).test(key));
  if (prov) return { country: "Angola", province: prov.name, text: found };
  // no known place: keep it only when it reads like an address (not the next heading, a phone…)
  if (/\b(rua|bairro|avenida|av\.|casa|zona|bloco|predio|apartamento|condominio|urbaniza|centralidade|distrito|comuna|kilometro|km)\b/.test(key)
    && !/telem|telefone|e-?mail|contact|whats|nacionalidade/.test(key)) return { text: found };
  return undefined;
}

/**
 * Only what the CV says in so many words: "Licenciado em", "Mestre em", "Licenciatura em curso",
 * "3.º ano de". Anything less clear is left for the candidate to answer (tested on 105 real CVs:
 * guessing from dates and nearby words was wrong more often than right).
 */
function guessEducation(text: string): EducationGuess | undefined {
  const t = strip(text);
  if (/\b(doutorado em|doutor em|phd in|phd em)\b/.test(t)) return "doctorate";
  if (/\b(mestre em|mestrado concluido|master of|mestrado em [a-z ]{3,60}\(?\s*conclu)/.test(t)) return "master";
  if (/\b(licenciad[oa] em|licenciatura concluida|licenciatura em [a-z ]{3,60}\(?\s*conclu|bacharel em)/.test(t)) return "bachelor";
  if (/\b(licenciatura em curso|frequencia universitaria|finalista d[oa] curso|frequenta o \d|a frequentar o \d|\d\s*\.?\s*[ºo°]\s*ano d[aoe] (curso|licenciatura)|estudante universitari)/.test(t)) return "in_progress";
  return undefined;
}

export function autofillFromCvText(text: string, today: Date = new Date()): CvAutofill {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const out: CvAutofill = {};
  const name = guessName(lines, guessEmail(text));
  if (name) Object.assign(out, name);
  const email = guessEmail(text);
  if (email) out.email = email;
  const phone = guessPhone(text);
  if (phone) out.phone = phone;
  const age = guessAge(lines, today);
  if (age) out.age = age;
  const marital = guessMarital(lines);
  if (marital) out.maritalStatus = marital;
  const residence = guessResidence(lines);
  if (residence) out.residence = residence;
  const education = guessEducation(text);
  if (education) out.education = education;
  return out;
}
