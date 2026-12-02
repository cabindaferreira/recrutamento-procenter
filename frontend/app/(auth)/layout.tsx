import type { Metadata } from "next";

/** Procenter: the sign-in / password pages carry the Procenter name in the browser tab. */
export const metadata: Metadata = {
  title: "Procenter — Recrutamento",
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
