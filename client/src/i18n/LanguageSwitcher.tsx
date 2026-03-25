import { useState, useRef, useEffect } from "react";
import { useI18n } from "./context";
import { type Language } from "./translations";

export function LanguageSwitcher() {
  const { lang, setLang, languageNames, languageFlags, availableLanguages } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[oklch(0.15_0.025_260)] border border-[oklch(0.25_0.03_260)] hover:border-[oklch(0.55_0.22_25/0.5)] transition-colors text-sm text-[oklch(0.75_0.02_260)] hover:text-white"
        title="Change language"
      >
        <span className="text-base leading-none">{languageFlags[lang]}</span>
        <span className="hidden sm:inline font-medium">{languageNames[lang]}</span>
        <svg className={`w-3 h-3 transition-transform ${open ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 w-36 bg-[oklch(0.12_0.02_260)] border border-[oklch(0.25_0.03_260)] rounded-xl shadow-xl shadow-black/40 z-50 overflow-hidden">
          {availableLanguages.map((l) => (
            <button
              key={l}
              onClick={() => { setLang(l as Language); setOpen(false); }}
              className={`
                w-full flex items-center gap-2.5 px-3 py-2.5 text-sm transition-colors text-left
                ${l === lang
                  ? "bg-[oklch(0.55_0.22_25/0.15)] text-white"
                  : "text-[oklch(0.65_0.02_260)] hover:bg-[oklch(0.18_0.025_260)] hover:text-white"
                }
              `}
            >
              <span className="text-base leading-none">{languageFlags[l as Language]}</span>
              <span className="font-medium">{languageNames[l as Language]}</span>
              {l === lang && (
                <svg className="w-3 h-3 ml-auto text-[oklch(0.65_0.22_25)]" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
