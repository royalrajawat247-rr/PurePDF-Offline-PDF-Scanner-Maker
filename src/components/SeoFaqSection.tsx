import React, { useState } from 'react';
import { ChevronDown, HelpCircle, ShieldCheck } from 'lucide-react';

interface FaqItem {
  question: string;
  answer: string;
}

const SEO_FAQ_ITEMS: FaqItem[] = [
  {
    question: 'How to convert Photo to PDF on mobile for free without watermark?',
    answer:
      'Open PurePDF and tap Photo to PDF or Camera Doc Scan. Select JPG or PNG photos from your gallery (or capture pages with Magic Color / B&W Crisp), drag to reorder pages, pick A4 or Auto fit, and tap Save PDF. Your PDF exports in full HD with zero watermarks, zero page limits, and zero fees.',
  },
  {
    question: 'Is PurePDF 100% offline and safe for Aadhaar, PAN, and bank documents?',
    answer:
      'Yes. Every scan, compression, merge, signature, and OCR step runs 100% locally inside your device browser with zero server uploads, zero cloud tracking, and zero login. You can also lock sensitive Aadhaar, PAN, or bank PDFs using AES-256 encryption and protect the app with a 4-digit on-device PIN.',
  },
  {
    question: 'How to merge, split, and compress PDF size under 100KB for government forms?',
    answer:
      'Go to Tools Hub → Merge & Split to combine certificates or extract exact page ranges into a single PDF. Then open Compress PDF and select Compact (Extreme) or Medium preset to shrink your PDF cleanly under 100KB or 200KB for SSC, UPSC, Digilocker, scholarship, and job portals.',
  },
  {
    question: 'Why is PurePDF the best free alternative to CamScanner without sign-up or login?',
    answer:
      'Unlike scanner apps that require accounts, subscriptions, or stamp ugly watermarks, PurePDF gives you all 8 pro PDF tools—Camera Scanner, Photo to PDF, Merge & Split, Compress PDF, E-Sign & Lock, OCR Text Extract, PDF to JPG, and Watermark—completely free, offline-first, and without sign-up.',
  },
  {
    question: 'Can I sign PDFs (E-Sign), password-lock files, and extract text (OCR) offline?',
    answer:
      'Yes. Open E-Sign & Lock to draw your touch signature onto any PDF page or lock the document with a password. Use OCR Text Extract to copy editable text from scanned receipts, notes, or printed pages and save it as a TXT file without internet.',
  },
  {
    question: 'How do I install PurePDF on my phone and back up my saved PDFs?',
    answer:
      'Open Settings & Privacy and tap Install next to "Install PurePDF App" (or use Add to Home Screen in Safari on iPhone/iPad) for 1-tap offline launch. You can export your entire File Vault as a ZIP archive or JSON backup anytime.',
  },
];

export const SeoFaqSection: React.FC = () => {
  const [sectionOpen, setSectionOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  return (
    <section
      aria-label="Why PurePDF and Frequently Asked Questions"
      className="mt-4 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setSectionOpen((prev) => !prev)}
        aria-expanded={sectionOpen}
        className="w-full px-3.5 sm:px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <HelpCircle className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[13px] sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              Why PurePDF &amp; Frequently Asked Questions
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              PurePDF by RR Tech Labs · Free Offline PDF Maker &amp; Scanner Guide
            </p>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
            sectionOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {sectionOpen && (
        <div className="px-3.5 sm:px-5 pb-4 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>
              100% Free Forever · No Watermark · No Login · On-Device Processing
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
            {SEO_FAQ_ITEMS.map((item, idx) => {
              const isFaqOpen = openFaqIdx === idx;
              return (
                <div key={item.question} className="bg-slate-50/50 dark:bg-slate-800/30">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isFaqOpen ? null : idx)}
                    aria-expanded={isFaqOpen}
                    className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left text-xs sm:text-[13px] font-bold text-slate-800 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${
                        isFaqOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isFaqOpen && (
                    <p className="px-3 pb-3 text-[11.5px] sm:text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
