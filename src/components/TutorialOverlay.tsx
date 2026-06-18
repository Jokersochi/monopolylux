import { getMessages, type Locale } from "@/i18n";
import { getTutorialPassed, setTutorialPassed } from "@/lib/profile";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

const STEPS = [
  { key: "step1Title", textKey: "step1Text" },
  { key: "step2Title", textKey: "step2Text" },
  { key: "step3Title", textKey: "step3Text" },
  { key: "step4Title", textKey: "step4Text" },
  { key: "step5Title", textKey: "step5Text" },
] as const;

interface TutorialOverlayProps {
  locale: Locale;
  onClose: () => void;
}

export function TutorialOverlay({ locale, onClose }: TutorialOverlayProps) {
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);
  const messages = getMessages(locale);
  const tut = messages.tutorial;

  useEffect(() => {
    if (getTutorialPassed()) {
      onClose();
      return;
    }
    setVisible(true);
  }, [onClose]);

  const handleNext = () => {
    if (step < STEPS.length - 1) {
      setStep((s) => s + 1);
    } else {
      setTutorialPassed();
      setVisible(false);
      onClose();
    }
  };

  const handleSkip = () => {
    setTutorialPassed();
    setVisible(false);
    onClose();
  };

  if (!visible) return null;

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const title = (tut as Record<string, string>)[current.key] ?? "";
  const text = (tut as Record<string, string>)[current.textKey] ?? "";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/90"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-title"
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="lux-panel p-6 max-w-md w-full shadow-xl"
        >
          <h2
            id="tutorial-title"
            className="text-xl font-bold text-accent mb-2"
          >
            {title}
          </h2>
          <p className="text-text-primary text-sm mb-6">{text}</p>
          {isLast && (
            <p className="text-amber-400 text-sm mb-4">
              {(tut as Record<string, string>).done}
            </p>
          )}
          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={handleSkip}
              className="lux-btn-ghost text-sm"
            >
              {messages.common.skip}
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="lux-btn-primary text-sm"
            >
              {isLast ? messages.common.finish : messages.common.next}
            </button>
          </div>
          <div className="flex gap-1 mt-4 justify-center">
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={`w-2 h-2 rounded-full ${
                  i === step ? "bg-amber-400" : "bg-stone-600"
                }`}
                aria-hidden
              />
            ))}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
