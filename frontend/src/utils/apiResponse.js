export function getPayload(response) {
  const payload = response?.data ?? response ?? null;

  if (payload && typeof payload === "object" && "success" in payload && "data" in payload) {
    return payload.data;
  }

  return payload;
}

export function getItems(response, fallbackKeys = []) {
  const payload = getPayload(response);

  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;

  for (const key of fallbackKeys) {
    if (Array.isArray(payload?.[key])) return payload[key];
  }

  return [];
}

export function getPagination(response) {
  const root = response?.data ?? response ?? null;
  const payload = getPayload(response);

  const pagination =
    root?.pagination ||
    response?.pagination ||
    payload?.pagination || {
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 1,
    };

  const page = Number(pagination.page) || 1;
  const limit = Number(pagination.limit) || 10;
  const total = Number(pagination.total) || 0;
  const totalPages = Number(pagination.totalPages) || Math.max(Math.ceil(total / limit), 1);

  return {
    ...pagination,
    page,
    limit,
    total,
    totalPages,
  };
}

export function getErrorMessage(error, fallback = "Có lỗi xảy ra. Vui lòng thử lại.") {
  return error?.data?.message || error?.response?.data?.message || error?.message || fallback;
}
