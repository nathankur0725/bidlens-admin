"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import Link from "next/link";

type Document = {
  id: string;
  opportunity_id: string;
  name: string;
  file_size?: number;
  file_type?: string;
  gcs_path?: string;
  download_url?: string;
  created_at: string;
  updated_at?: string;
  // Joined opportunity data
  opportunity?: {
    title: string;
    organization_name?: string;
  };
};

type Opportunity = {
  id: string;
  title: string;
  organization_name?: string;
};

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [opportunityFilter, setOpportunityFilter] = useState("all");

  // Form state
  const [form, setForm] = useState<Partial<Document>>({
    name: "",
    opportunity_id: "",
    file_type: "",
    download_url: "",
  });

  const resetForm = () => {
    setForm({
      name: "",
      opportunity_id: "",
      file_type: "",
      download_url: "",
    });
    setEditingId(null);
    setShowCreateForm(false);
  };

  const loadOpportunities = async () => {
    const { data } = await supabase
      .from("opportunities")
      .select("id, title, organization_name")
      .order("title", { ascending: true })
      .limit(500);
    
    setOpportunities(data || []);
  };

  const loadDocuments = async () => {
    setLoading(true);
    setError(null);
    
    let query = supabase
      .from("documents")
      .select(`
        *,
        opportunity:opportunities (
          title,
          organization_name
        )
      `)
      .order("created_at", { ascending: false });

    if (opportunityFilter !== "all") {
      query = query.eq("opportunity_id", opportunityFilter);
    }

    if (searchTerm) {
      query = query.or(`name.ilike.%${searchTerm}%,file_type.ilike.%${searchTerm}%`);
    }

    const { data, error } = await query.limit(200);

    if (error) {
      setError(error.message);
    } else {
      setDocuments(data || []);
    }
    setLoading(false);
  };

  const createDocument = async () => {
    setError(null);
    
    if (!form.name || !form.opportunity_id) {
      setError("Document name and opportunity are required.");
      return;
    }

    const { error } = await supabase.from("documents").insert([{
      ...form,
      updated_at: new Date().toISOString()
    }]);

    if (error) {
      setError(error.message);
    } else {
      resetForm();
      await loadDocuments();
    }
  };

  const updateDocument = async () => {
    if (!editingId) return;
    
    setError(null);
    const { error } = await supabase
      .from("documents")
      .update({
        ...form,
        updated_at: new Date().toISOString()
      })
      .eq("id", editingId);

    if (error) {
      setError(error.message);
    } else {
      resetForm();
      await loadDocuments();
    }
  };

  const deleteDocument = async (id: string) => {
    if (!confirm("Are you sure you want to delete this document?")) return;
    
    const { error } = await supabase
      .from("documents")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
    } else {
      await loadDocuments();
    }
  };

  const startEdit = (doc: Document) => {
    setForm({
      name: doc.name,
      opportunity_id: doc.opportunity_id,
      file_type: doc.file_type,
      file_size: doc.file_size,
      gcs_path: doc.gcs_path,
      download_url: doc.download_url,
    });
    setEditingId(doc.id);
    setShowCreateForm(true);
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "Unknown size";
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setForm({
      ...form,
      name: form.name || file.name,
      file_type: file.type,
      file_size: file.size,
    });

    // Note: In a real implementation, you would upload the file to your storage service
    // and set the gcs_path and download_url accordingly
    setError("Note: File upload to storage not implemented in this demo. You can manually set the download URL.");
  };

  useEffect(() => {
    loadOpportunities();
    loadDocuments();
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [searchTerm, opportunityFilter]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Documents Management</h1>
            <p className="mt-1 text-sm text-gray-600">Manage opportunity-related documents and files</p>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-blue-600 hover:text-blue-800 text-sm font-medium">
              ← Back to Dashboard
            </Link>
            <button
              onClick={() => setShowCreateForm(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium"
            >
              + New Document
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6 bg-white p-4 rounded-lg shadow border border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Search Documents</label>
              <input
                type="text"
                placeholder="Search by name or file type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Opportunity</label>
              <select
                value={opportunityFilter}
                onChange={(e) => setOpportunityFilter(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              >
                <option value="all">All Opportunities</option>
                {opportunities.map((opp) => (
                  <option key={opp.id} value={opp.id}>
                    {opp.title} {opp.organization_name && `(${opp.organization_name})`}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={loadDocuments}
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
                {editingId ? "Edit Document" : "Add New Document"}
              </h2>
              <button
                onClick={resetForm}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Document Name *</label>
                <input
                  type="text"
                  placeholder="Document name"
                  value={form.name || ""}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Opportunity *</label>
                <select
                  value={form.opportunity_id || ""}
                  onChange={(e) => setForm({ ...form, opportunity_id: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                >
                  <option value="">Select opportunity...</option>
                  {opportunities.map((opp) => (
                    <option key={opp.id} value={opp.id}>
                      {opp.title} {opp.organization_name && `(${opp.organization_name})`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">File Type</label>
                <input
                  type="text"
                  placeholder="e.g., application/pdf, text/plain"
                  value={form.file_type || ""}
                  onChange={(e) => setForm({ ...form, file_type: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">File Size (bytes)</label>
                <input
                  type="number"
                  value={form.file_size || ""}
                  onChange={(e) => setForm({ ...form, file_size: e.target.value ? Number(e.target.value) : undefined })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Download URL</label>
                <input
                  type="url"
                  placeholder="https://example.com/document.pdf"
                  value={form.download_url || ""}
                  onChange={(e) => setForm({ ...form, download_url: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Upload File (Demo)</label>
                <input
                  type="file"
                  onChange={handleFileUpload}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">
                  This will auto-fill name, type, and size. Storage integration required for actual upload.
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={editingId ? updateDocument : createDocument}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md font-medium"
              >
                {editingId ? "Update" : "Add"} Document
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

        {/* Documents List */}
        <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">
              Documents ({documents.length})
            </h3>
          </div>

          {loading ? (
            <div className="p-6 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-600">Loading documents...</p>
            </div>
          ) : documents.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              <p>No documents found.</p>
              <button
                onClick={() => setShowCreateForm(true)}
                className="mt-2 text-blue-600 hover:text-blue-800 font-medium"
              >
                Add your first document
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Document Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Opportunity
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      File Info
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Created
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-8 w-8">
                            <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center">
                              <svg className="h-4 w-4 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                              </svg>
                            </div>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {doc.name}
                            </div>
                            {doc.download_url && (
                              <div className="text-sm text-blue-600">
                                <a 
                                  href={doc.download_url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="hover:text-blue-800"
                                >
                                  Download
                                </a>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {doc.opportunity?.title || "Unknown Opportunity"}
                        </div>
                        {doc.opportunity?.organization_name && (
                          <div className="text-sm text-gray-500">
                            {doc.opportunity.organization_name}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {doc.file_type || "Unknown type"}
                        </div>
                        <div className="text-sm text-gray-500">
                          {formatFileSize(doc.file_size)}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(doc.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium space-x-2">
                        <button
                          onClick={() => startEdit(doc)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          Edit
                        </button>
                        {doc.download_url && (
                          <a
                            href={doc.download_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-green-600 hover:text-green-900"
                          >
                            View
                          </a>
                        )}
                        <button
                          onClick={() => deleteDocument(doc.id)}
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