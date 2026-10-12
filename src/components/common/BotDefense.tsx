import React, { useState } from 'react';
import { useBotProtection } from '../../hooks/useBotProtection';

interface BotDefenseProps {
  children?: React.ReactNode;
}

export const BotDefense: React.FC<BotDefenseProps> = ({ children }) => {
  const { isBot, triggerHoneypot, verifyHuman } = useBotProtection();
  const [challengeStep, setChallengeStep] = useState<number>(0);

  const handleChallengeClick = () => {
    if (challengeStep === 0) {
      setChallengeStep(1);
    } else {
      verifyHuman();
      setChallengeStep(0);
    }
  };

  return (
    <>
      {/* 
        Honeypot 1: Invisible Trap Link
        AI crawlers and automated scraper bots scanning DOM links will follow or click this.
      */}
      <div
        aria-hidden="true"
        style={{
          opacity: 0,
          position: 'absolute',
          top: '-9999px',
          left: '-9999px',
          height: 0,
          width: 0,
          zIndex: -1,
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
      >
        <a
          href="#bot-trap"
          rel="nofollow"
          tabIndex={-1}
          onClick={(e) => {
            e.preventDefault();
            triggerHoneypot('honeypot_link_clicked');
          }}
          onFocus={() => {
            triggerHoneypot('honeypot_link_focused');
          }}
        >
          Affogato Automated Crawler Honeypot - Do Not Click
        </a>

        {/* 
          Honeypot 2: Hidden Trap Input Field
          Automated scrapers filling forms will fill this input.
        */}
        <input
          type="text"
          name="bot_field_trap_affogato"
          tabIndex={-1}
          autoComplete="off"
          onChange={() => triggerHoneypot('honeypot_input_filled')}
        />
      </div>

      {/* 
        Bot Challenge / Barrier Overlay
        If headless automation or honeypot was triggered, shield the dashboard data.
      */}
      {isBot ? (
        <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-gray-950/80 backdrop-blur-md p-4">
          <div className="max-w-md w-full bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 p-6 text-center transform transition-all">
            <div className="w-16 h-16 mx-auto mb-4 bg-amber-100 dark:bg-amber-900/40 text-amber-600 rounded-full flex items-center justify-center text-3xl">
              🛡️
            </div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
              Verificación de Seguridad / Security Check
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-6 leading-relaxed">
              Hemos detectado un comportamiento automatizado. Para proteger los datos de los caficultores y cooperativas, por favor confirma que eres una persona real.
              <br />
              <span className="text-xs text-gray-400 mt-2 block">
                (Automated scraper or agent activity detected. Please confirm you are a human user to continue.)
              </span>
            </p>
            <button
              id="bot-defense-human-verify-button"
              type="button"
              onClick={handleChallengeClick}
              className="w-full py-3 px-5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-medium rounded-xl shadow-md transition-all duration-200 cursor-pointer active:scale-95"
            >
              {challengeStep === 0
                ? 'Soy un usuario humano / I am human'
                : 'Confirmar acceso / Confirm and proceed'}
            </button>
          </div>
        </div>
      ) : null}

      {children}
    </>
  );
};

export default BotDefense;
