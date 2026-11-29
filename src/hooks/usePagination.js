import { useEffect, useMemo, useState } from 'react';

/** Client-side pagination. Resets to page 1 whenever `resetKey` changes. */
export function usePagination(items, pageSize = 8, resetKey = '') {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  useEffect(() => setPage(1), [resetKey, pageSize]);
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const pageItems = useMemo(() => items.slice((page - 1) * pageSize, page * pageSize), [items, page, pageSize]);

  return { page, setPage, totalPages, pageItems, total: items.length, pageSize };
}
