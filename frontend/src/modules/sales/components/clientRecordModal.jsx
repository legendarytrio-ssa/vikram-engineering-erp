import { useEffect, useRef, useState } from "react";

import salesApi from "../services/salesApi";

export default function ClientRecordsModal({
  client,
  type,
  endpoint,
  columns,
  onClose,
  onRowClick,
}) {
  const dialogRef = useRef(null);

  const [records, setRecords] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const fetchRecords = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await salesApi.get(endpoint, {
          params: { page, limit: 25, search },
          signal: controller.signal,
        });

        const data = response.data || {};
        setRecords(Array.isArray(data.items) ? data.items : []);
        setTotalPages(Math.max(1, Number(data.totalPages) || 1));
      } catch (err) {
        if (err.code !== "ERR_CANCELED" && err.name !== "AbortError") {
          console.error("Failed to fetch client records:", err);
          setError("Failed to load records.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchRecords();

    return () => controller.abort();
  }, [endpoint, page, search]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleRowKeyDown = (event, record) => {
    if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) {
      return;
    }
    event.preventDefault();
    onRowClick?.(record);
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-[95%] max-w-5xl rounded-2xl border border-zinc-800 bg-zinc-950 p-0 text-white shadow-2xl backdrop:bg-black/75"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-800 p-5">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold">Client {type}</h2>
          <p className="mt-1 truncate text-sm text-zinc-400">{client.name}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded-lg bg-zinc-800 px-3 py-2 text-zinc-400 transition hover:bg-zinc-700 hover:text-white"
        >
          ✕
        </button>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-3 p-5">
        <input
          type="text"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder={`Search ${type.toLowerCase()}...`}
          className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm text-zinc-100 outline-none focus:border-blue-500"
        />

        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-5 py-2 text-sm text-white transition hover:bg-blue-500"
        >
          Search
        </button>
      </form>

      {/* Records */}
      <div className="erp-scrollbar max-h-[55vh] overflow-auto px-5">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="sticky top-0 bg-zinc-950 text-xs uppercase text-zinc-400">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className="px-4 py-3">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="p-8 text-center text-zinc-400">
                  Loading...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={columns.length} className="p-8 text-center text-red-400">
                  {error}
                </td>
              </tr>
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-8 text-center text-zinc-400">
                  No records found.
                </td>
              </tr>
            ) : (
              records.map((record) => (
                <tr
                  key={record._id}
                  onClick={onRowClick ? () => onRowClick(record) : undefined}
                  onKeyDown={onRowClick ? (event) => handleRowKeyDown(event, record) : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  className={`border-b border-zinc-800 hover:bg-zinc-900 ${
                    onRowClick ? "cursor-pointer focus:outline-none focus-visible:bg-zinc-900" : ""
                  }`}
                >
                  {columns.map((column) => (
                    <td key={column.key} className="px-4 py-3">
                      {column.render
                        ? column.render(record)
                        : record[column.key] ?? "—"}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between border-t border-zinc-800 p-5">
        <button
          type="button"
          disabled={page === 1 || loading}
          onClick={() => setPage((prev) => prev - 1)}
          className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-200 transition hover:border-zinc-600 disabled:opacity-40"
        >
          Previous
        </button>

        <span className="text-sm text-zinc-400">
          Page {page} of {totalPages}
        </span>

        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((prev) => prev + 1)}
          className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-200 transition hover:border-zinc-600 disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </dialog>
  );
}
