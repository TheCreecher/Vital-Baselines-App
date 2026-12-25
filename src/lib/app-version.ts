/** Release label shown in diagnostics, feedback and the launch notice. */
export const APP_VERSION = 'v0.13.0-alpha';
/** Matches android.versionCode and ios.buildNumber in app.json. Bump both together on every release. */
export const APP_BUILD = 1300;
/** The launch notice's "Don't show again" is stored against this key, so every update shows it again. */
export const NOTICE_KEY = `${APP_VERSION}+${APP_BUILD}`;
