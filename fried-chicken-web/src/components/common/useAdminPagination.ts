import { useMemo, useState } from 'react';

const ADMIN_TABLE_PAGE_SIZE = 10;

export function useAdminPagination<T>(items: T[], itemsPerPage = ADMIN_TABLE_PAGE_SIZE) {
  const [rawPage, setRawPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / itemsPerPage));
  const page = Math.min(Math.max(rawPage, 1), totalPages);

  const setPage = (nextPage: number) => {
    setRawPage(Math.min(Math.max(nextPage, 1), totalPages));
  };

  const pageItems = useMemo(
    () => items.slice((page - 1) * itemsPerPage, page * itemsPerPage),
    [page, items, itemsPerPage],
  );

  return {
    page,
    setPage,
    totalPages,
    pageItems,
    itemsPerPage,
    hasPagination: totalPages > 1,
    fillerRows: items.length > 0 ? Math.max(itemsPerPage - pageItems.length, 0) : 0,
  };
}
