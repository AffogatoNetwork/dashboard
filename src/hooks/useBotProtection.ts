import { useEffect, useState, useCallback, useRef } from 'react';
import {
  detectAutomationSignatures,
  markSessionAsBot,
  isSessionFlaggedAsBot,
  clearBotFlag,
} from '../utils/botDetection';

export const useBotProtection = () => {
  const [isBot, setIsBot] = useState<boolean>(isSessionFlaggedAsBot());
  const [hasHumanInteraction, setHasHumanInteraction] = useState<boolean>(false);
  const interactionCount = useRef<number>(0);

  useEffect(() => {
    // 1. Initial heuristic check
    const check = detectAutomationSignatures();
    if (check.isBot) {
      markSessionAsBot(check.reasons.join(', '));
      setIsBot(true);
    }

    // 2. Listen for genuine human interaction events
    const handleHumanEvent = () => {
      interactionCount.current += 1;
      if (interactionCount.current >= 2 && !hasHumanInteraction) {
        setHasHumanInteraction(true);
      }
    };

    window.addEventListener('mousemove', handleHumanEvent, { passive: true });
    window.addEventListener('keydown', handleHumanEvent, { passive: true });
    window.addEventListener('touchstart', handleHumanEvent, { passive: true });
    window.addEventListener('pointerdown', handleHumanEvent, { passive: true });

    return () => {
      window.removeEventListener('mousemove', handleHumanEvent);
      window.removeEventListener('keydown', handleHumanEvent);
      window.removeEventListener('touchstart', handleHumanEvent);
      window.removeEventListener('pointerdown', handleHumanEvent);
    };
  }, [hasHumanInteraction]);

  const triggerHoneypot = useCallback((source: string) => {
    markSessionAsBot(`honeypot_triggered_by_${source}`);
    setIsBot(true);
  }, []);

  const verifyHuman = useCallback(() => {
    clearBotFlag();
    setIsBot(false);
  }, []);

  return {
    isBot,
    hasHumanInteraction,
    triggerHoneypot,
    verifyHuman,
  };
};
