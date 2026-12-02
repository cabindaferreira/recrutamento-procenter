import "../procenter.css";
import { ForceLight } from "./force-light";

export function AuthShell({
  title,
  description,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="pc-auth relative flex min-h-svh items-center justify-center p-4 sm:p-6">
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Rubik:wght@300;400;500;600;700&display=swap"
      />
      <ForceLight />

      <div className="w-full max-w-[400px]">
        <div className="mb-8 flex items-center justify-center gap-3 text-3xl font-semibold tracking-tight pc-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/procenter/favicon.png"
            alt="Procenter"
            width={64}
            height={64}
            className="size-16 object-contain"
          />
        </div>

        <div className="rounded-xl border bg-card p-6 sm:p-8">
          <div className="mb-6 flex flex-col gap-1.5">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              {title}
            </h1>
            {description ? (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
          {children}
        </div>

        <footer className="pc-footer">
          <a href="https://procenter.co.ao">Procenter</a>
          <span aria-hidden> · </span>
          <a href="https://procenter.co.ao">Voltar ao site</a>
        </footer>
      </div>
    </div>
  );
}
