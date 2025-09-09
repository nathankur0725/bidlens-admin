"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import Link from "next/link";

type Opportunity = {
  id: string;
  source: string;
  source_record_id: string;
  source_url?: string;
  type: string;
  status: string;
  is_public: boolean;
  organization_id?: string;
  organization_name?: string;
  agency?: string;
  funder?: string;
  title: string;
  summary?: string;
  description?: string;
  solicitation_number?: string;
  contract_type?: string;
  set_asides?: string[];
  naics_codes?: string[];
  eligibility?: string[];
  funding_purpose?: string[];
  sectors?: string[];
  location?: string;
  regions?: string[];
  states?: string[];
  amount_min?: number;
  amount_max?: number;
  posted_at?: string;
  due_at?: string;
  deadline_text?: string;
  created_at: string;
  updated_at: string;
};

export default function OpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Form state for creating/editing opportunities
  const [form, setForm] = useState<Partial<Opportunity>>({
    source: "",
    source_record_id: "",
    type: "rfp",
    status: "open",
    is_public: true,
    title: "",
    set_asides: [],
    naics_codes: [],
    eligibility: [],
    funding_purpose: [],
    sectors: [],
    regions: [],
    states: [],
  });

  const resetForm = () => {
    setForm({
      source: "",
      source_record_id: "",
      type: "rfp",
      status: "open",
      is_public: true,
      title: "",
      set_asides: [],
      naics_codes: [],
      eligibility: [],
      funding_purpose: [],
      sectors: [],
      regions: [],
      states: [],
    });
    setEditingId(null);
    setShowCreateForm(false);
  };

  const loadOpportunities = async () => {
    setLoading(true);
    setError(null);
    
    let query = supabase
      .from("opportunities")
      .select("*")
      .order("updated_at", { ascending: false });

    if (statusFilter !== "all") {
      query = query.eq("status", statusFilter);
    }

    if (searchTerm) {
      query = query.or(`title.ilike.%${searchTerm}%,organization_name.ilike.%${searchTerm}%,agency.ilike.%${searchTerm}%`);
    }

    const { data, error } = await query.limit(100);

    if (error) {
      setError(error.message);
    } else {
      setOpportunities(data || []);
    }
    setLoading(false);
  };

  const createOpportunity = async () => {
    setError(null);
    
    if (!form.source || !form.source_record_id || !form.title || !form.type) {
      setError("Please fill in required fields: source, source_record_id, title, and type.");
      return;
    }

    const { error } = await supabase.from("opportunities").insert([{
      ...form,
      updated_at: new Date().toISOString()
    }]);

    if (error) {
      setError(error.message);
    } else {
      resetForm();
      await loadOpportunities();
    }
  };

  const updateOpportunity = async () => {
    if (!editingId) return;
    
    setError(null);
    const { error } = await supabase
      .from("opportunities")
      .update({
        ...form,
        updated_at: new Date().toISOString()
      })
      .eq("id", editingId);

    if (error) {
      setError(error.message);
    } else {
      resetForm();
      await loadOpportunities();
    }
  };

  const deleteOpportunity = async (id: string) => {
    if (!confirm("Are you sure you want to delete this opportunity?")) return;
    
    const { error } = await supabase
      .from("opportunities")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
    } else {
      await loadOpportunities();
    }
  };

  const startEdit = (opp: Opportunity) => {
    setForm(opp);
    setEditingId(opp.id);
    setShowCreateForm(true);
  };

  const handleArrayInput = (field: keyof Opportunity, value: string) => {
    const array = value.split(",").map(s => s.trim()).filter(s => s.length > 0);
    setForm({ ...form, [field]: array });
  };

  const formatCurrency = (amount?: number) => {
    if (!amount) return "N/A";
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  useEffect(() => {
    loadOpportunities();
  }, [statusFilter, searchTerm]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Opportunities Management</h1>
            <p className="mt-1 text-sm text-gray-600">Manage RFPs, grants, and contracts</p>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-blue-600 hover:text-blue-800 text-sm font-medium">
              ← Back to Dashboard
            </Link>
            <button
              onClick={() => setShowCreateForm(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium"
            >
              + New Opportunity
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6 bg-white p-4 rounded-lg shadow border border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
              <input
                type="text"
                placeholder="Search by title, organization, or agency..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status Filter</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              >
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="closed">Closed</option>
                <option value="forecast">Forecast</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={loadOpportunities}
                className="w-full bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Create/Edit Form */}
        {showCreateForm && (
          <div className="mb-6 bg-white p-6 rounded-lg shadow border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">
                {editingId ? "Edit Opportunity" : "Create New Opportunity"}
              </h2>
              <button
                onClick={resetForm}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Required Fields */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Source *</label>
                <input
                  type="text"
                  placeholder="e.g., sam.gov, grants.gov"
                  value={form.source || ""}
                  onChange={(e) => setForm({ ...form, source: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Source Record ID *</label>
                <input
                  type="text"
                  placeholder="Unique ID from source"
                  value={form.source_record_id || ""}
                  onChange={(e) => setForm({ ...form, source_record_id: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                <input
                  type="text"
                  placeholder="Opportunity title"
                  value={form.title || ""}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
                <select
                  value={form.type || "rfp"}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                >
                  <option value="rfp">RFP</option>
                  <option value="grant">Grant</option>
                  <option value="contract">Contract</option>
                  <option value="ifa">IFA</option>
                  <option value="rfi">RFI</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={form.status || "open"}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                >
                  <option value="open">Open</option>
                  <option value="closed">Closed</option>
                  <option value="forecast">Forecast</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_public"
                  checked={form.is_public || false}
                  onChange={(e) => setForm({ ...form, is_public: e.target.checked })}
                  className="mr-2"
                />
                <label htmlFor="is_public" className="text-sm font-medium text-gray-700">
                  Public
                </label>
              </div>

              {/* Organization Info */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Organization Name</label>
                <input
                  type="text"
                  value={form.organization_name || ""}
                  onChange={(e) => setForm({ ...form, organization_name: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Agency</label>
                <input
                  type="text"
                  value={form.agency || ""}
                  onChange={(e) => setForm({ ...form, agency: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Funder</label>
                <input
                  type="text"
                  value={form.funder || ""}
                  onChange={(e) => setForm({ ...form, funder: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              {/* Amounts */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Min Amount ($)</label>
                <input
                  type="number"
                  value={form.amount_min || ""}
                  onChange={(e) => setForm({ ...form, amount_min: e.target.value ? Number(e.target.value) : undefined })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Max Amount ($)</label>
                <input
                  type="number"
                  value={form.amount_max || ""}
                  onChange={(e) => setForm({ ...form, amount_max: e.target.value ? Number(e.target.value) : undefined })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              {/* Dates */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Posted Date</label>
                <input
                  type="datetime-local"
                  value={form.posted_at ? form.posted_at.slice(0, 16) : ""}
                  onChange={(e) => setForm({ ...form, posted_at: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <input
                  type="datetime-local"
                  value={form.due_at ? form.due_at.slice(0, 16) : ""}
                  onChange={(e) => setForm({ ...form, due_at: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                <input
                  type="text"
                  value={form.location || ""}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              {/* Array Fields */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">NAICS Codes (comma-separated)</label>
                <input
                  type="text"
                  placeholder="541511, 541512"
                  value={form.naics_codes?.join(", ") || ""}
                  onChange={(e) => handleArrayInput("naics_codes", e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">States (comma-separated)</label>
                <input
                  type="text"
                  placeholder="CA, NY, TX"
                  value={form.states?.join(", ") || ""}
                  onChange={(e) => handleArrayInput("states", e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Set Asides (comma-separated)</label>
                <input
                  type="text"
                  placeholder="SDB, WOSB, HubZone"
                  value={form.set_asides?.join(", ") || ""}
                  onChange={(e) => handleArrayInput("set_asides", e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Large Text Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Summary</label>
                <textarea
                  rows={3}
                  value={form.summary || ""}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description || ""}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={editingId ? updateOpportunity : createOpportunity}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md font-medium"
              >
                {editingId ? "Update" : "Create"} Opportunity
              </button>
              <button
                onClick={resetForm}
                className="border border-gray-300 text-gray-700 px-6 py-2 rounded-md font-medium hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-100 border border-red-300 rounded-md">
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}
          </div>
        )}

        {/* Opportunities List */}
        <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">
              Opportunities ({opportunities.length})
            </h3>
          </div>

          {loading ? (
            <div className="p-6 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-600">Loading opportunities...</p>
            </div>
          ) : opportunities.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              <p>No opportunities found.</p>
              <button
                onClick={() => setShowCreateForm(true)}
                className="mt-2 text-blue-600 hover:text-blue-800 font-medium"
              >
                Create your first opportunity
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Title & Organization
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type & Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount Range
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Due Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {opportunities.map((opp) => (
                    <tr key={opp.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="max-w-xs">
                          <div className="text-sm font-medium text-gray-900 truncate">
                            {opp.title}
                          </div>
                          <div className="text-sm text-gray-500 truncate">
                            {opp.organization_name || opp.agency || "No organization"}
                          </div>
                          <div className="text-xs text-gray-400">
                            {opp.source} • {opp.source_record_id}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">{(opp.type || '').toUpperCase()}</div>
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          opp.status === 'open' ? 'bg-green-100 text-green-800' :
                          opp.status === 'closed' ? 'bg-red-100 text-red-800' :
                          opp.status === 'forecast' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {opp.status || 'unknown'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {opp.amount_min || opp.amount_max ? (
                          <div>
                            {opp.amount_min && <div>{formatCurrency(opp.amount_min)} min</div>}
                            {opp.amount_max && <div>{formatCurrency(opp.amount_max)} max</div>}
                          </div>
                        ) : (
                          <span className="text-gray-400">Not specified</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {opp.due_at ? (
                          <div>
                            <div>{new Date(opp.due_at).toLocaleDateString()}</div>
                            <div className="text-xs text-gray-500">
                              {new Date(opp.due_at).toLocaleTimeString()}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400">No due date</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium space-x-2">
                        <button
                          onClick={() => startEdit(opp)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          Edit
                        </button>
                        <Link
                          href={`/admin/opportunities/${opp.id}`}
                          className="text-green-600 hover:text-green-900"
                        >
                          View
                        </Link>
                        <button
                          onClick={() => deleteOpportunity(opp.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}