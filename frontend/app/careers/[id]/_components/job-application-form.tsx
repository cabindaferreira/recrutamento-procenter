"use client";

import { browserApiUrl } from "@/lib/api-url";
import { Textarea } from "@/components/ui/textarea";
import React, { useEffect, useRef, useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown02Icon,
  ArrowRight02Icon,
  Upload06Icon,
} from "@hugeicons/core-free-icons";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

import type { JobDetail, CustomQuestion } from "@/types";
import type { ApplicationFormStyle } from "@/lib/application-form-styles";
import { formatSalary } from "@/lib/format";


type PublicFetchError = Error & { code?: string; status?: number };

async function publicFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await fetch(`${browserApiUrl()}/public${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = body as { error?: string; code?: string };
    const message = err.error ?? `HTTP ${res.status}`;
    const e = new Error(message) as PublicFetchError;
    e.code = err.code;
    e.status = res.status;
    throw e;
  }
  return body as T;
}

const EMPLOYMENT_LABELS: Record<string, string> = {
  full_time: "Tempo inteiro",
  part_time: "Tempo parcial",
  contract: "Contrato",
  internship: "Estágio",
  freelance: "Freelancer",
};

const fieldInput =
  "h-11 bg-slate-100 dark:bg-neutral-800/60 border border-slate-300 dark:border-neutral-700 rounded-md shadow-none focus-visible:ring-0 text-slate-900 dark:text-neutral-100 placeholder:text-slate-400 dark:placeholder:text-neutral-500";

type Answer = { answerText?: string; optionIds?: number[] };

/** Procenter: what the server read from the CV (backend cv-autofill.ts) */
type CvAutofill = {
  firstName?: string; lastName?: string; email?: string; phone?: string; age?: number;
  maritalStatus?: "single" | "married" | "partner" | "divorced" | "widowed";
  residence?: { country?: string; province?: string; municipality?: string; text?: string };
  education?: "secondary" | "in_progress" | "bachelor" | "master" | "doctorate";
};
type TestSlot = { at: string; remaining: number };

const TZ = "Africa/Luanda";
/** "segunda-feira, 24 de novembro" */
const fmtDay = (iso: string) => new Intl.DateTimeFormat("pt-PT", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
const fmtHour = (iso: string) => new Intl.DateTimeFormat("pt-PT", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
const dayKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
export const fmtTestSlot = (iso: string) => `${fmtDay(iso)}, às ${fmtHour(iso)}`;

const MARITAL_OPTION: Record<NonNullable<CvAutofill["maritalStatus"]>, RegExp> = {
  single: /solteir/i, married: /casad/i, partner: /uni[aã]o/i, divorced: /divorc/i, widowed: /vi[uú]v/i,
};
const EDUCATION_OPTION: Record<NonNullable<CvAutofill["education"]>, RegExp[]> = {
  doctorate: [/doutor/i, /mestrado|superior/i],
  master: [/mestrado|mestre/i],
  bachelor: [/licenciatura\s+conclu/i, /licenciatura(?!.*curso)/i],
  in_progress: [/frequ[eê]ncia|em curso/i],
  secondary: [/m[eé]dio|secund/i],
};
const MARITAL_Q = /estado civil/i;
const EDUCATION_Q = /forma[cç][aã]o acad[eé]mica/i;
const RESIDE_Q = /^(onde reside|bairro onde reside)/i;

/** Animated success screen shown after a candidate applies; eases back to the careers home. */
function ApplicationSuccess({ email, test }: { email: string; test?: { at: string; location: string } | null }) {
  const router = useRouter();
  // Procenter: longer when there is a test date to note down
  const REDIRECT_SECONDS = test ? 30 : 7;
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);

  useEffect(() => {
    const interval = setInterval(
      () => setSecondsLeft((s) => (s <= 1 ? 0 : s - 1)),
      1000,
    );
    const timeout = setTimeout(() => router.push("/careers"), REDIRECT_SECONDS * 1000);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [router]);

  return (
    <div className="pc-success flex flex-col items-center py-10 text-center">
      <style>{`
        @keyframes pc-pop {0%{transform:scale(0);opacity:0}60%{transform:scale(1.12)}100%{transform:scale(1);opacity:1}}
        @keyframes pc-draw {to{stroke-dashoffset:0}}
        @keyframes pc-rise {from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pc-float {0%{transform:translateY(0) rotate(0);opacity:0}15%{opacity:1}100%{transform:translateY(-60px) rotate(20deg);opacity:0}}
        .pc-success .pc-ring{animation:pc-pop .55s cubic-bezier(.17,.89,.32,1.28) both}
        .pc-success .pc-tick{stroke-dasharray:48;stroke-dashoffset:48;animation:pc-draw .5s .4s ease-out forwards}
        .pc-success .pc-msg{opacity:0;animation:pc-rise .5s .6s ease-out forwards}
        .pc-success .pc-confetti span{position:absolute;top:0;font-size:18px;animation:pc-float 2.2s ease-in forwards}
        @media (prefers-reduced-motion: reduce){
          .pc-success .pc-ring,.pc-success .pc-tick,.pc-success .pc-msg,.pc-success .pc-confetti span{animation:none;opacity:1;stroke-dashoffset:0}
          .pc-success .pc-confetti{display:none}
        }
      `}</style>

      <div className="relative">
        <div className="pc-confetti pointer-events-none absolute inset-x-0 -top-2 mx-auto h-0 w-48" aria-hidden>
          <span style={{ left: "6%", animationDelay: ".5s" }}>🎉</span>
          <span style={{ left: "26%", animationDelay: ".9s" }}>✨</span>
          <span style={{ left: "50%", animationDelay: ".7s" }}>🎊</span>
          <span style={{ left: "72%", animationDelay: "1s" }}>⭐</span>
          <span style={{ left: "92%", animationDelay: ".6s" }}>🎉</span>
        </div>
        <div className="pc-ring flex size-24 items-center justify-center rounded-full bg-[#fdecec] dark:bg-[#2a1012]">
          <svg width="56" height="56" viewBox="0 0 52 52" fill="none" aria-hidden>
            <circle cx="26" cy="26" r="24" stroke="#f91b28" strokeWidth="3" opacity="0.25" />
            <path
              className="pc-tick"
              d="M15 27 l7 7 l15 -16"
              stroke="#f91b28"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      <div className="pc-msg">
        <h3 className="mt-6 text-2xl font-semibold text-slate-900 dark:text-neutral-100">
          Candidatura submetida com sucesso! 🎉
        </h3>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-slate-600 dark:text-neutral-400">
          Enviámos a confirmação para{" "}
          <strong className="text-slate-800 dark:text-neutral-200">{email}</strong>.
          Agora é só aguardar — se o seu perfil avançar, entraremos em contacto por email
          com os próximos passos da avaliação. 🍀
        </p>
        {test && (
          <div className="mx-auto mt-6 max-w-md rounded-xl border-2 border-[#f91b28]/40 bg-[#fdecec]/60 dark:bg-[#2a1012] px-5 py-4 text-left text-sm text-slate-700 dark:text-neutral-200">
            <p className="font-semibold text-slate-900 dark:text-neutral-100">📅 O seu teste presencial</p>
            <p className="mt-1 first-letter:uppercase">{fmtTestSlot(test.at)}</p>
            <p className="mt-1 text-slate-600 dark:text-neutral-400">{test.location}</p>
            <p className="mt-2 text-xs text-slate-500 dark:text-neutral-400">Traga o Bilhete de Identidade e chegue 10 minutos antes. Anote esta data: as informações da sua candidatura serão verificadas neste teste.</p>
          </div>
        )}
        <p className="mt-5 text-sm text-slate-400 dark:text-neutral-500" aria-live="polite">
          A voltar às vagas em {secondsLeft}s…
        </p>
        <Link
          href="/careers"
          className="mt-4 inline-flex h-10 w-fit items-center gap-2 rounded-full bg-[#f91b28] px-5 text-sm font-medium text-white shadow-none hover:bg-[#e50613]"
        >
          Voltar às vagas agora
        </Link>
      </div>
    </div>
  );
}

/* ───────────────────────── Procenter: form looks ───────────────────────── */

const RED = "#f91b28";

/** "Sobre si" questions (personal/general) — everything else is "Sobre a vaga" */
/** Procenter: the required "Idade" question is shown inside "Dados pessoais" */
const AGE_QUESTION = /^idade$/i;
/** Procenter: where the candidate lives, also inside "Dados pessoais", as three linked lists. */
const COUNTRY_QUESTION = /^pa[ií]s(\s+(onde reside|de resid[eê]ncia))?$/i;
const REGION_QUESTION = /^prov[ií]ncia\s*\/\s*estado(\s+(onde reside|de resid[eê]ncia))?$/i;
const CITY_QUESTION = /^munic[ií]pio(\s+(onde reside|de resid[eê]ncia))?$/i;
const COUNTRIES = [
  { code: "AO", name: "Angola", region: "Província", city: "Município" },
  { code: "MZ", name: "Moçambique", region: "Província", city: "Distrito" },
  { code: "PT", name: "Portugal", region: "Distrito / Região Autónoma", city: "Concelho" },
  { code: "BR", name: "Brasil", region: "Estado", city: "Município" },
] as const;
type GeoRegion = { name: string; items: string[] };
const geoCache: Record<string, Promise<GeoRegion[]>> = {};
function loadGeo(code: string): Promise<GeoRegion[]> {
  geoCache[code] ??= fetch(`/geo/${code}.json`).then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.json() as Promise<GeoRegion[]>;
  });
  geoCache[code].catch(() => delete geoCache[code]);
  return geoCache[code];
}
const GENERAL_QUESTION = /reside|estado civil|trabalha atualmente|último salário|ultimo salario|disponibilidade/i;

type OptionLook = "classic" | "chips" | "abc" | "segmented";

const pillBtn =
  "inline-flex items-center gap-2 rounded-full h-11 px-6 text-sm font-medium shadow-none transition-colors disabled:opacity-60 cursor-pointer";
const redBtn = `${pillBtn} bg-[#f91b28] hover:bg-[#e50613] text-white`;
const ghostBtn = `${pillBtn} border border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800`;

export function JobApplicationForm({
  job,
  questions,
  formStyle = "classic",
}: {
  job: JobDetail;
  questions: CustomQuestion[];
  formStyle?: ApplicationFormStyle;
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [answers, setAnswers] = useState<Record<number, Answer>>({});

  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeUploading, setResumeUploading] = useState(false);
  // Upload id, valid for an hour
  const [resumeUploadId, setResumeUploadId] = useState<string | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Procenter: the CV is read on upload and fills the form; those fields are not asked again
  const [cvRead, setCvRead] = useState<"ok" | "empty" | "failed" | null>(null);
  const [autoKeys, setAutoKeys] = useState<string[]>([]);
  const [editing, setEditing] = useState<string[]>([]);
  const isAuto = (key: string) => autoKeys.includes(key) && !editing.includes(key);
  const startEditing = (key: string) => setEditing((e) => (e.includes(key) ? e : [...e, key]));

  // Procenter: in-person test booked at the end
  const [testInfo, setTestInfo] = useState<{ enabled: boolean; location: string; slots: TestSlot[] } | null>(null);
  const [testLoadError, setTestLoadError] = useState(false);
  const [testSlot, setTestSlot] = useState<string | null>(null);
  const [testDay, setTestDay] = useState<string | null>(null);
  const [truthOk, setTruthOk] = useState(false);
  const [bookedTest, setBookedTest] = useState<{ at: string; location: string } | null>(null);
  // Procenter (2026-11-26): no date picking — the candidate only agrees to be tested on what they entered
  const loadTestSlots = () => {};

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  // Paged looks (steps / conversation)
  const [page, setPage] = useState(0);
  const [pageError, setPageError] = useState<string | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  const ageQ = questions.find((q) => AGE_QUESTION.test(q.title.trim()));
  const countryQ = questions.find((q) => COUNTRY_QUESTION.test(q.title.trim()));
  const regionQ = questions.find((q) => REGION_QUESTION.test(q.title.trim()));
  const cityQ = questions.find((q) => CITY_QUESTION.test(q.title.trim()));
  const hasLocation = !!(countryQ || regionQ || cityQ);
  const otherQs = questions.filter((q) => q !== ageQ && q !== countryQ && q !== regionQ && q !== cityQ);
  const country = countryQ ? (answers[countryQ.id]?.answerText ?? "") : "";
  const region = regionQ ? (answers[regionQ.id]?.answerText ?? "") : "";
  const city = cityQ ? (answers[cityQ.id]?.answerText ?? "") : "";
  const countryDef = COUNTRIES.find((c) => c.name === country);
  const regionLabel = countryDef?.region ?? "Província / Estado";
  const cityLabel = countryDef?.city ?? "Município";
  const [geo, setGeo] = useState<{ code: string; regions: GeoRegion[] } | null>(null);
  const [geoError, setGeoError] = useState(false);
  useEffect(() => {
    if (!countryDef || geo?.code === countryDef.code) return;
    let alive = true;
    setGeoError(false);
    loadGeo(countryDef.code)
      .then((regions) => alive && setGeo({ code: countryDef.code, regions }))
      .catch(() => alive && setGeoError(true));
    return () => { alive = false; };
  }, [countryDef, geo?.code]);
  const geoRegions = countryDef && geo?.code === countryDef.code ? geo.regions : [];
  const cityItems = geoRegions.find((r) => r.name === region)?.items ?? [];
  const locationError = !hasLocation ? null
    : countryQ && !country ? "Escolha o país onde vive."
    : regionQ && !region ? `Escolha ${countryDef?.code === "BR" ? "o estado" : countryDef?.code === "PT" ? "o distrito ou região autónoma" : "a província"} onde vive.`
    : cityQ && !city ? `Escolha ${countryDef?.code === "MZ" ? "o distrito" : countryDef?.code === "PT" ? "o concelho" : "o município"} onde vive.`
    : null;
  const pickCountry = (name: string) =>
    setAnswers((prev) => ({
      ...prev,
      ...(countryQ ? { [countryQ.id]: { answerText: name } } : {}),
      ...(regionQ ? { [regionQ.id]: { answerText: "" } } : {}),
      ...(cityQ ? { [cityQ.id]: { answerText: "" } } : {}),
    }));
  const pickRegion = (name: string) =>
    setAnswers((prev) => ({
      ...prev,
      ...(regionQ ? { [regionQ.id]: { answerText: name } } : {}),
      ...(cityQ ? { [cityQ.id]: { answerText: "" } } : {}),
    }));
  const generalQs = otherQs.filter((q) => GENERAL_QUESTION.test(q.title));
  const jobQs = otherQs.filter((q) => !GENERAL_QUESTION.test(q.title));
  const age = ageQ ? (answers[ageQ.id]?.answerText ?? "") : "";
  const ageError = !ageQ ? null
    : !age.trim() ? "Indique a sua idade."
    : !/^\d{1,2}$/.test(age.trim()) || +age < 16 || +age > 80 ? "Indique uma idade válida (em anos, entre 16 e 80)."
    : null;

  const setTextAnswer = (qId: number, text: string) =>
    setAnswers((prev) => ({ ...prev, [qId]: { answerText: text } }));

  const toggleCheckbox = (qId: number, optId: number) =>
    setAnswers((prev) => {
      const current = prev[qId]?.optionIds ?? [];
      const next = current.includes(optId)
        ? current.filter((id) => id !== optId)
        : [...current, optId];
      return { ...prev, [qId]: { optionIds: next } };
    });

  const setRadio = (qId: number, optId: number) =>
    setAnswers((prev) => ({ ...prev, [qId]: { optionIds: [optId] } }));

  /** Procenter: puts what was read from the CV into the form. Fields the candidate typed are kept. */
  const applyAutofill = (a: CvAutofill | null) => {
    const keys: string[] = [];
    const next: Record<number, Answer> = {};
    const prevAuto = new Set(autoKeys);
    const free = (key: string, current: string) => !current.trim() || prevAuto.has(key);
    if (a?.firstName && a.lastName && free("name", firstName + lastName)) { setFirstName(a.firstName); setLastName(a.lastName); keys.push("name"); }
    if (a?.email && free("email", email)) { setEmail(a.email); setEmailError(null); keys.push("email"); }
    if (a?.phone && free("phone", phoneNumber)) { setPhoneNumber(a.phone); keys.push("phone"); }
    if (a?.age && ageQ && free("age", answers[ageQ.id]?.answerText ?? "")) { next[ageQ.id] = { answerText: String(a.age) }; keys.push("age"); }
    const r = a?.residence;
    const cdef = COUNTRIES.find((c) => c.name === r?.country);
    if (cdef && r?.province && countryQ && free("location", answers[countryQ.id]?.answerText ?? "")) {
      next[countryQ.id] = { answerText: cdef.name };
      if (regionQ) next[regionQ.id] = { answerText: r.province };
      if (cityQ) next[cityQ.id] = { answerText: r.municipality ?? "" };
      // complete only when every list is filled; otherwise the candidate finishes it
      if (!cityQ || r.municipality) keys.push("location");
    }
    const resideQ = questions.find((q) => RESIDE_Q.test(q.title.trim()));
    if (r?.text && resideQ && free(`q${resideQ.id}`, answers[resideQ.id]?.answerText ?? "")) {
      next[resideQ.id] = { answerText: r.text }; keys.push(`q${resideQ.id}`);
    }
    const maritalQ = questions.find((q) => MARITAL_Q.test(q.title));
    const mOpt = a?.maritalStatus && maritalQ?.options.find((o) => MARITAL_OPTION[a.maritalStatus!].test(o.label));
    if (maritalQ && mOpt && (!answers[maritalQ.id]?.optionIds?.length || prevAuto.has(`q${maritalQ.id}`))) {
      next[maritalQ.id] = { optionIds: [mOpt.id] }; keys.push(`q${maritalQ.id}`);
    }
    const eduQ = questions.find((q) => EDUCATION_Q.test(q.title) && q.questionType === "radio");
    if (eduQ && a?.education && (!answers[eduQ.id]?.optionIds?.length || prevAuto.has(`q${eduQ.id}`))) {
      let opt: CustomQuestion["options"][number] | undefined;
      for (const re of EDUCATION_OPTION[a.education]) { opt = eduQ.options.find((o) => re.test(o.label)); if (opt) break; }
      if (opt) { next[eduQ.id] = { optionIds: [opt.id] }; keys.push(`q${eduQ.id}`); }
    }
    setAnswers((prev) => ({ ...prev, ...next }));
    setAutoKeys(keys);
    setEditing([]);
  };

  const isAnswered = (q: CustomQuestion) => {
    const a = answers[q.id];
    return !!(a?.answerText?.trim() || a?.optionIds?.length);
  };
  const sectionDone = (qs: CustomQuestion[]) => qs.every((q) => !q.isRequired || isAnswered(q));
  const personalDone = !!(firstName.trim() && lastName.trim() && /\S+@\S+\.\S+/.test(email)) && !ageError && !locationError;

  const handleResumeChange = async (file: File) => {
    setResumeError(null);
    setResumeUploadId(null);
    // Procenter: only PDF up to 10 MB, the same rules as the server
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    if (!isPdf) {
      setResumeFile(null);
      setResumeError("O CV tem de estar em formato PDF. Se tiver o CV em Word, guarde-o como PDF e carregue-o novamente.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setResumeFile(null);
      setResumeError("O ficheiro tem mais de 10 MB. Reduza o tamanho do PDF e carregue-o novamente.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setResumeFile(file);
    setResumeUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`${browserApiUrl()}/public/upload/resume`, {
        method: "POST",
        body: form,
      });
      if (!res.ok) {
        await res.json().catch(() => ({}));
        throw new Error(
          res.status === 413
            ? "O ficheiro é demasiado grande."
            : "Não foi possível carregar o ficheiro. Envie o CV em PDF e tente novamente.",
        );
      }
      const data = (await res.json()) as { data: { uploadId: string; cvRead?: "ok" | "empty" | "failed"; autofill?: CvAutofill | null } };
      setResumeUploadId(data.data.uploadId);
      setCvRead(data.data.cvRead ?? "failed");
      applyAutofill(data.data.autofill ?? null);
    } catch (e: unknown) {
      setResumeError(e instanceof Error ? e.message : "Não foi possível carregar o ficheiro.");
      setResumeFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } finally {
      setResumeUploading(false);
    }
  };

  const submitApplication = async () => {
    setSubmitError(null);
    setEmailError(null);

    if (!resumeUploadId) {
      setResumeError("Carregue o seu CV em PDF.");
      setSubmitError("Falta o CV: carregue-o em PDF antes de submeter.");
      return;
    }

    if (ageError || locationError) {
      setSubmitError(ageError ?? locationError);
      return;
    }

    if (!truthOk) {
      setSubmitError("Confirme que concorda em ser testado(a) com base nas informações que forneceu.");
      return;
    }

    // Check every required question here (paged looks don't keep all inputs on screen). Server checks again
    const unanswered = questions.find((q) => q.isRequired && !isAnswered(q));
    if (unanswered) {
      setSubmitError(`Responda à pergunta "${unanswered.title}"`);
      return;
    }

    setSubmitting(true);

    const customAnswers = questions
      .map((q) => {
        const a = answers[q.id];
        if (!a) return null;
        return {
          questionId: q.id,
          answerText: a.answerText || undefined,
          optionIds: a.optionIds?.length ? a.optionIds : undefined,
        };
      })
      .filter(Boolean);

    try {
      await publicFetch(`/jobs/${job.id}/apply`, {
        method: "POST",
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          phone: phoneNumber ? phoneNumber : undefined,
          resumeUploadId: resumeUploadId ?? undefined,
          customAnswers,
        }),
      });
      if (testSlot) setBookedTest({ at: testSlot, location: testInfo?.location ?? "" });
      setSubmitted(true);
    } catch (e: unknown) {
      const err = e as PublicFetchError;
      if (err.code === "TEST_SLOT_UNAVAILABLE" || err.code === "TEST_SLOT_REQUIRED") {
        setTestSlot(null);
        loadTestSlots();
        const tp = pages.findIndex((p) => p.key === "teste");
        if (tp >= 0) setPage(tp);
        setPageError(err.message);
        setSubmitError(err.message);
      } else if (err.code === "DUPLICATE_APPLICATION") {
        setEmailError("Este email já foi usado para se candidatar a esta vaga.");
        setSubmitError("Este email já foi usado para se candidatar a esta vaga.");
      } else if (err.code === "RESUME_UPLOAD_INVALID") {
        // Upload expired, ask for the file again
        setResumeUploadId(null);
        setResumeFile(null);
        setResumeError("O carregamento do CV expirou. Carregue-o novamente.");
        setSubmitError("Carregue novamente o seu CV e depois submeta.");
      } else {
        setSubmitError(
          err.status && err.status < 500 && err.message && !err.message.startsWith("HTTP ")
            ? `Não foi possível submeter: ${err.message}`
            : "Não foi possível submeter a candidatura. Tente novamente.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  /* ───────────── field pieces shared by every look ───────────── */

  const label = (text: string, required?: boolean, htmlFor?: string) => (
    <Label htmlFor={htmlFor} className="text-slate-700 dark:text-neutral-300 text-sm leading-snug">
      {text}
      {required && <span className="text-red-500 ml-1">*</span>}
    </Label>
  );

  const nameFields = (inputClass = fieldInput) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <Input required aria-label="Nome próprio" placeholder="Nome próprio" value={firstName}
        onChange={(e) => setFirstName(e.target.value)} className={inputClass} />
      <Input required aria-label="Apelido" placeholder="Apelido" value={lastName}
        onChange={(e) => setLastName(e.target.value)} className={inputClass} />
    </div>
  );

  const emailField = (inputClass = fieldInput) => (
    <div className="space-y-2">
      <Input type="email" required aria-label="Email" placeholder="exemplo@gmail.com" value={email}
        onChange={(e) => { setEmail(e.target.value); setEmailError(null); }}
        aria-invalid={!!emailError}
        className={`${inputClass} ${emailError ? "border border-red-500 focus-visible:border-red-500" : ""}`} />
      {emailError && <p className="text-sm text-red-600 dark:text-red-400">{emailError}</p>}
    </div>
  );

  const phoneField = (inputClass = fieldInput) => (
    <Input aria-label="Telefone" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)}
      placeholder="Com indicativo, ex.: +244 923 000 000" className={inputClass} />
  );

  const ageField = (inputClass = fieldInput) => ageQ ? (
    <Input type="number" inputMode="numeric" min={16} max={80} step={1} required aria-label="Idade"
      placeholder="Idade (em anos)" value={age}
      onChange={(e) => setTextAnswer(ageQ.id, e.target.value.replace(/\D/g, "").slice(0, 2))}
      className={inputClass} />
  ) : null;

  /** Procenter: País → Província/Estado → Município. `wrap` adds each field's label. */
  const locationFields = (
    selectClass = `${fieldInput} w-full px-3 text-sm`,
    wrap: (text: string, field: React.ReactNode) => React.ReactNode = (text, field) => (
      <div className="space-y-2">{label(text, true)}{field}</div>
    ),
    gridClass = "grid grid-cols-1 sm:grid-cols-3 gap-3",
  ) => hasLocation ? (
    <div className="space-y-2">
    <p className="text-xs text-slate-500 dark:text-neutral-400">
      <strong className="font-semibold text-slate-700 dark:text-neutral-200">Morada de residência:</strong> onde vive atualmente — <u>não</u> o local de nascimento.
    </p>
    <div className={gridClass}>
      {countryQ && wrap("País de residência", (
        <select aria-label="País" required value={country} onChange={(e) => pickCountry(e.target.value)} className={selectClass}>
          <option value="" disabled>Escolha o país</option>
          {COUNTRIES.map((c) => <option key={c.code} value={c.name}>{c.name}</option>)}
        </select>
      ))}
      {regionQ && wrap(`${regionLabel} de residência`, (
        <select aria-label={regionLabel} required value={region} disabled={!countryDef || geoRegions.length === 0}
          onChange={(e) => pickRegion(e.target.value)} className={`${selectClass} disabled:opacity-60`}>
          <option value="" disabled>{!countryDef ? "Escolha primeiro o país" : geoError ? "Não foi possível carregar a lista" : geoRegions.length === 0 ? "A carregar…" : `Escolha ${regionLabel.toLowerCase()}`}</option>
          {geoRegions.map((r) => <option key={r.name} value={r.name}>{r.name}</option>)}
        </select>
      ))}
      {cityQ && wrap(`${cityLabel} de residência`, (
        <select aria-label={cityLabel} required value={city} disabled={!region || cityItems.length === 0}
          onChange={(e) => cityQ && setTextAnswer(cityQ.id, e.target.value)} className={`${selectClass} disabled:opacity-60`}>
          <option value="" disabled>{!region ? `Escolha primeiro ${regionQ ? regionLabel.toLowerCase() : "o país"}` : `Escolha ${cityLabel.toLowerCase()}`}</option>
          {cityItems.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      ))}
    </div>
    </div>
  ) : null;

  const resumeField = (big = false) => (
    <div className="space-y-2">
      <input ref={fileInputRef} type="file" accept=".pdf,application/pdf" className="hidden"
        onChange={(e) => { const file = e.target.files?.[0]; if (file) void handleResumeChange(file); }} />
      <button type="button" onClick={() => fileInputRef.current?.click()}
        className={
          big
            ? `w-full rounded-xl border-2 border-dashed ${resumeUploadId ? "border-[#f91b28] bg-[#fdecec]/60 dark:bg-[#2a1012]" : "border-slate-300 dark:border-neutral-700 hover:border-[#f91b28]"} px-4 py-7 flex flex-col items-center justify-center gap-2 text-sm text-slate-600 dark:text-neutral-300 cursor-pointer transition-colors`
            : "h-11 w-full rounded-md border border-slate-300 dark:border-neutral-700 bg-slate-100 dark:bg-neutral-800/60 hover:bg-slate-200 dark:hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 text-[13.5px] font-medium text-slate-600 dark:text-neutral-300 cursor-pointer"
        }>
        {resumeUploading ? (
          <><Spinner className="size-4" /> A carregar…</>
        ) : resumeUploadId ? (
          <span className="truncate max-w-[300px]">✓ {resumeFile?.name} — clique para substituir</span>
        ) : (
          <>
            <HugeiconsIcon icon={Upload06Icon} className={big ? "size-6 text-[#f91b28]" : "size-4"} />
            <span className="font-medium">Carregar CV em PDF</span>
            {big && <span className="text-xs text-slate-400 dark:text-neutral-500">Máximo 10 MB</span>}
          </>
        )}
      </button>
      {resumeError && <p className="text-red-500 text-xs">{resumeError}</p>}
    </div>
  );

  const optionChoice = (q: CustomQuestion, look: OptionLook, onPicked?: () => void) => {
    const multi = q.questionType === "checkbox";
    const selected = answers[q.id]?.optionIds ?? [];
    const pick = (optId: number) => {
      if (multi) toggleCheckbox(q.id, optId);
      else {
        setRadio(q.id, optId);
        onPicked?.();
      }
    };

    if (look === "classic") {
      return multi ? (
        <div className="space-y-2.5">
          {q.options.map((opt) => (
            <div key={opt.id} className="flex items-center gap-3">
              <Checkbox id={`q${q.id}-opt${opt.id}`} checked={selected.includes(opt.id)}
                onCheckedChange={() => toggleCheckbox(q.id, opt.id)}
                className="size-4 border-slate-300 data-[state=checked]:bg-theme data-[state=checked]:border-theme" />
              <Label htmlFor={`q${q.id}-opt${opt.id}`} className="text-slate-600 dark:text-neutral-400 text-sm cursor-pointer font-normal">{opt.label}</Label>
            </div>
          ))}
        </div>
      ) : (
        <RadioGroup value={String(selected[0] ?? "")} onValueChange={(val) => setRadio(q.id, Number(val))} className="space-y-2.5">
          {q.options.map((opt) => (
            <div key={opt.id} className="flex items-center gap-3">
              <RadioGroupItem value={String(opt.id)} id={`q${q.id}-opt${opt.id}`}
                className="border-slate-300 dark:border-neutral-700 data-checked:bg-theme data-checked:border-theme" />
              <Label htmlFor={`q${q.id}-opt${opt.id}`} className="text-slate-600 dark:text-neutral-400 text-sm cursor-pointer font-normal">{opt.label}</Label>
            </div>
          ))}
        </RadioGroup>
      );
    }

    // segmented only fits a few short options; otherwise fall back to chips
    const effective: OptionLook =
      look === "segmented" && (multi || q.options.length > 4 || q.options.some((o) => o.label.length > 26)) ? "chips" : look;

    if (effective === "segmented") {
      return (
        <div role="radiogroup" className="flex flex-col sm:flex-row rounded-xl border border-slate-300 dark:border-neutral-700 overflow-hidden bg-white dark:bg-neutral-900">
          {q.options.map((opt) => {
            const on = selected.includes(opt.id);
            return (
              <button key={opt.id} type="button" role="radio" aria-checked={on} onClick={() => pick(opt.id)}
                className={`flex-1 px-3 py-2.5 text-sm border-b sm:border-b-0 sm:border-r last:border-0 border-slate-300 dark:border-neutral-700 transition-colors cursor-pointer ${on ? "bg-slate-900 text-white dark:bg-neutral-100 dark:text-neutral-900 font-medium" : "text-slate-700 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800"}`}>
                {opt.label}
              </button>
            );
          })}
        </div>
      );
    }

    if (effective === "abc") {
      return (
        <div role={multi ? "group" : "radiogroup"} className="flex flex-col gap-2 max-w-md">
          {q.options.map((opt, i) => {
            const on = selected.includes(opt.id);
            return (
              <button key={opt.id} type="button" role={multi ? "checkbox" : "radio"} aria-checked={on} onClick={() => pick(opt.id)}
                className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-[15px] transition-colors cursor-pointer ${on ? "border-[#f91b28] bg-[#fdecec] dark:bg-[#2a1012] text-slate-900 dark:text-neutral-100" : "border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-300 hover:border-slate-400"}`}>
                <span className={`grid size-7 shrink-0 place-items-center rounded-md border text-xs font-semibold ${on ? "bg-[#f91b28] border-[#f91b28] text-white" : "border-slate-300 dark:border-neutral-600 text-slate-500"}`}>
                  {String.fromCharCode(65 + i)}
                </span>
                {opt.label}
              </button>
            );
          })}
          {multi && <p className="text-xs text-slate-400 dark:text-neutral-500">Pode escolher várias.</p>}
        </div>
      );
    }

    // chips
    return (
      <div role={multi ? "group" : "radiogroup"} className="flex flex-wrap gap-2">
        {q.options.map((opt) => {
          const on = selected.includes(opt.id);
          return (
            <button key={opt.id} type="button" role={multi ? "checkbox" : "radio"} aria-checked={on} onClick={() => pick(opt.id)}
              className={`rounded-full border px-4 py-2 text-sm transition-colors cursor-pointer ${on ? "bg-[#f91b28] border-[#f91b28] text-white" : "bg-white dark:bg-neutral-900 border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-300 hover:border-[#f91b28]"}`}>
              {multi && on ? "✓ " : ""}{opt.label}
            </button>
          );
        })}
      </div>
    );
  };

  const answerInput = (q: CustomQuestion, look: OptionLook, opts: { big?: boolean; autoFocus?: boolean; onPicked?: () => void } = {}) => {
    const inputClass = opts.big
      ? "h-14 text-lg bg-transparent border-0 border-b-2 border-slate-300 dark:border-neutral-700 rounded-none shadow-none focus-visible:ring-0 focus-visible:border-[#f91b28] px-0 text-slate-900 dark:text-neutral-100"
      : fieldInput;
    if (q.questionType === "short_answer")
      return <Input required={q.isRequired} autoFocus={opts.autoFocus} value={answers[q.id]?.answerText ?? ""}
        onChange={(e) => setTextAnswer(q.id, e.target.value)} className={inputClass}
        placeholder={opts.big ? "Escreva a sua resposta…" : undefined} />;
    if (q.questionType === "url")
      return <Input type="url" inputMode="url" placeholder="https://" required={q.isRequired} autoFocus={opts.autoFocus}
        value={answers[q.id]?.answerText ?? ""} onChange={(e) => setTextAnswer(q.id, e.target.value)} className={inputClass} />;
    if (q.questionType === "long_answer")
      return <Textarea required={q.isRequired} autoFocus={opts.autoFocus} value={answers[q.id]?.answerText ?? ""}
        onChange={(e) => setTextAnswer(q.id, e.target.value)} rows={opts.big ? 5 : 4}
        placeholder={opts.big ? "Escreva a sua resposta…" : undefined}
        className="w-full rounded-md border border-slate-300 dark:border-neutral-700 bg-slate-100 dark:bg-neutral-800/60 px-3 py-2.5 text-sm text-slate-700 dark:text-neutral-300 min-h-24 resize-none" />;
    if ((q.questionType === "checkbox" || q.questionType === "radio") && q.options.length > 0)
      return optionChoice(q, look, opts.onPicked);
    return null;
  };

  const questionBlock = (q: CustomQuestion, look: OptionLook) => {
    if (look === "classic")
      return (
        <div key={q.id} className="space-y-2.5">
          {label(q.title, q.isRequired)}
          {answerInput(q, look)}
        </div>
      );
    // Procenter: each question in its own visible frame, numbered, so questions don't run together
    const n = otherQs.findIndex((x) => x.id === q.id) + 1;
    const done = isAnswered(q);
    return (
      <fieldset key={q.id}
        className={`rounded-xl border-2 p-4 sm:p-5 space-y-3 transition-colors bg-slate-50 dark:bg-neutral-900/60 [&_input]:bg-white dark:[&_input]:bg-neutral-900 [&_textarea]:bg-white dark:[&_textarea]:bg-neutral-900 ${done ? "border-[#f91b28]/45" : "border-slate-200 dark:border-neutral-700"}`}>
        <legend className="sr-only">{q.title}</legend>
        <div className="flex items-start gap-3">
          <span className={`mt-px grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${done ? "bg-[#f91b28] text-white" : "bg-[#fdecec] dark:bg-[#2a1012] text-[#f91b28]"}`}>
            {done ? "✓" : n}
          </span>
          <p className="text-[15px] font-medium leading-snug text-slate-900 dark:text-neutral-100">
            {q.title}
            {q.isRequired ? <span className="text-red-500 ml-1">*</span> : <span className="ml-1.5 text-xs font-normal text-slate-400">(opcional)</span>}
          </p>
        </div>
        <div className="sm:pl-9">{answerInput(q, look)}</div>
      </fieldset>
    );
  };

  const answerSummary = (q: CustomQuestion) => {
    const a = answers[q.id];
    if (!a) return "—";
    if (a.optionIds?.length) return q.options.filter((o) => a.optionIds!.includes(o.id)).map((o) => o.label).join(", ");
    return a.answerText?.trim() || "—";
  };

  const errorLine = (msg: string | null) => (msg ? <p className="text-red-500 text-sm" role="alert">{msg}</p> : null);

  const submitButton = (cls = redBtn) => (
    <button type="submit" disabled={submitting || resumeUploading} className={cls}>
      {submitting ? (<><Spinner className="size-3.5" /> A enviar</>)
        : resumeUploading ? (<><Spinner className="size-3.5" /> A carregar CV</>)
        : (<>Submeter candidatura <HugeiconsIcon icon={ArrowRight02Icon} className="size-4" /></>)}
    </button>
  );

  /* ───────────── Procenter: CV autofill, test booking, declaration ───────────── */

  const autoCount = autoKeys.length;
  const cvStatus = () => {
    if (!resumeUploadId || resumeUploading) return null;
    const box = "rounded-xl border px-4 py-3 text-sm";
    if (cvRead === "ok" && autoCount > 0)
      return <p className={`${box} border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200`} role="status">
        ✓ Lemos o seu CV e preenchemos automaticamente {autoCount === 1 ? "1 campo" : `${autoCount} campos`}. Confirme-os no passo seguinte; o que não encontrámos é-lhe perguntado.
      </p>;
    return <p className={`${box} border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200`} role="status">
      {cvRead === "ok"
        ? "Lemos o seu CV, mas não encontrámos dados que pudéssemos preencher. Preencha-os manualmente nos passos seguintes."
        : "Não conseguimos ler o texto do seu CV (por exemplo, se for uma imagem digitalizada). O CV foi carregado — preencha os dados manualmente nos passos seguintes."}
    </p>;
  };

  const autoQs = questions.filter((q) => autoKeys.includes(`q${q.id}`));
  const autoItems: { key: string; label: string; value: string; edit: () => React.ReactNode }[] = [
    ...(autoKeys.includes("name") ? [{ key: "name", label: "Nome", value: `${firstName} ${lastName}`.trim(), edit: () => nameFields() }] : []),
    ...(autoKeys.includes("email") ? [{ key: "email", label: "Email", value: email, edit: () => emailField() }] : []),
    ...(autoKeys.includes("phone") ? [{ key: "phone", label: "Telefone", value: phoneNumber, edit: () => phoneField() }] : []),
    ...(autoKeys.includes("age") && ageQ ? [{ key: "age", label: "Idade", value: age ? `${age} anos` : "—", edit: () => ageField() }] : []),
    ...(autoKeys.includes("location") ? [{ key: "location", label: "Morada de residência", value: [city, region, country].filter(Boolean).join(", "), edit: () => locationFields() }] : []),
    ...autoQs.map((q) => ({ key: `q${q.id}`, label: q.title, value: answerSummary(q), edit: () => answerInput(q, "chips") })),
  ];
  const fromCvNote = (
    <p className="text-xs text-slate-500 dark:text-neutral-400">
      ⚠️ As informações preenchidas a partir do CV — e todas as que indicar — <strong>estão sujeitas a verificação no teste presencial</strong>.
    </p>
  );
  const autoCard = () => autoItems.length ? (
    <section className="rounded-xl border-2 border-emerald-300/70 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 sm:p-5 space-y-3">
      <div>
        <p className="text-sm font-semibold text-slate-900 dark:text-neutral-100">📄 Lido do seu CV</p>
        <p className="text-xs text-slate-500 dark:text-neutral-400">Não precisa de responder a isto outra vez. Se algo estiver errado, carregue em “Corrigir”.</p>
      </div>
      <dl className="divide-y divide-emerald-200/70 dark:divide-emerald-900 text-sm">
        {autoItems.map((it) => (
          <div key={it.key} className="py-2.5 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <dt className="text-xs text-slate-500 dark:text-neutral-400">{it.label}</dt>
                {!editing.includes(it.key) && <dd className="text-slate-900 dark:text-neutral-100 break-words">{it.value || "—"}</dd>}
              </div>
              {!editing.includes(it.key) && (
                <button type="button" onClick={() => startEditing(it.key)} className="shrink-0 text-xs font-medium text-[#f91b28] hover:underline cursor-pointer">Corrigir</button>
              )}
            </div>
            {editing.includes(it.key) && <div>{it.edit()}</div>}
          </div>
        ))}
      </dl>
      {fromCvNote}
    </section>
  ) : null;

  const testDays = (() => {
    const map = new Map<string, TestSlot[]>();
    for (const sl of testInfo?.slots ?? []) { const k = dayKey(sl.at); map.set(k, [...(map.get(k) ?? []), sl]); }
    return [...map.entries()];
  })();
  const testRequired = false;
  const checkTest = () => (!truthOk ? "Confirme que concorda em ser testado(a) com base nas informações que forneceu." : null);
  const testPicker = () => truthCheck();

  const truthCheck = () => (
    <label className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-neutral-800 px-4 py-3 text-sm text-slate-700 dark:text-neutral-300 cursor-pointer">
      <Checkbox checked={truthOk} onCheckedChange={(v) => setTruthOk(v === true)} className="mt-0.5 size-4 border-slate-300 data-[state=checked]:bg-theme data-[state=checked]:border-theme" />
      <span>Declaro que as informações que forneci, incluindo as preenchidas a partir do CV, são verdadeiras e <strong>concordo em ser testado(a) mediante estas informações</strong>. Se o meu perfil avançar, a equipa de recrutamento entrará em contacto. <span className="text-red-500">*</span></span>
    </label>
  );

  /* ───────────── paged looks: steps & conversation ───────────── */

  type PageDef = { key: string; title: string; check: () => string | null; body: () => React.ReactNode; review?: boolean };

  const checkQs = (qs: CustomQuestion[]) => {
    const miss = qs.find((q) => q.isRequired && !isAnswered(q));
    return miss ? `Responda à pergunta "${miss.title}"` : null;
  };
  const checkPersonal = () => (!firstName.trim() || !lastName.trim() ? "Escreva o seu nome e apelido." : !/\S+@\S+\.\S+/.test(email) ? "Escreva um email válido." : ageError ?? locationError);
  const checkResume = () => (resumeUploading ? "Aguarde que o CV termine de carregar." : !resumeUploadId ? "Carregue o seu CV em PDF." : null);

  const reviewBody = () => (
    <div className="space-y-5">
      <dl className="divide-y divide-slate-200 dark:divide-neutral-800 rounded-xl border border-slate-200 dark:border-neutral-800 text-sm">
        {[
          ["Nome", `${firstName} ${lastName}`.trim() || "—"],
          ["Email", email || "—"],
          ["Telefone", phoneNumber || "—"],
          ...(ageQ ? [["Idade", age ? `${age} anos` : "—"] as [string, string]] : []),
          ...(countryQ ? [["País", country || "—"] as [string, string]] : []),
          ...(regionQ ? [[regionLabel, region || "—"] as [string, string]] : []),
          ...(cityQ ? [[cityLabel, city || "—"] as [string, string]] : []),
          ["CV", resumeFile?.name ?? "—"],
          ...otherQs.map((q) => [q.title, answerSummary(q)] as [string, string]),
          ...(testRequired ? [["Teste presencial", testSlot ? fmtTestSlot(testSlot) : "—"] as [string, string]] : []),
        ].map(([k, v], i) => (
          <div key={i} className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-1 sm:gap-4 px-4 py-2.5">
            <dt className="text-slate-500 dark:text-neutral-400">{k}</dt>
            <dd className="text-slate-900 dark:text-neutral-100 break-words">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-slate-500 dark:text-neutral-400">Confirme as respostas. Para corrigir algo, use “Anterior”.</p>
      {fromCvNote}
    </div>
  );

  let pages: PageDef[] = [];
  if (formStyle === "steps") {
    // Procenter: CV first; what it gives is shown once and not asked again
    const askGeneral = generalQs.filter((q) => !autoKeys.includes(`q${q.id}`));
    const askJob = jobQs.filter((q) => !autoKeys.includes(`q${q.id}`));
    const auto = (k: string) => autoKeys.includes(k);
    pages = [
      { key: "cv", title: "Comece pelo seu CV", check: checkResume, body: () => (
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-neutral-300">Carregue o seu CV em PDF. Vamos lê-lo e <strong>preencher automaticamente</strong> os dados que encontrarmos — só lhe perguntamos o que faltar.</p>
          {resumeField(true)}
          {cvStatus()}
        </div>) },
      { key: "dados", title: "Dados pessoais", check: checkPersonal, body: () => (
        <div className="space-y-5">
          {autoCard()}
          {!auto("name") && <div className="space-y-2">{label("Nome", true)}{nameFields()}</div>}
          {(!auto("email") || !auto("phone") || (ageQ && !auto("age"))) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {!auto("email") && <div className="space-y-2">{label("Email", true)}{emailField()}</div>}
              {!auto("phone") && <div className="space-y-2">{label("Telefone")}{phoneField()}</div>}
              {ageQ && !auto("age") && <div className="space-y-2">{label("Idade", true)}{ageField()}</div>}
            </div>
          )}
          {!auto("location") && locationFields()}
        </div>) },
      ...(askGeneral.length ? [{ key: "si", title: "Sobre si", check: () => checkQs(askGeneral), body: () => <div className="space-y-4">{askGeneral.map((q) => questionBlock(q, "chips"))}</div> }] : []),
      ...(askJob.length ? [{ key: "vaga", title: "Sobre a vaga", check: () => checkQs(askJob), body: () => <div className="space-y-4">{askJob.map((q) => questionBlock(q, "chips"))}</div> }] : []),
      { key: "teste", title: "Teste presencial", check: checkTest, body: testPicker },
      { key: "rever", title: "Rever e enviar", check: () => null, body: reviewBody, review: true },
    ];
  } else if (formStyle === "conversation") {
    const big = "h-14 text-lg bg-transparent border-0 border-b-2 border-slate-300 dark:border-neutral-700 rounded-none shadow-none focus-visible:ring-0 focus-visible:border-[#f91b28] px-0 text-slate-900 dark:text-neutral-100";
    pages = [
      { key: "nome", title: "Para começar, como se chama?", check: () => (!firstName.trim() || !lastName.trim() ? "Escreva o seu nome e apelido." : null),
        body: () => nameFields(big) },
      { key: "email", title: `Olá${firstName.trim() ? ", " + firstName.trim().split(" ")[0] : ""}! Qual é o seu email?`, check: () => (!/\S+@\S+\.\S+/.test(email) ? "Escreva um email válido." : null),
        body: () => <div className="space-y-2">{emailField(big)}<p className="text-xs text-slate-400 dark:text-neutral-500">Vamos enviar a confirmação para este email.</p></div> },
      { key: "tel", title: "E o seu número de telefone?", check: () => null,
        body: () => <div className="space-y-2">{phoneField(big)}<p className="text-xs text-slate-400 dark:text-neutral-500">Opcional.</p></div> },
      ...(ageQ ? [{ key: "idade", title: "Que idade tem?", check: () => ageError,
        body: () => <div className="space-y-2">{ageField(big)}<p className="text-xs text-slate-400 dark:text-neutral-500">Em anos.</p></div> }] : []),
      ...(hasLocation ? [{ key: "local", title: "Onde vive?", check: () => locationError,
        body: () => locationFields(
          "h-14 w-full text-lg bg-transparent border-0 border-b-2 border-slate-300 dark:border-neutral-700 rounded-none focus:outline-none focus:border-[#f91b28] text-slate-900 dark:text-neutral-100",
          (text, field) => <div className="space-y-1"><p className="text-xs font-medium text-slate-500 dark:text-neutral-400">{text}</p>{field}</div>,
          "space-y-5",
        ) }] : []),
      { key: "cv", title: "Carregue o seu CV", check: checkResume, body: () => resumeField(true) },
      ...otherQs.map((q) => ({
        key: `q${q.id}`, title: q.title + (q.isRequired ? "" : " (opcional)"), check: () => checkQs([q]),
        body: () => answerInput(q, "abc", { big: true, onPicked: () => setTimeout(() => { setPageError(null); setPage((p) => Math.min(p + 1, pages.length - 1)); }, 350) }),
      })),
      { key: "teste", title: "Concorda em ser testado(a)?", check: checkTest, body: testPicker },
      { key: "rever", title: "Tudo pronto. Reveja e envie", check: () => null, body: reviewBody, review: true },
    ];
  }

  const paged = pages.length > 0;
  const current = pages[Math.min(page, pages.length - 1)];
  const isLast = paged && page >= pages.length - 1;

  function goNext() {
    if (!paged) return;
    setPageError(null);
    // native validation for inputs on this page (required / email / url)
    if (pageRef.current) {
      const fields = Array.from(pageRef.current.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input:not([type=file]),textarea"));
      const bad = fields.find((f) => !f.checkValidity());
      if (bad) { bad.reportValidity(); return; }
    }
    const err = current.check();
    if (err) { setPageError(err); return; }
    setPage((p) => Math.min(p + 1, pages.length - 1));
  }
  const goBack = () => { setPageError(null); setSubmitError(null); setPage((p) => Math.max(p - 1, 0)); };

  // Conversation: A/B/C… keys pick an option on single-choice questions
  useEffect(() => {
    if (formStyle !== "conversation" || submitted) return;
    const q = questions.find((x) => `q${x.id}` === current?.key);
    if (!q || (q.questionType !== "radio" && q.questionType !== "checkbox")) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      const idx = e.key.toUpperCase().charCodeAt(0) - 65;
      if (e.key.length === 1 && idx >= 0 && idx < q.options.length) {
        const opt = q.options[idx];
        if (q.questionType === "checkbox") toggleCheckbox(q.id, opt.id);
        else { setRadio(q.id, opt.id); setTimeout(() => setPage((p) => Math.min(p + 1, pages.length - 1)), 350); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formStyle, current?.key, submitted, questions.length]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (paged && !isLast) { goNext(); return; }
    await submitApplication();
  };

  /* ───────────── layouts ───────────── */

  const classicForm = () => (
    <form className="space-y-6" onSubmit={handleSubmit}>
      <div className="space-y-2">{label("Nome", true)}{nameFields()}</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-2">{label("Email", true)}{emailField()}</div>
        <div className="space-y-2">{label("Telefone")}{phoneField()}</div>
        {ageQ && <div className="space-y-2">{label("Idade", true)}{ageField()}</div>}
      </div>
      {locationFields()}
      <div className="space-y-2">{label("CV (PDF, máx. 10 MB)", true)}{resumeField()}</div>
      {otherQs.length > 0 && <div className="space-y-6">{otherQs.map((q) => questionBlock(q, "classic"))}</div>}
      <div className="space-y-3"><h3 className="text-base font-semibold text-slate-900 dark:text-neutral-100">Teste presencial</h3>{testPicker()}</div>
      {fromCvNote}
      {errorLine(submitError)}
      <div className="pt-2">
        {submitButton("inline-flex items-center gap-2 rounded-full bg-neutral-900 hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300 text-white px-6 h-11 shadow-none font-medium text-sm disabled:opacity-60")}
      </div>
    </form>
  );

  const cardsForm = () => {
    const sections = [
      { title: "Dados pessoais", done: personalDone, body: (
        <div className="space-y-3">{nameFields()}<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{emailField()}{phoneField()}{ageField()}</div>{locationFields(undefined, (_t, field) => field)}</div>) },
      { title: "Currículo", done: !!resumeUploadId, body: resumeField(true) },
      ...(generalQs.length ? [{ title: "Sobre si", done: sectionDone(generalQs), body: <div className="space-y-4">{generalQs.map((q) => questionBlock(q, "chips"))}</div> }] : []),
      ...(jobQs.length ? [{ title: "Sobre a vaga", done: sectionDone(jobQs), body: <div className="space-y-4">{jobQs.map((q) => questionBlock(q, "chips"))}</div> }] : []),
      { title: "Teste presencial", done: truthOk, body: <div className="space-y-4">{testPicker()}</div> },
    ];
    return (
      <form className="space-y-5" onSubmit={handleSubmit}>
        {sections.map((s, i) => (
          <section key={s.title} className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 p-5 sm:p-6 space-y-5">
            <h3 className="flex items-center gap-3 text-base font-semibold text-slate-900 dark:text-neutral-100">
              <span className={`grid size-8 place-items-center rounded-full text-sm ${s.done ? "bg-[#f91b28] text-white" : "bg-[#fdecec] dark:bg-[#2a1012] text-[#f91b28]"}`}>{s.done ? "✓" : i + 1}</span>
              {s.title}
            </h3>
            {s.body}
          </section>
        ))}
        {fromCvNote}
        {errorLine(submitError)}
        <div className="pt-1">{submitButton()}</div>
      </form>
    );
  };

  const stepsForm = () => (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 dark:border-neutral-800 p-5 sm:p-7 space-y-6">
      <ol className="flex gap-2" aria-label="Etapas">
        {pages.map((p, i) => (
          <li key={p.key} className={`flex-1 min-w-0 space-y-1.5 text-xs ${i === page ? "text-slate-900 dark:text-neutral-100 font-medium" : "text-slate-400 dark:text-neutral-500"}`} aria-current={i === page ? "step" : undefined}>
            <div className={`h-1.5 rounded-full ${i <= page ? "bg-[#f91b28]" : "bg-slate-200 dark:bg-neutral-800"}`} />
            <span className="hidden sm:block truncate">{p.title}</span>
          </li>
        ))}
      </ol>
      <div>
        <p className="text-xs text-slate-500 dark:text-neutral-400">Etapa {page + 1} de {pages.length}</p>
        <h3 className="mt-1 text-xl font-semibold text-slate-900 dark:text-neutral-100">{current.title}</h3>
      </div>
      <div ref={pageRef} key={current.key}>{current.body()}</div>
      {errorLine(pageError ?? (isLast ? submitError : null))}
      <div className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-neutral-800 pt-5">
        {page > 0 ? <button type="button" onClick={goBack} className={ghostBtn}>← Anterior</button> : <span />}
        {isLast ? submitButton() : <button type="submit" className={redBtn}>Continuar <HugeiconsIcon icon={ArrowRight02Icon} className="size-4" /></button>}
      </div>
    </form>
  );

  const conversationForm = () => {
    const pct = Math.round(((page + 1) / pages.length) * 100);
    return (
      <form onSubmit={handleSubmit} className="overflow-hidden rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40">
        <div className="h-1 bg-slate-100 dark:bg-neutral-800"><div className="h-full bg-[#f91b28] transition-all duration-500" style={{ width: `${pct}%` }} /></div>
        <div className="flex min-h-[380px] flex-col justify-center gap-6 px-5 py-10 sm:px-10">
          <style>{`@keyframes pc-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}.pc-q{animation:pc-in .35s ease-out}@media (prefers-reduced-motion: reduce){.pc-q{animation:none}}`}</style>
          <div key={current.key} className="pc-q space-y-6">
            <p className="text-sm font-semibold text-[#f91b28]">{page + 1} de {pages.length} →</p>
            <h3 className="text-2xl sm:text-[28px] font-medium leading-snug text-slate-900 dark:text-neutral-100 text-balance">{current.title}</h3>
            <div ref={pageRef}>{current.body()}</div>
            {errorLine(pageError ?? (isLast ? submitError : null))}
            <div className="flex flex-wrap items-center gap-3">
              {isLast ? submitButton() : <button type="submit" className={redBtn}>OK <HugeiconsIcon icon={ArrowRight02Icon} className="size-4" /></button>}
              {!isLast && <span className="hidden sm:inline text-xs text-slate-400 dark:text-neutral-500">ou carregue <b>Enter ↵</b></span>}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-slate-200 dark:border-neutral-800 px-5 py-3 text-sm">
          <button type="button" onClick={goBack} disabled={page === 0} className="text-slate-500 hover:text-slate-900 dark:hover:text-neutral-100 disabled:opacity-30 cursor-pointer">← Anterior</button>
          <span className="text-xs text-slate-400 dark:text-neutral-500">{pct}% concluído</span>
        </div>
      </form>
    );
  };

  const sidebarForm = () => {
    const floatInput = "h-12 pt-4 bg-white dark:bg-neutral-900 border border-slate-300 dark:border-neutral-700 rounded-xl shadow-none focus-visible:ring-0 focus-visible:border-[#f91b28] text-slate-900 dark:text-neutral-100 placeholder:text-transparent";
    const floating = (text: string, field: React.ReactNode) => (
      <label className="relative block">
        <span className="pointer-events-none absolute left-3 top-1.5 z-10 text-[11px] text-slate-500 dark:text-neutral-400">{text}</span>
        {field}
      </label>
    );
    const checklist = [
      { t: "Dados pessoais", ok: personalDone },
      { t: "Currículo", ok: !!resumeUploadId },
      ...(generalQs.length ? [{ t: "Sobre si", ok: sectionDone(generalQs) }] : []),
      ...(jobQs.length ? [{ t: "Sobre a vaga", ok: sectionDone(jobQs) }] : []),
      { t: "Teste presencial", ok: truthOk },
    ];
    const doneCount = checklist.filter((c) => c.ok).length;
    const section = (title: string, body: React.ReactNode) => (
      <section className="space-y-5">
        <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#f91b28]">{title}</h3>
        {body}
      </section>
    );
    return (
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] items-start">
        <aside className="lg:sticky lg:top-6 rounded-2xl bg-[#f91b28] p-5 sm:p-6 text-white space-y-4">
          <div>
            <p className="text-xs opacity-80">A candidatar-se a</p>
            <p className="mt-1 text-lg font-semibold leading-snug">{job.title}</p>
          </div>
          <div className="h-1.5 rounded-full bg-white/25"><div className="h-full rounded-full bg-white transition-all" style={{ width: `${(doneCount / checklist.length) * 100}%` }} /></div>
          <ul className="grid grid-cols-2 lg:grid-cols-1 gap-2.5 text-sm">
            {checklist.map((c) => (
              <li key={c.t} className={`flex items-center gap-2 ${c.ok ? "" : "opacity-75"}`}>
                <span className={`grid size-4 shrink-0 place-items-center rounded-full border-2 border-white text-[9px] ${c.ok ? "bg-white text-[#f91b28]" : ""}`}>{c.ok ? "✓" : ""}</span>
                {c.t}
              </li>
            ))}
          </ul>
        </aside>
        <form onSubmit={handleSubmit} className="space-y-9 min-w-0">
          {section("Dados pessoais", (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {floating("Nome próprio *", <Input required placeholder="Nome próprio" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={floatInput} />)}
                {floating("Apelido *", <Input required placeholder="Apelido" value={lastName} onChange={(e) => setLastName(e.target.value)} className={floatInput} />)}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  {floating("Email *", <Input type="email" required placeholder="Email" value={email} aria-invalid={!!emailError}
                    onChange={(e) => { setEmail(e.target.value); setEmailError(null); }} className={`${floatInput} ${emailError ? "border-red-500" : ""}`} />)}
                  {emailError && <p className="text-sm text-red-600 dark:text-red-400">{emailError}</p>}
                </div>
                {floating("Telefone (ex.: +244 923 000 000)", <Input placeholder="Telefone" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} className={floatInput} />)}
                {ageQ && floating("Idade *", ageField(floatInput))}
              </div>
              {locationFields(
                "h-12 w-full pt-4 px-3 text-sm bg-white dark:bg-neutral-900 border border-slate-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-[#f91b28] text-slate-900 dark:text-neutral-100",
                (text, field) => floating(`${text} *`, field),
              )}
            </div>
          ))}
          {section("Currículo", resumeField(true))}
          {generalQs.length > 0 && section("Sobre si", <div className="space-y-4">{generalQs.map((q) => questionBlock(q, "segmented"))}</div>)}
          {jobQs.length > 0 && section("Sobre a vaga", <div className="space-y-4">{jobQs.map((q) => questionBlock(q, "segmented"))}</div>)}
          {section("Teste presencial", testPicker())}
          {fromCvNote}
          {errorLine(submitError)}
          {submitButton()}
        </form>
      </div>
    );
  };

  const salary = formatSalary(job);
  const metaParts = [
    job.employmentType
      ? (EMPLOYMENT_LABELS[job.employmentType] ?? job.employmentType)
      : null,
    job.location,
    salary,
  ].filter(Boolean);

  const wide = formStyle === "sidebar";

  return (
    <div className="min-h-screen bg-white dark:bg-neutral-950 transition-colors duration-300">
      <div className={`pc-job-card ${wide ? "max-w-[1040px]" : "max-w-[720px]"} mx-auto pt-14 pb-24 px-6 sm:px-8`}>
        <div className="max-w-3xl">
          <Link
            href="/careers"
            className="text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-neutral-200 text-sm font-medium transition-colors"
          >
            Carreiras
          </Link>

          <h1 className="mt-6 text-3xl sm:text-[32px] font-semibold text-slate-900 dark:text-neutral-100 leading-tight">
            {job.title}
          </h1>

          {metaParts.length > 0 && (
            <p className="mt-2 text-sm text-slate-500 dark:text-neutral-400">
              {metaParts.join(" · ")}
            </p>
          )}

          <Button
            type="button"
            onClick={() =>
              document
                .getElementById("apply-form")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            className={`mt-6 inline-flex items-center gap-2 rounded-full px-5 h-10 shadow-none font-medium text-sm w-fit ${
              formStyle === "classic"
                ? "bg-neutral-900 hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300 text-white"
                : "bg-[#f91b28] hover:bg-[#e50613] text-white"
            }`}
          >
            Candidatar-me
            <HugeiconsIcon icon={ArrowDown02Icon} className="size-4" />
          </Button>

          {job.description && (
            <div
              className="mt-10 text-slate-600 dark:text-neutral-300 text-sm leading-[1.45] [&_p]:m-0 [&_p+p]:mt-1.5 [&_ul]:my-1.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-0.5 [&_h1]:text-2xl [&_h1]:font-semibold [&_h1]:text-slate-900 dark:[&_h1]:text-neutral-100 [&_h1]:m-0 [&_h1+p]:mt-1.5 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-slate-900 dark:[&_h2]:text-neutral-100 [&_h2]:m-0 [&_h2+p]:mt-1.5 [&_h3]:text-lg [&_h3]:font-medium [&_h3]:text-slate-800 dark:[&_h3]:text-neutral-200 [&_h3]:m-0 [&_h3+p]:mt-1"
              // Already cleaned by the API
              dangerouslySetInnerHTML={{ __html: job.description }}
            />
          )}
        </div>

        <div id="apply-form" className="mt-16 scroll-mt-6">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-neutral-100 mb-8">
            Candidatar-me a esta vaga
          </h2>

          {submitted ? (
            <ApplicationSuccess email={email} test={bookedTest} />
          ) : formStyle === "cards" ? (
            cardsForm()
          ) : formStyle === "steps" ? (
            stepsForm()
          ) : formStyle === "conversation" ? (
            conversationForm()
          ) : formStyle === "sidebar" ? (
            sidebarForm()
          ) : (
            classicForm()
          )}
        </div>
      </div>
    </div>
  );
}
