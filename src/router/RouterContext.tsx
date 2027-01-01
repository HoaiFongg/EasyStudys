import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppRoute, parseRoute } from './routes';

interface NavigateOptions {
  replace?: boolean;
  /** Preserve existing query params (e.g. ?class=...) when true. */
  preserveSearch?: boolean;
}

interface RouterContextValue {
  route: AppRoute;
  pathname: string;
  search: string;
  navigate: (to: string, options?: NavigateOptions) => void;
  goBack: (fallbackPath?: string) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loc, setLoc] = useState<{ pathname: string; search: string }>(() => {
    if (typeof window === 'undefined') return { pathname: '/', search: '' };
    return { pathname: window.location.pathname, search: window.location.search };
  });

  const parsed = useMemo(() => parseRoute(loc.pathname, loc.search), [loc.pathname, loc.search]);

  const navigate = useCallback((to: string, options?: NavigateOptions) => {
    if (typeof window === 'undefined') return;
    const nextUrl = new URL(to, window.location.origin);
    if (options?.preserveSearch && !nextUrl.search) {
      nextUrl.search = window.location.search;
    }
    const target = `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`;
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (target !== current) {
      if (options?.replace) {
        window.history.replaceState({}, '', target);
      } else {
        window.history.pushState({}, '', target);
      }
      setLoc({ pathname: nextUrl.pathname, search: nextUrl.search });
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const goBack = useCallback(
    (fallbackPath = '/') => {
      if (typeof window !== 'undefined' && window.history.length > 1) {
        window.history.back();
      } else {
        navigate(fallbackPath);
      }
    },
    [navigate]
  );

  // Sync legacy redirects seamlessly
  useEffect(() => {
    if (parsed.redirectTo && typeof window !== 'undefined') {
      const nextUrl = new URL(parsed.redirectTo, window.location.origin);
      nextUrl.search = window.location.search;
      window.history.replaceState({}, '', `${nextUrl.pathname}${nextUrl.search}`);
      setLoc({ pathname: nextUrl.pathname, search: nextUrl.search });
    }
  }, [parsed.redirectTo]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      setLoc({ pathname: window.location.pathname, search: window.location.search });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const value = useMemo<RouterContextValue>(
    () => ({
      route: parsed.route,
      pathname: loc.pathname,
      search: loc.search,
      navigate,
      goBack,
    }),
    [parsed.route, loc.pathname, loc.search, navigate, goBack]
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
};

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useRouter must be used inside RouterProvider');
  return ctx;
}

interface LinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
  replace?: boolean;
}

export const Link: React.FC<LinkProps> = ({ to, replace, onClick, children, ...rest }) => {
  const { navigate } = useRouter();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      rest.target === '_blank'
    ) {
      return;
    }
    e.preventDefault();
    navigate(to, { replace });
  };

  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
};
