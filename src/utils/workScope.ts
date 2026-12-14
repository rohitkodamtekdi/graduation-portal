/**
 * A supervisor's / coach's work scope: the provinces and sites they operate in.
 * Stored on the user as `work_provinces` / `work_sites` (arrays); `province` / `site`
 * are the single "where the person lives" fields.
 */
const toId = (v: any): string => {
  if (!v) return '';
  if (typeof v === 'string') return v;
  return String(v.value || v._id || v.id || '');
};

const toIdList = (raw: any): string[] =>
  (Array.isArray(raw) ? raw : raw ? [raw] : []).map(toId).filter(Boolean);

/** Province ids the user works in. Legacy staff records (no work_provinces yet) fall back to their single province. */
export const getWorkProvinceIds = (user: any): string[] => {
  const ids = toIdList(user?.work_provinces ?? user?.workProvinces);
  if (ids.length > 0) return ids;
  const own = toId(user?.province);
  return own ? [own] : [];
};

/** Site ids the user works in (empty = whole province(s)). */
export const getWorkSiteIds = (user: any): string[] =>
  toIdList(user?.work_sites ?? user?.workSites);

/** Comma-joined labels of an entity array (`[{value,label}]`), '' when none. */
export const getWorkLabels = (raw: any): string =>
  (Array.isArray(raw) ? raw : [])
    .map((e: any) => (e && typeof e !== 'string' ? e.label || e.name || '' : ''))
    .filter(Boolean)
    .join(', ');
