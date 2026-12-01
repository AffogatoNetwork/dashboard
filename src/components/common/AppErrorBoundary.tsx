import React from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Sentry from '../../config/sentry';

const ErrorFallback = () => {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-6 text-center"
    >
      <h1 className="text-lg font-semibold">{t('error-title')}</h1>
      <p className="max-w-md text-sm text-gray-500">{t('error-message')}</p>
      <div className="flex gap-2">
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => window.location.assign('/')}
        >
          {t('home')}
        </button>
        <button
          type="button"
          className="btn btn-sm btn-accent text-white"
          onClick={() => window.location.reload()}
        >
          {t('error-reload')}
        </button>
      </div>
    </div>
  );
};

/**
 * Keeps a crash in one page from blanking the whole app: reports the error to
 * Sentry and shows a fallback. Resets when the user navigates to another page.
 */
const AppErrorBoundary = ({ children }: { children: React.ReactNode }) => {
  const { pathname } = useLocation();
  return (
    <Sentry.ErrorBoundary key={pathname} fallback={<ErrorFallback />}>
      {children}
    </Sentry.ErrorBoundary>
  );
};

export default AppErrorBoundary;
