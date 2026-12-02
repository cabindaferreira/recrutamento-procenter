import "./procenter.css";
import { ForceLight } from "./_components/force-light";

/** Procenter: same texture, colour and font as procenter.co.ao on every careers page. */
export default function CareersLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="pc-careers">
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Rubik:wght@300;400;500;600;700&display=swap"
      />
      <ForceLight />
      {/* Proposta 1: top bar like the mockup (no logo, no company name: user rule) */}
      <nav className="pc-topbar" aria-label="Recrutamento">
        <div className="pc-topbar-in">
          <a href="/careers" className="pc-brand">Recrutamento<em>.</em></a>
          <div className="pc-links">
            <a href="/careers#vagas" className="on">Vagas</a>
            <a href="/careers#como-funciona">Como funciona</a>
            <a href="/careers#contactos">Contactos</a>
          </div>
          <a href="/careers#ja-me-candidatei" className="pc-btn-out">Já me candidatei</a>
        </div>
      </nav>
      {children}
      <footer className="pc-footer">
        <a href="https://procenter.co.ao">Procenter</a>
        <span aria-hidden> · </span>
        <a href="https://procenter.co.ao">Voltar ao site</a>
      </footer>
    </div>
  );
}
