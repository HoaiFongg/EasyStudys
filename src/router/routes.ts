import { getCourseBySlug } from './courses';

export type AppRoute =
  | { name: 'home' }
  | { name: 'courses' }
  | { name: 'course'; courseSlug: string }
  | { name: 'lesson'; lessonId: string }
  | { name: 'progress' }
  | { name: 'geometry3d' }
  | { name: 'classroom'; classId?: string }
  | { name: 'about' }
  | { name: 'profile' }
  | { name: 'settings' }
  | { name: 'auth'; mode: 'login' | 'register' }
  | { name: 'admin' }
  | { name: 'not-found'; path: string };

export interface ParsedRouteResult {
  route: AppRoute;
  /** If set, Router should replace the current URL with this canonical path. */
  redirectTo?: string;
}

function normalizePath(pathname: string): string {
  const cleaned = pathname.replace(/\/+$/, '');
  return cleaned || '/';
}

export function parseRoute(pathname: string, search = ''): ParsedRouteResult {
  const p = normalizePath(pathname);
  const params = new URLSearchParams(search);

  // Preserve classroom invite links (?class=<code>)
  if (params.get('class') && (p === '/' || p === '/lop-hoc')) {
    return { route: { name: 'classroom' } };
  }

  if (p === '/') return { route: { name: 'home' } };

  // Legacy redirects
  if (p === '/mon-hoc/toan/hinh-hoc-3d') {
    return { route: { name: 'geometry3d' }, redirectTo: '/xuong-3d' };
  }
  if (p === '/mon-hoc') {
    return { route: { name: 'courses' }, redirectTo: '/khoa-hoc' };
  }

  if (p === '/khoa-hoc') return { route: { name: 'courses' } };
  if (p.startsWith('/khoa-hoc/')) {
    const rest = p.slice('/khoa-hoc/'.length);
    if (!rest.includes('/')) {
      const slug = decodeURIComponent(rest).toLowerCase();
      if (getCourseBySlug(slug)) {
        return { route: { name: 'course', courseSlug: slug } };
      }
    }
    return { route: { name: 'not-found', path: p } };
  }

  if (p.startsWith('/bai-hoc/')) {
    const rest = p.slice('/bai-hoc/'.length);
    if (rest && !rest.includes('/')) {
      return { route: { name: 'lesson', lessonId: decodeURIComponent(rest).toLowerCase() } };
    }
    return { route: { name: 'not-found', path: p } };
  }

  if (p === '/tien-do') return { route: { name: 'progress' } };
  if (p === '/xuong-3d') return { route: { name: 'geometry3d' } };

  if (p === '/lop-hoc') return { route: { name: 'classroom' } };
  if (p.startsWith('/lop-hoc/')) {
    const rest = p.slice('/lop-hoc/'.length);
    if (rest && !rest.includes('/')) {
      return { route: { name: 'classroom', classId: decodeURIComponent(rest) } };
    }
    return { route: { name: 'not-found', path: p } };
  }

  if (p === '/gioi-thieu') return { route: { name: 'about' } };
  if (p === '/ho-so') return { route: { name: 'profile' } };
  if (p === '/cai-dat') return { route: { name: 'settings' } };
  if (p === '/dang-nhap') return { route: { name: 'auth', mode: 'login' } };
  if (p === '/dang-ky') return { route: { name: 'auth', mode: 'register' } };
  if (p === '/admin') return { route: { name: 'admin' } };

  return { route: { name: 'not-found', path: p } };
}

export function routeToPath(route: AppRoute): string {
  switch (route.name) {
    case 'home':
      return '/';
    case 'courses':
      return '/khoa-hoc';
    case 'course':
      return `/khoa-hoc/${route.courseSlug}`;
    case 'lesson':
      return `/bai-hoc/${route.lessonId.toLowerCase()}`;
    case 'progress':
      return '/tien-do';
    case 'geometry3d':
      return '/xuong-3d';
    case 'classroom':
      return route.classId ? `/lop-hoc/${encodeURIComponent(route.classId)}` : '/lop-hoc';
    case 'about':
      return '/gioi-thieu';
    case 'profile':
      return '/ho-so';
    case 'settings':
      return '/cai-dat';
    case 'auth':
      return route.mode === 'register' ? '/dang-ky' : '/dang-nhap';
    case 'admin':
      return '/admin';
    case 'not-found':
      return route.path || '/';
  }
}

export type NavKey = 'home' | 'courses' | 'progress' | 'classroom' | 'about' | 'admin' | null;

export function getActiveNavKey(route: AppRoute): NavKey {
  switch (route.name) {
    case 'home':
      return 'home';
    case 'courses':
    case 'course':
    case 'lesson':
    case 'geometry3d':
      return 'courses';
    case 'progress':
      return 'progress';
    case 'classroom':
      return 'classroom';
    case 'about':
      return 'about';
    case 'admin':
      return 'admin';
    default:
      return null;
  }
}
