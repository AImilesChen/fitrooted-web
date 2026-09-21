export const GA_ID = 'G-309EZ6PF8R';
export const CONSENT_KEY = 'fitrooted.analytics.v2';
export const CONSENT_AGE = 180 * 24 * 60 * 60 * 1000;
const pages = {'/':'Home','/pricing':'Pricing','/about':'About','/guides':'Guides','/guides/fat-loss-starter-kit':'Fat Loss Starter Kit'};
const paidKnowledgeSamples=new Set(['strength-and-cardio','two-days-a-week','balanced-meals','restart-after-break','realistic-fat-loss']);
const pageTitle=path=>pages[path]||(path.startsWith('/answers/')&&paidKnowledgeSamples.has(path.slice(9))?'Knowledge Answer':null);
export function eligible(location) {
  return location.hostname === 'fitrooted.com' && !location.search && !location.hash && !!pageTitle(location.pathname);
}
export function readConsent(storage, now = Date.now()) {
  try {
    const value = JSON.parse(storage.getItem(CONSENT_KEY));
    return value?.version === 2 && typeof value.allowed === 'boolean' && value.at <= now && now - value.at < CONSENT_AGE ? value.allowed : null;
  } catch { return null; }
}
export function writeConsent(storage, allowed) {
  try { storage.setItem(CONSENT_KEY, JSON.stringify({version:2,allowed,at:Date.now()})); } catch { /* This visit can still use an in-memory choice. */ }
}
const denied = {analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
export function startAnalytics(win, doc, allowed) {
  if (!allowed || !eligible(win.location) || win.__fitrootedAnalytics) return false;
  win.__fitrootedAnalytics = true;
  win[`ga-disable-${GA_ID}`] = false;
  win.dataLayer = win.dataLayer || [];
  win.gtag = function () { win.dataLayer.push(arguments); };
  win.gtag('consent','default',denied);
  win.gtag('consent','update',{...denied,analytics_storage:'granted'});
  win.gtag('js',new Date());
  win.gtag('config',GA_ID,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_expires:CONSENT_AGE / 1000,page_location:`https://fitrooted.com${win.location.pathname}`,page_referrer:'',page_title:pageTitle(win.location.pathname)});
  win.gtag('event','page_view',{page_location:`https://fitrooted.com${win.location.pathname}`,page_referrer:'',page_title:pageTitle(win.location.pathname)});
  const script=doc.createElement('script');
  script.async=true; script.src=`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  script.referrerPolicy='no-referrer'; script.id='fitrooted-ga';
  doc.head.appendChild(script);
  const plausible=doc.createElement('script');
  plausible.defer=true;
  plausible.src='https://plausible.shipsolo.io/js/script.js';
  plausible.dataset.domain='fitrooted.com';
  plausible.referrerPolicy='no-referrer';
  plausible.id='fitrooted-plausible';
  doc.head.appendChild(plausible);
  return true;
}
export function stopAnalytics(win, doc) {
  win[`ga-disable-${GA_ID}`] = true;
  win.gtag?.('consent','update',denied);
  for (const part of doc.cookie.split(';')) {
    const name=part.trim().split('=')[0];
    if (!/^(_ga(?:_|$)|_gid$|_gat(?:_|$))/.test(name)) continue;
    for (const domain of ['', '; domain=fitrooted.com', '; domain=.fitrooted.com']) doc.cookie=`${name}=; Max-Age=0; path=/${domain}; SameSite=Lax; Secure`;
  }
}
