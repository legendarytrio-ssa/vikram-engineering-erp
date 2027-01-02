import { useState, useEffect, useRef } from "react";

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
  highlightKey = null,
  onHighlightEnd,

  topScrollbar = false,
  stickyFirstColumn = false,
}) {
  const cellPadding = dense ? "px-3 py-3" : "px-4 py-4";
  const highlightedRowRef = useRef(null);

  const topScrollRef = useRef(null);
  const tableScrollRef = useRef(null);
  const tableRef = useRef(null);
  const echoRef = useRef({ top: false, table: false });
  const syncFramesRef = useRef({ top: 0, table: 0 });

  const [scrollWidth, setScrollWidth] = useState(0);
  const [hasHorizontalOverflow, setHasHorizontalOverflow] = useState(false);

  // Allow horizontal scrolling with Shift + mouse wheel while hovering the table,
  // even when the page is scrolled to the middle of a tall directory.
  useEffect(() => {
    const scroller = tableScrollRef.current;
    if (!scroller) return;

    const onWheel = (event) => {
      if (scroller.scrollWidth <= scroller.clientWidth) return;
      if (event.shiftKey && event.deltaY !== 0 && event.deltaX === 0) {
        event.preventDefault();
        scroller.scrollLeft += event.deltaY;
      }
    };

    scroller.addEventListener("wheel", onWheel, { passive: false });
    return () => scroller.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => {
    if (!topScrollbar) return;

    const table = tableRef.current;
    const scroller = tableScrollRef.current;
    if (!table || !scroller) return;

    const updateWidth = () => {
      setScrollWidth(scroller.scrollWidth);
      setHasHorizontalOverflow(scroller.scrollWidth > scroller.clientWidth + 1);
    };

    const observer = new ResizeObserver(updateWidth);

    observer.observe(table);
    observer.observe(scroller);
    updateWidth();

    return () => observer.disconnect();
  }, [topScrollbar, rows, loading]);

  useEffect(
    () => () => {
      cancelAnimationFrame(syncFramesRef.current.top);
      cancelAnimationFrame(syncFramesRef.current.table);
    },
    [],
  );

  // Mirror scroll between the two bars without triggering a scroll-sync echo,
  // which otherwise keeps re-compositing the sticky bar during a scroll drag.
  const syncScroll = (source, target, echoTarget) => {
    if (!source || !target || echoRef.current[echoTarget]) return;
    const next = source.scrollLeft;
    if (Math.abs(target.scrollLeft - next) < 0.5) return;

    echoRef.current[echoTarget] = true;
    target.scrollLeft = next;
    cancelAnimationFrame(syncFramesRef.current[echoTarget]);
    syncFramesRef.current[echoTarget] = requestAnimationFrame(() => {
      echoRef.current[echoTarget] = false;
    });
  };

  const syncTopScroll = () =>
    syncScroll(topScrollRef.current, tableScrollRef.current, "table");

  const syncTableScroll = () =>
    syncScroll(tableScrollRef.current, topScrollRef.current, "top");

  useEffect(() => {
    if (highlightKey == null || loading) return;
    highlightedRowRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
      inline: "nearest",
    });
  }, [highlightKey, loading, rows]);

  return (
    <div className="overflow-clip rounded-xl border border-zinc-800 bg-zinc-900/50 shadow-lg shadow-black/10">
      {/* Sticky top horizontal scrollbar: shown only when the table overflows horizontally */}
      {topScrollbar && hasHorizontalOverflow && (
        <div className="sticky top-14 z-30 border-b border-zinc-800 bg-zinc-950">
          <div className="flex items-center justify-end gap-1.5 px-3 py-1 text-[10px] text-zinc-500">
            <kbd className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-sans text-[10px] text-zinc-300">
              Shift
            </kbd>
            <span>+ Scroll to move horizontally</span>
          </div>
          <div
            ref={topScrollRef}
            onScroll={syncTopScroll}
            title="Drag this bar or use Shift + Scroll to move horizontally"
            className="erp-scrollbar overflow-x-auto overflow-y-hidden"
          >
            <div
              style={{ width: scrollWidth }}
              className="h-4"
            />
          </div>
        </div>
      )}

      {/* Main table with bottom scrollbar */}
      <div
        ref={tableScrollRef}
        onScroll={syncTableScroll}
        className="erp-scrollbar overflow-x-auto [will-change:scroll-position]"
      >
        <table
          ref={tableRef}
          className="w-full border-collapse text-base"
          style={{ minWidth }}
        >
          {caption && <caption className="sr-only">{caption}</caption>}

          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-950/70">
              {columns.map((column, columnIndex) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`${cellPadding} text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 ${alignClass[column.align || "left"]
                    } ${column.className || ""} ${stickyFirstColumn && columnIndex === 0
                      ? "sticky left-0 z-20 bg-zinc-950 shadow-[2px_0_5px_rgba(0,0,0,0.3)]"
                      : ""
                    }`}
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
                  {columns.map((column, columnIndex) => (
                    <td
                      key={column.key}
                      className={`${cellPadding} ${stickyFirstColumn && columnIndex === 0
                        ? "sticky left-0 z-10 bg-zinc-900"
                        : ""
                        }`}
                    >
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
                    ref={key === highlightKey ? highlightedRowRef : undefined}
                    data-highlight-row={key === highlightKey ? "true" : undefined}
                    onAnimationEnd={
                      key === highlightKey
                        ? (event) => {
                          if (event.animationName === "directory-row-highlight") {
                            onHighlightEnd?.();
                          }
                        }
                        : undefined
                    }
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
                    className={`border-b border-zinc-800/60 last:border-0 ${interactive
                      ? "cursor-pointer transition-colors duration-150 hover:bg-zinc-800/40 focus:outline-none focus-visible:bg-zinc-800/60"
                      : "transition-colors duration-150 hover:bg-zinc-800/25"
                      } ${key === highlightKey ? "directory-row-highlight" : ""}`}
                  >
                    {columns.map((column, columnIndex) => (
                      <td
                        key={column.key}
                        className={`${cellPadding} align-middle text-sm text-zinc-300 ${alignClass[column.align || "left"]
                          } ${column.className || ""} ${stickyFirstColumn && columnIndex === 0
                            ? "sticky left-0 z-10 bg-zinc-900 shadow-[2px_0_5px_rgba(0,0,0,0.3)]"
                            : ""
                          }`}
                      >
                        {column.render
                          ? column.render(row, index)
                          : row[column.key]}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
