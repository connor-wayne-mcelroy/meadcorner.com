import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// BrowserRouter keeps the old scroll position when the route changes, so a
// calculator or the sign-up form opened from the bottom of the landing page
// would open scrolled past its inputs. Mounted once inside the router, so it
// also covers moves between layouts (public pages to the auth page).
//
// Start new pages at the top, but leave Back/Forward to the browser and leave
// #fragment links to the page that owns the anchor. Leaving a fragment for
// the same page ("/#features" to "/", the header logo) also starts at the top.
export function useScrollToTopOnNavigate() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType === 'POP' || hash) return;
    window.scrollTo(0, 0);
    // navigationType is read, not watched.
  }, [pathname, hash]);
}

export function ScrollToTopOnNavigate() {
  useScrollToTopOnNavigate();
  return null;
}
