// Scanning light sweep — no branding, just a small animated flourish.
// Self-contained keyframe (same pattern as the animated marks in Logo.tsx)
// rather than a global CSS addition, since nothing else uses it.
export default function Footer() {
  return (
    <footer className="border-t-2 border-white/20 bg-black py-6">
      <div className="mx-auto max-w-5xl px-4">
        <div className="relative h-1 w-full overflow-hidden bg-white/10">
          <style>{`
            .footer-sweep {
              position: absolute;
              inset: 0;
              width: 40%;
              background: linear-gradient(90deg, transparent, var(--acid), var(--cyan), var(--violet), transparent);
              animation: footer-sweep 3.5s ease-in-out infinite;
            }
            @keyframes footer-sweep {
              0% { transform: translateX(-100%); }
              100% { transform: translateX(350%); }
            }
            @media (prefers-reduced-motion: reduce) {
              .footer-sweep { animation: none; left: 30%; }
            }
          `}</style>
          <div className="footer-sweep" />
        </div>
      </div>
    </footer>
  );
}
