import { Pagination } from './Pagination';

export function TableFillerRows({
  count,
  colSpan,
  rowHeight = 61,
}: {
  count: number;
  colSpan: number;
  rowHeight?: number;
}) {
  if (count <= 0) return null;

  return Array.from({ length: count }).map((_, index) => (
    <tr key={`table-filler-${index}`} className="table-filler-row" aria-hidden="true">
      <td colSpan={colSpan} style={{ height: rowHeight, padding: 0 }}>
        &nbsp;
      </td>
    </tr>
  ));
}

export function AdminTablePagination({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  return <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={onPageChange} />;
}
