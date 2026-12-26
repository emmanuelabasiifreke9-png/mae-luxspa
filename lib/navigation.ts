/** Reads ?next= from the current URL. Only booking pages are allowed, so it cannot redirect off-site. */
export function getNextBookingPath() {
  const next = new URLSearchParams(window.location.search).get("next") ?? "";
  return /^\/booking(\?|$)/.test(next) ? next : "";
}
