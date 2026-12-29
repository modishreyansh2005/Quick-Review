/**
 * Normalizes and validates Google Business Profile review links so they open
 * the direct "Write a Review" popup modal (with stars + review box) reliably.
 */

export function isValidPlaceId(placeId) {
  if (!placeId) return false;
  const trimmed = String(placeId).trim();
  // Skip internal placeholder/demo IDs like "ChIJDemoSaffronBeanAhmedabad"
  if (!trimmed || /^ChIJDemo/i.test(trimmed)) return false;
  return /^ChIJ[A-Za-z0-9_-]{10,}$/.test(trimmed);
}

export function normalizeGoogleReviewUrl(rawUrl, placeId) {
  const cleanPlaceId = isValidPlaceId(placeId) ? String(placeId).trim() : '';
  let url = (rawUrl || '').trim();

  if (url && !/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }

  // Ensure g.page short links always end with /review so the popup opens directly
  if (/^https?:\/\/g\.page\/r\/[A-Za-z0-9_-]+\/?$/i.test(url)) {
    return `${url.replace(/\/+$/, '')}/review`;
  }

  // Upgrade http -> https for Google domains
  if (/^http:\/\/(search\.google\.com|g\.page|www\.google\.com)/i.test(url)) {
    url = url.replace(/^http:\/\//i, 'https://');
  }

  // If the link is already a direct Write-a-Review popup URL, keep it
  if (isDirectReviewPopupUrl(url)) {
    return url;
  }

  // Otherwise, if a real Google Place ID is present, build the exact popup URL
  if (cleanPlaceId) {
    return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(cleanPlaceId)}`;
  }

  return url;
}

export function isDirectReviewPopupUrl(url) {
  if (!url) return false;
  const trimmed = String(url).trim();
  // Format 1: https://search.google.com/local/writereview?placeid=...
  if (/^https?:\/\/search\.google\.com\/local\/writereview\?[^#]*placeid=[^&\s]+/i.test(trimmed)) {
    return true;
  }
  // Format 2: https://g.page/r/<CODE>/review
  if (/^https?:\/\/g\.page\/r\/[A-Za-z0-9_-]+\/review(\/?|\?.*)?$/i.test(trimmed)) {
    return true;
  }
  return false;
}

/**
 * Synchronously copies text to clipboard using a fallback textarea FIRST when
 * needed so mobile Safari / Chrome WebViews keep the user gesture alive and
 * never drop the copied text before opening the Google Review popup.
 */
export function copyTextSynchronously(text) {
  const value = (text || '').trim();
  if (!value) return false;

  let copied = false;
  // Synchronous execCommand fallback works reliably on iOS, Android WebView & HTTP
  try {
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    ta.style.fontSize = '16px'; // Prevents iOS zoom
    document.body.appendChild(ta);

    const isIos = /ipad|iphone|ipod/i.test(navigator.userAgent);
    if (isIos) {
      const range = document.createRange();
      range.selectNodeContents(ta);
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
      ta.setSelectionRange(0, value.length);
    } else {
      ta.focus();
      ta.select();
    }

    copied = document.execCommand('copy');
    document.body.removeChild(ta);
  } catch {
    copied = false;
  }

  // Also invoke modern async Clipboard API as reinforcement (non-blocking)
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(value).catch(() => {});
    if (!copied) copied = true;
  }

  return copied;
}
