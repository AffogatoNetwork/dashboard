/**
 * Dashboard build info, injected by the start/build scripts in package.json:
 * the version comes from package.json, the commit from git.
 */
export const APP_VERSION = process.env.REACT_APP_VERSION || 'dev';
export const APP_COMMIT = process.env.REACT_APP_COMMIT || '';
