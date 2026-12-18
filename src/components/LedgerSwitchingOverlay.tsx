import { useAuthStore } from "@/store/auth";
import { AnimatePresence, motion } from "motion/react";

export default function LedgerSwitchingOverlay() {
  const isSwitching = useAuthStore((s) => s.isSwitchingLedger);

  return (
    <AnimatePresence>
      {isSwitching && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-background/40 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.8, y: 10 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0 }}
            className="glass-card px-8 py-6 rounded-[2rem] flex flex-col items-center shadow-2xl border border-white/40"
          >
            <motion.div
              animate={{ rotate: [0, 15, -15, 0], y: [0, -6, 0] }}
              transition={{
                repeat: Infinity,
                duration: 1.2,
                ease: "easeInOut",
              }}
              className="text-5xl mb-3"
            >
              🐱
            </motion.div>
            <p className="text-sm font-bold text-primary animate-pulse">
              正在切换小账本...
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
