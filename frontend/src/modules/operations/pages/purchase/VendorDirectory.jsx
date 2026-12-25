
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  RefreshCw,
  Search,
  Store,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  fetchAllVendors,
  createVendor,
} from "../../services/vendorService.js";

const initialVendorForm = {
  name: "",
  description: "",
  email: "",
  phoneNumber: "",
  state: "",
  stateCode: "",
  address: "",
  gstin: "",
};

export default function VendorDirectory() {
  const navigate = useNavigate();

  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [vendorForm, setVendorForm] = useState(initialVendorForm);
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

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
    const search = searchTerm.trim().toLowerCase();

    return vendors.filter((vendor) =>
      [vendor.name, vendor.gstin].some((value) =>
        value?.toLowerCase().includes(search)
      )
    );
  }, [vendors, searchTerm]);

  // ================================================
  // CREATE VENDOR FORM
  // ================================================

  const handleVendorFormChange = (e) => {
    const { name, value } = e.target;

    setVendorForm((prev) => ({
      ...prev,
      [name]: name === "gstin" ? value.toUpperCase() : value,
    }));
  };

  const closeCreateModal = () => {
    if (creating) return;

    setShowCreateModal(false);
    setVendorForm(initialVendorForm);
    setFormError("");
  };

  const handleCreateVendor = async (e) => {
    e.preventDefault();

    setFormError("");
    setSuccessMessage("");

    if (!vendorForm.name.trim()) {
      setFormError("Vendor name is required.");
      return;
    }

    try {
      setCreating(true);

      const payload = {
        name: vendorForm.name.trim(),
        description: vendorForm.description.trim(),
        email: vendorForm.email.trim(),
        phoneNumber: vendorForm.phoneNumber.trim(),
        state: vendorForm.state.trim(),
        stateCode: vendorForm.stateCode.trim(),
        address: vendorForm.address.trim(),
        gstin: vendorForm.gstin.trim().toUpperCase(),
      };

      await createVendor(payload);

      setShowCreateModal(false);
      setVendorForm(initialVendorForm);
      setSuccessMessage("Vendor created successfully.");

      await loadVendors();
    } catch (err) {
      setFormError(
        err.message || "Unable to create vendor."
      );
    } finally {
      setCreating(false);
    }
  };

  // ================================================
  // REUSABLE INPUT STYLE
  // ================================================

  const inputClass =
    "w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm text-zinc-200 outline-none focus:border-emerald-500 transition placeholder:text-zinc-600";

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
                View and manage registered vendors.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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

            <button
              onClick={() => {
                setFormError("");
                setSuccessMessage("");
                setShowCreateModal(true);
              }}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-medium text-sm transition"
            >
              <Plus size={17} />
              Create New Vendor
            </button>
          </div>
        </div>

        {/* SUCCESS MESSAGE */}
        {successMessage && (
          <div className="mb-5 p-3 rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 text-sm">
            {successMessage}
          </div>
        )}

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
                placeholder="Search by name or GSTIN..."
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

                    <th className="px-5 py-4 font-medium">
                      GSTIN Number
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

                      <td className="px-5 py-4 text-zinc-400 font-mono text-xs">
                        {vendor.gstin || "—"}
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
                      <td colSpan="4" className="py-16 text-center text-zinc-500">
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

      {/* ================================================
          CREATE VENDOR MODAL
      ================================================ */}

      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeCreateModal}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div className="flex items-center justify-between p-5 border-b border-zinc-800 sticky top-0 bg-zinc-900 z-10">
              <div>
                <h2 className="text-lg font-semibold">
                  Create New Vendor
                </h2>
                <p className="text-xs text-zinc-500 mt-1">
                  Enter the vendor's basic information.
                </p>
              </div>

              <button
                onClick={closeCreateModal}
                disabled={creating}
                className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            {/* FORM */}
            <form onSubmit={handleCreateVendor} className="p-5 space-y-5">

              {/* BASIC DETAILS */}
              <div>
                <h3 className="text-sm font-semibold text-emerald-400 mb-3">
                  Basic Information
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      Vendor Name <span className="text-red-400">*</span>
                    </label>
                    <input
                      name="name"
                      value={vendorForm.name}
                      onChange={handleVendorFormChange}
                      placeholder="Enter vendor name"
                      className={inputClass}
                      required
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      Description
                    </label>
                    <textarea
                      name="description"
                      value={vendorForm.description}
                      onChange={handleVendorFormChange}
                      placeholder="Short description about the vendor"
                      rows={2}
                      className={`${inputClass} resize-none`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={vendorForm.email}
                      onChange={handleVendorFormChange}
                      placeholder="vendor@example.com"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      name="phoneNumber"
                      value={vendorForm.phoneNumber}
                      onChange={handleVendorFormChange}
                      placeholder="Enter phone number"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-zinc-800" />

              {/* ADDRESS DETAILS */}
              <div>
                <h3 className="text-sm font-semibold text-emerald-400 mb-3">
                  Address Information
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      Address
                    </label>
                    <textarea
                      name="address"
                      value={vendorForm.address}
                      onChange={handleVendorFormChange}
                      placeholder="Enter complete address"
                      rows={2}
                      className={`${inputClass} resize-none`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      State
                    </label>
                    <input
                      name="state"
                      value={vendorForm.state}
                      onChange={handleVendorFormChange}
                      placeholder="Enter state"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      State Code
                    </label>
                    <input
                      name="stateCode"
                      value={vendorForm.stateCode}
                      onChange={handleVendorFormChange}
                      placeholder="Enter state code"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-zinc-800" />

              {/* TAX DETAILS */}
              <div>
                <h3 className="text-sm font-semibold text-emerald-400 mb-3">
                  Tax Information
                </h3>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">
                    GSTIN Number
                  </label>
                  <input
                    name="gstin"
                    value={vendorForm.gstin}
                    onChange={handleVendorFormChange}
                    placeholder="Enter 15-character GSTIN"
                    maxLength={15}
                    className={inputClass}
                  />
                </div>
              </div>

              {formError && (
                <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                  {formError}
                </p>
              )}

              {/* ACTIONS */}
              <div className="flex justify-end gap-3 pt-2 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={closeCreateModal}
                  disabled={creating}
                  className="px-4 py-2.5 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-sm transition disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={creating}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-medium text-sm transition disabled:opacity-50"
                >
                  {creating ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      Create Vendor
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
