const alignClass = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

/**
 * Shared tabular layout for Sales directories.
 * Columns: { key, label, align, width, render, className }
 */
export default function DataTable({
  columns,
  rows,
  rowKey = (row) => row._id,
  loading = false,
  skeletonRows = 4,
  empty = "No records found.",
  onRowClick,
  dense = false,
  minWidth = "720px",
  caption,
}) {
  const cellPadding = dense ? "px-3 py-3" : "px-4 py-4";

  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/50 shadow-lg shadow-black/10">
      <table className="w-full border-collapse text-base" style={{ minWidth }}>
        {caption && <caption className="sr-only">{caption}</caption>}

        <thead>
          <tr className="border-b border-zinc-800 bg-zinc-950/70">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`${cellPadding} text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 ${
                  alignClass[column.align || "left"]
                } ${column.className || ""}`}
                style={column.width ? { width: column.width } : undefined}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {loading ? (
            Array.from({ length: skeletonRows }).map((_, rowIndex) => (
              <tr
                key={`skeleton-${rowIndex}`}
                className="border-b border-zinc-800/60 last:border-0"
              >
                {columns.map((column) => (
                  <td key={column.key} className={cellPadding}>
                    <div className="skeleton h-4 w-full max-w-[180px] rounded-full bg-zinc-800/70" />
                  </td>
                ))}
              </tr>
            ))
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-5 py-12 text-center text-sm text-zinc-400">
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => {
              const key = rowKey(row);
              const interactive = Boolean(onRowClick);

              return (
                <tr
                  key={key}
                  onClick={interactive ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    interactive
                      ? (event) => {
                          if (
                            event.target !== event.currentTarget ||
                            (event.key !== "Enter" && event.key !== " ")
                          ) {
                            return;
                          }
                          event.preventDefault();
                          onRowClick(row);
                        }
                      : undefined
                  }
                  tabIndex={interactive ? 0 : undefined}
                  role={interactive ? "button" : undefined}
                  className={`border-b border-zinc-800/60 last:border-0 ${
                    interactive
                      ? "cursor-pointer transition hover:bg-zinc-800/40 focus:outline-none focus-visible:bg-zinc-800/60"
                      : "transition hover:bg-zinc-800/25"
                  }`}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`${cellPadding} align-middle text-sm text-zinc-300 ${
                        alignClass[column.align || "left"]
                      } ${column.className || ""}`}
                    >
                      {column.render ? column.render(row, index) : row[column.key]}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
