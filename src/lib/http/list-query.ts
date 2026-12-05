export const DEFAULT_LIST_LIMIT = 25;
export const MAX_LIST_LIMIT = 100;

export interface ListQuery {
  limit: number;
  offset: number;
  page: number;
}

export interface ListMeta {
  requestId: string;
  total: number;
  limit: number;
  offset: number;
  page: number;
  pageCount: number;
  hasMore: boolean;
}

function parsePositiveInt(raw: string | null): number | null {
  if (raw === null || raw === '') return null;
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value)) return null;
  return value;
}

export function parseListQuery(
  searchParams: URLSearchParams,
  defaults?: { limit?: number; max?: number }
): ListQuery {
  const max = defaults?.max ?? MAX_LIST_LIMIT;
  const defaultLimit = defaults?.limit ?? DEFAULT_LIST_LIMIT;
  const rawLimit = parsePositiveInt(searchParams.get('limit'));
  const limit = rawLimit === null ? defaultLimit : Math.min(max, Math.max(1, rawLimit));

  const rawOffset = parsePositiveInt(searchParams.get('offset'));
  if (rawOffset !== null && rawOffset >= 0) {
    return {
      limit,
      offset: rawOffset,
      page: Math.floor(rawOffset / limit) + 1,
    };
  }

  const rawPage = parsePositiveInt(searchParams.get('page'));
  const page = rawPage !== null && rawPage >= 1 ? rawPage : 1;
  return {
    limit,
    offset: (page - 1) * limit,
    page,
  };
}

export function listMeta(input: {
  total: number;
  limit: number;
  offset: number;
  page: number;
  requestId: string;
}): ListMeta {
  const pageCount = input.total === 0 ? 0 : Math.ceil(input.total / input.limit);
  return {
    requestId: input.requestId,
    total: input.total,
    limit: input.limit,
    offset: input.offset,
    page: input.page,
    pageCount,
    hasMore: input.offset + input.limit < input.total,
  };
}
