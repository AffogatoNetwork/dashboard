/**
 * Bot and AI Agent Detection Utilities
 * Detects automated browsers, headless environments, scrapers, and honeypot triggers.
 */
import * as Sentry from '@sentry/react';

const BOT_FLAG_SESSION_KEY = 'affogato_bot_flag';

// Known AI agent, crawler, and scraper user-agent tokens
const SUSPICIOUS_UA_PATTERNS = [
  /headlesschrome/i,
  /phantomjs/i,
  /selenium/i,
  /puppeteer/i,
  /playwright/i,
  /webdriver/i,
  /bot\b/i,
  /crawl/i,
  /spider/i,
  /scrape/i,
  /python-requests/i,
  /aiohttp/i,
  /httpx/i,
  /curl\//i,
  /wget\//i,
  /scrapy/i,
  /bytespider/i,
  /gptbot/i,
  /chatgpt-user/i,
  /claudebot/i,
  /anthropic-ai/i,
  /perplexitybot/i,
  /google-extended/i,
  /applebot-extended/i,
  /meta-externalagent/i,
  /diffbot/i,
  /omgili/i,
  /cohere-ai/i,
];

export interface BotDetectionResult {
  isBot: boolean;
  reasons: string[];
}

/**
 * Checks client environment for automation signatures & headless browsers.
 */
export const detectAutomationSignatures = (): BotDetectionResult => {
  const reasons: string[] = [];

  if (typeof window === 'undefined') {
    return { isBot: false, reasons: [] };
  }

  // 1. Session storage persistent flag check (if already flagged)
  try {
    if (sessionStorage.getItem(BOT_FLAG_SESSION_KEY) === 'true') {
      return { isBot: true, reasons: ['session_previously_flagged_as_bot'] };
    }
  } catch {
    // Ignore storage errors
  }

  // 2. Standard navigator.webdriver property
  if (navigator.webdriver === true) {
    reasons.push('navigator_webdriver_true');
  }

  // 3. Automation framework artifacts in window
  const w = window as any;
  if (
    w.__nightmare ||
    w._phantom ||
    w.callPhantom ||
    w.__selenium_unwrapped ||
    w.__playwright ||
    w.__puppeteer_evaluation_script__ ||
    w.domAutomation ||
    w.domAutomationController ||
    w.cdc_adoQpoasnfa76pfcZLmcfl_Array ||
    w.document?.$cdc_asdjflasutopfhvcZLmcfl_
  ) {
    reasons.push('automation_runtime_artifacts');
  }

  // 4. Suspicious User-Agent analysis
  const userAgent = navigator.userAgent || '';
  for (const pattern of SUSPICIOUS_UA_PATTERNS) {
    if (pattern.test(userAgent)) {
      reasons.push(`suspicious_user_agent_${pattern.source}`);
      break;
    }
  }

  // 5. Inconsistent browser dimensions (common in basic headless crawlers)
  if (window.outerWidth === 0 && window.outerHeight === 0) {
    reasons.push('zero_outer_dimensions');
  }

  // 6. Missing language/languages in desktop Chrome
  if (
    userAgent.includes('Chrome') &&
    !userAgent.includes('Mobile') &&
    (!navigator.languages || navigator.languages.length === 0)
  ) {
    reasons.push('missing_navigator_languages');
  }

  return {
    isBot: reasons.length > 0,
    reasons,
  };
};

/**
 * Flag current session as bot and notify telemetry (Sentry).
 */
export const markSessionAsBot = (reason: string): void => {
  try {
    sessionStorage.setItem(BOT_FLAG_SESSION_KEY, 'true');
  } catch {
    // Ignore storage quota or access issues
  }

  console.warn(`[BotDefense] Bot or automated scraper activity detected: ${reason}`);

  try {
    Sentry.captureMessage(`Automated bot/scraper detected: ${reason}`, {
      level: 'warning',
      tags: {
        security_event: 'bot_scraper_detected',
        bot_reason: reason,
      },
      extra: {
        userAgent: navigator.userAgent,
        screen: `${window.innerWidth}x${window.innerHeight}`,
        referrer: document.referrer,
      },
    });
  } catch {
    // Sentry reporting failure shouldn't throw
  }
};

/**
 * Check if the current session was marked as a bot.
 */
export const isSessionFlaggedAsBot = (): boolean => {
  try {
    return sessionStorage.getItem(BOT_FLAG_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
};

/**
 * Clear bot flag (used when human passes verification challenge).
 */
export const clearBotFlag = (): void => {
  try {
    sessionStorage.removeItem(BOT_FLAG_SESSION_KEY);
  } catch {
    // Ignore
  }
};
