'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Ruler, X } from 'lucide-react';
import { useFocusTrap } from '@/lib/use-focus-trap';

/* ==========================================================================
   SIZE GUIDE — the single biggest driver of apparel returns is guessing.

   Measurements are generic body sizing, which is honest for a template: it
   tells the shopper how to measure and what the labels mean without inventing
   garment specs for products it has never seen. Replace ROWS with your own
   spec table (or per-product `specs`) once you have real measurements.

   Switched off under Features → Size guide.
   ========================================================================== */

const ROWS: { size: string; chest: string; waist: string; hips: string }[] = [
  { size: 'XS', chest: '82–86', waist: '64–68', hips: '88–92' },
  { size: 'S', chest: '87–91', waist: '69–73', hips: '93–97' },
  { size: 'M', chest: '92–97', waist: '74–79', hips: '98–103' },
  { size: 'L', chest: '98–103', waist: '80–85', hips: '104–109' },
  { size: 'XL', chest: '104–110', waist: '86–92', hips: '110–116' },
];

export function SizeGuide({ open, onClose }: { open: boolean; onClose: () => void }) {
  // Owns focus, Tab-cycling and Escape while the dialog is open.
  const trapRef = useFocusTrap<HTMLDivElement>(open, onClose);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[var(--z-modal)] bg-ink/50 backdrop-blur-sm"
          />
          <div className="fixed inset-0 z-[var(--z-modal)] grid place-items-center p-4">
            <motion.div
              ref={trapRef}
              role="dialog"
              aria-modal="true"
              aria-label="Size guide"
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 16 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-canvas p-7 shadow-pop"
            >
              <button
                onClick={onClose}
                aria-label="Close size guide"
                className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-surface text-ink hover:bg-surface-muted"
              >
                <X size={18} />
              </button>

              <p className="eyebrow flex items-center gap-1.5">
                <Ruler size={13} /> Size guide
              </p>
              <h2 className="mt-2 font-serif text-2xl">Find your fit</h2>
              <p className="mt-1.5 text-sm text-ink-soft">
                All measurements are body measurements in centimetres. Between two sizes? Take the
                larger one for a relaxed fit, the smaller for a close one.
              </p>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[380px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-muted">
                      <th className="py-2.5 pr-4 font-medium">Size</th>
                      <th className="py-2.5 pr-4 font-medium">Chest</th>
                      <th className="py-2.5 pr-4 font-medium">Waist</th>
                      <th className="py-2.5 font-medium">Hips</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ROWS.map((row) => (
                      <tr key={row.size} className="border-b border-line/60 last:border-0">
                        <td className="py-2.5 pr-4 font-medium text-ink">{row.size}</td>
                        <td className="py-2.5 pr-4 text-ink-soft">{row.chest}</td>
                        <td className="py-2.5 pr-4 text-ink-soft">{row.waist}</td>
                        <td className="py-2.5 text-ink-soft">{row.hips}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-5 space-y-1.5 rounded-card bg-surface p-4 text-xs text-ink-soft">
                <p>
                  <strong className="text-ink">Chest:</strong> around the fullest part, arms relaxed.
                </p>
                <p>
                  <strong className="text-ink">Waist:</strong> around the narrowest part of your torso.
                </p>
                <p>
                  <strong className="text-ink">Hips:</strong> around the fullest part, feet together.
                </p>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
