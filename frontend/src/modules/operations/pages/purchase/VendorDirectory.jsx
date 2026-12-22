
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, RefreshCw, Search, Store } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { fetchAllVendors } from "../../services/vendorService.js";

export default function VendorDirectory() {
  const navigate = useNavigate();

  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // ================================================
  // FETCH ALL VENDORS
  // ================================================

  const loadVendors = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchAllVendors();
      setVendors(data);
    } catch (err) {
      setError(err.message || "Unable to fetch vendors.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVendors();
  }, []);

  // ================================================
  // FILTER VENDORS
  // ================================================

  const filteredVendors = useMemo(() => {
    return vendors.filter((vendor) =>
      vendor.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [vendors, searchTerm]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-5 md:p-8">
      <div className="max-w-7xl mx-auto">

        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/operations/purchase")}
              className="p-2 rounded-lg border border-zinc-800 hover:bg-zinc-800 transition"
            >
              <ArrowLeft size={19} />
            </button>

            <div>
              <div className="flex items-center gap-2">
                <Store size={21} className="text-emerald-400" />
                <h1 className="text-xl md:text-2xl font-semibold">
                  Vendor Directory
                </h1>
              </div>

              <p className="text-sm text-zinc-500 mt-1">
                View all registered vendors.
              </p>
            </div>
          </div>

          <button
            onClick={loadVendors}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-zinc-800 hover:bg-zinc-900 text-sm transition disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* VENDOR TABLE */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">

          {/* TABLE HEADER */}
          <div className="p-4 md:p-5 border-b border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold">Registered Vendors</h2>
              <p className="text-xs text-zinc-500 mt-1">
                {filteredVendors.length} vendor(s) found
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
              />

              <input
                type="text"
                placeholder="Search vendor..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-sm outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          {/* LOADING */}
          {loading && (
            <div className="py-16 text-center text-zinc-500 text-sm">
              <RefreshCw size={22} className="animate-spin mx-auto mb-3" />
              Loading vendors...
            </div>
          )}

          {/* ERROR */}
          {!loading && error && (
            <div className="py-12 text-center">
              <p className="text-red-400 text-sm mb-4">{error}</p>

              <button
                onClick={loadVendors}
                className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm"
              >
                Try Again
              </button>
            </div>
          )}

          {/* TABLE */}
          {!loading && !error && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">

                <thead className="bg-zinc-950/70 text-zinc-400 text-xs uppercase">
                  <tr>
                    <th className="px-5 py-4 font-medium w-24">
                      S.No.
                    </th>

                    <th className="px-5 py-4 font-medium">
                      Vendor Name
                    </th>

                    <th className="px-5 py-4 font-medium text-right">
                      View Details
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-zinc-800">
                  {filteredVendors.map((vendor, index) => (
                    <tr
                      key={vendor._id}
                      className="hover:bg-zinc-800/40 transition"
                    >
                      <td className="px-5 py-4 text-zinc-500">
                        {index + 1}
                      </td>

                      <td className="px-5 py-4 font-medium text-zinc-200">
                        {vendor.name}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() =>
                            navigate(`/operations/purchase/vendors/${vendor._id}`)
                          }
                          className="inline-flex items-center justify-center p-2 rounded-lg border border-zinc-700 hover:border-emerald-500/50 hover:bg-emerald-500/5 text-zinc-300 hover:text-emerald-400 transition"
                          title="View vendor details"
                        >
                          <ArrowRight size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredVendors.length === 0 && (
                    <tr>
                      <td colSpan="3" className="py-16 text-center text-zinc-500">
                        No vendors found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
