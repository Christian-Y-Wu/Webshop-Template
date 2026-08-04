'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { useUI } from '@/components/providers/ui-provider';
import { cn } from '@/lib/utils';

/**
 * A scroll-to-top button that appears once the visitor is a screen or two
 * down. Sits to the LEFT of the chat launcher so the two never overlap, and
 * respects the sticky add-to-cart bar the same way everything else does.
 * Switched off under Features → Back to top.
 */
export function BackToTop() {
  const { stickyBarVisible } = useUI();
  const [visible, setVisible] = useState(false);
  const chatOffset = siteConfig.features.liveChat;

  useEffect(() => {
    if (!siteConfig.features.backToTop) return;
    const onScroll = () => setVisible(window.scrollY > 1200);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!siteConfig.features.backToTop) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: 0.2 }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className={cn(
            'fixed z-[var(--z-popover)] grid h-11 w-11 place-items-center rounded-full border border-line bg-surface/90 text-ink shadow-soft backdrop-blur transition-colors hover:bg-surface',
            chatOffset ? 'right-[4.75rem]' : 'right-4',
            stickyBarVisible ? 'bottom-[5.4rem]' : 'bottom-[1.4rem]',
          )}
        >
          <ArrowUp size={18} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
