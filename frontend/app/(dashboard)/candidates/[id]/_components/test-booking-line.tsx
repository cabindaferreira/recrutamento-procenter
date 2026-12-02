"use client";

/** Procenter: the in-person test the applicant booked on the form, shown in the candidate header. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { clientFetch } from "@/lib/client-fetch";

type Booking = { id: number; slotAt: string; status: "booked" | "reschedule" | "attended" | "missed" | "cancelled"; rescheduleEmailAt?: string | null } | null;
const LABEL = { booked: "", reschedule: " · a aguardar nova data", attended: " · compareceu", missed: " · faltou", cancelled: " · cancelado" } as const;

export function TestBookingLine({ candidateId }: { candidateId: number }) {
  const [b, setB] = useState<Booking | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    clientFetch<{ data: Booking }>(`/test-bookings/candidate/${candidateId}`)
      .then((r) => alive && setB(r.data))
      .catch(() => alive && setB(null));
    return () => { alive = false; };
  }, [candidateId]);
  if (b === undefined) return null;
  const when = b
    ? new Intl.DateTimeFormat("pt-PT", { timeZone: "Africa/Luanda", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(b.slotAt))
    : null;
  return (
    <div className="inline-flex items-center gap-2 font-medium">
      <span aria-hidden className="text-base leading-none">📅</span>
      {b ? (
        <Link href="/tests" className={`hover:underline ${b.status === "cancelled" ? "line-through text-slate-400" : b.status === "reschedule" ? "text-sky-700 dark:text-sky-300" : ""}`}>
          Teste presencial: {when}{LABEL[b.status]}{b.status === "reschedule" && b.rescheduleEmailAt ? " (email enviado)" : ""}
        </Link>
      ) : (
        <span className="text-slate-500">Sem teste presencial marcado</span>
      )}
    </div>
  );
}
