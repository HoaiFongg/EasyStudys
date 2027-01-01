import { describe, it, expect } from 'vitest';
import { getActiveNavKey, parseRoute, routeToPath } from './routes';
import { getCoursePath, getCourseSlug, inferCourseSlugFromLessonId, inferSubjectFromLessonId } from './courses';

describe('Router route parsing & URL helpers', () => {
  it('parses all core EasyStudys routes correctly', () => {
    expect(parseRoute('/').route).toEqual({ name: 'home' });
    expect(parseRoute('/khoa-hoc').route).toEqual({ name: 'courses' });
    expect(parseRoute('/khoa-hoc/').route).toEqual({ name: 'courses' });
    expect(parseRoute('/khoa-hoc/ic3-gs6-l1').route).toEqual({ name: 'course', courseSlug: 'ic3-gs6-l1' });
    expect(parseRoute('/khoa-hoc/toan-7').route).toEqual({ name: 'course', courseSlug: 'toan-7' });
    expect(parseRoute('/bai-hoc/ic3-g1-01').route).toEqual({ name: 'lesson', lessonId: 'ic3-g1-01' });
    expect(parseRoute('/bai-hoc/IC3-G1-01').route).toEqual({ name: 'lesson', lessonId: 'ic3-g1-01' });
    expect(parseRoute('/tien-do').route).toEqual({ name: 'progress' });
    expect(parseRoute('/xuong-3d').route).toEqual({ name: 'geometry3d' });
    expect(parseRoute('/lop-hoc').route).toEqual({ name: 'classroom' });
    expect(parseRoute('/lop-hoc/abc-123').route).toEqual({ name: 'classroom', classId: 'abc-123' });
    expect(parseRoute('/gioi-thieu').route).toEqual({ name: 'about' });
    expect(parseRoute('/ho-so').route).toEqual({ name: 'profile' });
    expect(parseRoute('/cai-dat').route).toEqual({ name: 'settings' });
    expect(parseRoute('/dang-nhap').route).toEqual({ name: 'auth', mode: 'login' });
    expect(parseRoute('/dang-ky').route).toEqual({ name: 'auth', mode: 'register' });
    expect(parseRoute('/admin').route).toEqual({ name: 'admin' });
  });

  it('returns not-found for unknown routes or invalid course slugs', () => {
    expect(parseRoute('/khong-ton-tai').route).toEqual({ name: 'not-found', path: '/khong-ton-tai' });
    expect(parseRoute('/khoa-hoc/khong-co-khoa-nay').route).toEqual({
      name: 'not-found',
      path: '/khoa-hoc/khong-co-khoa-nay',
    });
    expect(parseRoute('/bai-hoc/ic3-g1-01/extra').route).toEqual({
      name: 'not-found',
      path: '/bai-hoc/ic3-g1-01/extra',
    });
  });

  it('redirects legacy routes and keeps ?class= invite links', () => {
    expect(parseRoute('/mon-hoc')).toEqual({ route: { name: 'courses' }, redirectTo: '/khoa-hoc' });
    expect(parseRoute('/mon-hoc/toan/hinh-hoc-3d')).toEqual({
      route: { name: 'geometry3d' },
      redirectTo: '/xuong-3d',
    });
    expect(parseRoute('/', '?class=abc123').route).toEqual({ name: 'classroom' });
  });

  it('maps course slugs and lesson IDs accurately', () => {
    expect(getCourseSlug('intl-informatics', 3)).toBe('ic3-spark-l1');
    expect(getCourseSlug('intl-informatics', 6)).toBe('ic3-gs6-l1');
    expect(getCourseSlug('informatics', 6)).toBe('tin-hoc-6');
    expect(getCourseSlug('math', 7)).toBe('toan-7');
    expect(getCoursePath('intl-informatics', 6)).toBe('/khoa-hoc/ic3-gs6-l1');

    expect(inferCourseSlugFromLessonId('ic3-g1-01')).toBe('ic3-gs6-l1');
    expect(inferCourseSlugFromLessonId('IC3-S2-03')).toBe('ic3-spark-l2');
    expect(inferCourseSlugFromLessonId('M7-05')).toBe('toan-7');
    expect(inferCourseSlugFromLessonId('G10-02')).toBe('tin-hoc-10');
    expect(inferSubjectFromLessonId('ic3-g1-01')).toBe('intl-informatics');
    expect(inferSubjectFromLessonId('m7-05')).toBe('math');
    expect(inferSubjectFromLessonId('g6-01')).toBe('informatics');
  });

  it('computes active nav keys and round-trips routeToPath', () => {
    expect(getActiveNavKey({ name: 'home' })).toBe('home');
    expect(getActiveNavKey({ name: 'courses' })).toBe('courses');
    expect(getActiveNavKey({ name: 'course', courseSlug: 'ic3-gs6-l1' })).toBe('courses');
    expect(getActiveNavKey({ name: 'lesson', lessonId: 'ic3-g1-01' })).toBe('courses');
    expect(getActiveNavKey({ name: 'progress' })).toBe('progress');
    expect(getActiveNavKey({ name: 'not-found', path: '/x' })).toBe(null);

    expect(routeToPath({ name: 'course', courseSlug: 'ic3-gs6-l1' })).toBe('/khoa-hoc/ic3-gs6-l1');
    expect(routeToPath({ name: 'lesson', lessonId: 'IC3-G1-01' })).toBe('/bai-hoc/ic3-g1-01');
  });
});
