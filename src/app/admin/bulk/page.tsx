"use client";
import { useState, useEffect } from "react";
import { supabase, isSupabaseConfigured } from "../../lib/supabaseClient";
import Link from "next/link";

export default function BulkOperationsPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [csvData, setCsvData] = useState("");
  const [operationType, setOperationType] = useState<"opportunities" | "organizations">("opportunities");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [supabaseReady, setSupabaseReady] = useState(false);

  const clearMessages = () => {
    setError(null);
    setSuccess(null);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError("Please select a CSV file.");
      return;
    }

    setUploadedFile(file);
    
    // Read file content
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setCsvData(content);
      setError(null);
      setSuccess(`File "${file.name}" loaded successfully. Review the data and click Import Data.`);
    };
    reader.onerror = () => {
      setError("Error reading file. Please try again.");
    };
    reader.readAsText(file);
  };

  const handleBulkImport = async () => {
    clearMessages();
    setLoading(true);

    try {
      if (!csvData.trim()) {
        throw new Error("Please provide CSV data to import or upload a CSV file.");
      }

      // Parse CSV data (simple implementation)
      const lines = csvData.trim().split('\n');
      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
      const records = lines.slice(1).map(line => {
        const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
        const record: any = {};
        headers.forEach((header, index) => {
          const value = values[index];
          // Handle different data types
          if (value === '' || value === 'null' || value === 'NULL') {
            record[header] = null;
          } else if (header.includes('amount_') && !isNaN(Number(value))) {
            record[header] = Number(value);
          } else if (header === 'is_public') {
            record[header] = value.toLowerCase() === 'true';
          } else if (header.includes('_at') && value) {
            record[header] = new Date(value).toISOString();
          } else if (header.includes('_codes') || header.includes('_asides') || header.includes('states') || header.includes('regions')) {
            // Handle array fields
            record[header] = value ? value.split(';').map(v => v.trim()) : [];
          } else {
            record[header] = value;
          }
        });
        return record;
      });

      // Insert records
      const result = await new Promise((resolve) => {
        supabase.from(operationType).insert(records).then(resolve);
      });

      const { error: insertError } = result as any;

      if (insertError) {
        throw insertError;
      }

      setSuccess(`Successfully imported ${records.length} ${operationType} records${!supabaseReady ? ' (Demo Mode)' : ''}.`);
      setCsvData("");

    } catch (err: any) {
      setError(err.message || "An error occurred during import.");
    }

    setLoading(false);
  };

  const handleBulkExport = async () => {
    clearMessages();
    setLoading(true);

    try {
      const result = await new Promise((resolve) => {
        supabase.from(operationType).select("*").order("created_at", { ascending: false }).limit(1000).then(resolve);
      });

      const { data, error: fetchError } = result as any;

      if (fetchError) {
        throw fetchError;
      }

      if (!data || data.length === 0) {
        throw new Error("No data found to export.");
      }

      // Convert to CSV
      const headers = Object.keys(data[0]);
      const csvContent = [
        headers.join(','),
        ...data.map(record => 
          headers.map(header => {
            const value = record[header];
            if (Array.isArray(value)) {
              return `"${value.join(';')}"`;
            }
            if (value === null || value === undefined) {
              return '';
            }
            if (typeof value === 'string' && value.includes(',')) {
              return `"${value}"`;
            }
            return String(value);
          }).join(',')
        )
      ].join('\n');

      // Download CSV file
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${operationType}_export_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      setSuccess(`Successfully exported ${data.length} ${operationType} records${!supabaseReady ? ' (Demo Mode)' : ''}.`);

    } catch (err: any) {
      setError(err.message || "An error occurred during export.");
    }

    setLoading(false);
  };

  const handleBulkDelete = async () => {
    clearMessages();

    if (!confirm("Are you sure you want to delete ALL records? This action cannot be undone!")) {
      return;
    }

    if (!confirm("This will permanently delete ALL data. Type 'DELETE ALL' in the next prompt to confirm.")) {
      return;
    }

    const confirmation = prompt("Type 'DELETE ALL' to confirm:");
    if (confirmation !== "DELETE ALL") {
      setError("Bulk delete cancelled - confirmation text did not match.");
      return;
    }

    setLoading(true);

    try {
      const result = await new Promise((resolve) => {
        supabase.from(operationType).delete().neq('id', '00000000-0000-0000-0000-000000000000').then(resolve);
      });

      const { error: deleteError } = result as any;

      if (deleteError) {
        throw deleteError;
      }

      setSuccess(`All ${operationType} records have been deleted${!supabaseReady ? ' (Demo Mode)' : ''}.`);

    } catch (err: any) {
      setError(err.message || "An error occurred during bulk delete.");
    }

    setLoading(false);
  };

  const downloadReUploadableCSV = async () => {
    clearMessages();
    setLoading(true);

    try {
      const result = await new Promise((resolve) => {
        supabase.from(operationType).select("*").order("created_at", { ascending: false }).limit(1000).then(resolve);
      });

      const { data, error: fetchError } = result as any;

      if (fetchError) {
        throw fetchError;
      }

      if (!data || data.length === 0) {
        throw new Error("No data found to export.");
      }

      let csvContent = '';
      let filename = '';

      if (operationType === 'opportunities') {
        // Create CSV in exact upload format
        const headers = [
          'source', 'source_record_id', 'source_url', 'type', 'status', 'is_public',
          'organization_name', 'agency', 'funder', 'title', 'summary', 'description',
          'solicitation_number', 'contract_type', 'location', 'amount_min', 'amount_max',
          'posted_at', 'due_at', 'deadline_text', 'naics_codes', 'states', 'set_asides',
          'eligibility', 'funding_purpose', 'sectors', 'regions'
        ];

        const rows = data.map(opp => [
          opp.source || '',
          opp.source_record_id || '',
          opp.source_url || '',
          opp.type || 'rfp',
          opp.status || 'open',
          opp.is_public ? 'true' : 'false',
          opp.organization_name || '',
          opp.agency || '',
          opp.funder || '',
          `"${(opp.title || '').replace(/"/g, '""')}"`,
          `"${(opp.summary || '').replace(/"/g, '""')}"`,
          `"${(opp.description || '').replace(/"/g, '""')}"`,
          opp.solicitation_number || '',
          opp.contract_type || '',
          `"${(opp.location || '').replace(/"/g, '""')}"`,
          opp.amount_min || '',
          opp.amount_max || '',
          opp.posted_at || '',
          opp.due_at || '',
          `"${(opp.deadline_text || '').replace(/"/g, '""')}"`,
          (opp.naics_codes || []).join(';'),
          (opp.states || []).join(';'),
          (opp.set_asides || []).join(';'),
          (opp.eligibility || []).join(';'),
          (opp.funding_purpose || []).join(';'),
          (opp.sectors || []).join(';'),
          (opp.regions || []).join(';')
        ]);

        csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
        filename = `opportunities_reuploadable_${new Date().toISOString().split('T')[0]}.csv`;

      } else if (operationType === 'organizations') {
        const headers = ['name', 'type', 'location', 'website'];
        const rows = data.map(org => [
          `"${(org.name || '').replace(/"/g, '""')}"`,
          org.type || '',
          `"${(org.location || '').replace(/"/g, '""')}"`,
          org.website || ''
        ]);

        csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
        filename = `organizations_reuploadable_${new Date().toISOString().split('T')[0]}.csv`;
      }

      // Download the file
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      setSuccess(`Successfully downloaded ${data.length} ${operationType} records in re-uploadable format!`);

    } catch (err: any) {
      setError(err.message || "An error occurred during download.");
    }

    setLoading(false);
  };

  const generateSampleCSV = () => {
    if (operationType === "opportunities") {
      return `source,source_record_id,source_url,type,status,is_public,organization_name,agency,funder,title,summary,description,solicitation_number,contract_type,location,amount_min,amount_max,posted_at,due_at,deadline_text,naics_codes,states,set_asides,eligibility,funding_purpose,sectors,regions
sam.gov,DEMO001,https://sam.gov/demo001,rfp,open,true,Department of Defense,DOD,,"Sample IT Services RFP","Comprehensive IT services contract","Full description of IT services requirements including software development, system maintenance, and technical support.",RFP-2024-001,firm_fixed_price,"Washington, DC",50000,500000,2024-01-01T00:00:00Z,2024-12-31T23:59:59Z,December 31 2024 by 11:59 PM EST,541511;541512,CA;NY;DC,SDB;WOSB,small_business,professional_services,technology;consulting,northeast;southeast
grants.gov,DEMO002,https://grants.gov/demo002,grant,open,true,National Science Foundation,NSF,DOE,"Research Innovation Grant","Advanced research funding opportunity","Federal grant program supporting innovative research in emerging technologies and scientific advancement.",GRANT-2024-002,cost_reimbursement,"Multiple Locations",100000,1000000,2024-01-15T00:00:00Z,2024-11-30T23:59:59Z,November 30 2024 by 5:00 PM EST,541715,MA;CA;TX,,university;research_institution,research_development,innovation;science,nationwide`;
    } else {
      return `name,type,location,website
Department of Defense,government,"Washington, DC",https://defense.gov
National Science Foundation,government,"Alexandria, VA",https://nsf.gov
Acme Corporation,contractor,"San Francisco, CA",https://acme.com`;
    }
  };

  useEffect(() => {
    setSupabaseReady(isSupabaseConfigured());
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Bulk Operations</h1>
            <p className="mt-1 text-sm text-gray-600">Import, export, and manage data in bulk</p>
          </div>
          <div>
            <Link href="/admin" className="text-blue-600 hover:text-blue-800 text-sm font-medium">
              ← Back to Dashboard
            </Link>
          </div>
        </div>

        {/* Demo Mode Info */}
        {!supabaseReady && (
          <div className="mb-6 p-4 bg-blue-100 border border-blue-300 rounded-md">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-blue-800">Demo Mode Active</h3>
                <div className="mt-2 text-sm text-blue-700">
                  <p>All operations are working with mock data. For production use with real database, set up Supabase credentials in <code className="bg-blue-200 px-1 rounded">.env.local</code>.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Operation Type Selection */}
        <div className="mb-6 bg-white p-4 rounded-lg shadow border border-gray-200">
          <label className="block text-sm font-medium text-gray-700 mb-2">Data Type</label>
          <div className="flex gap-4">
            <label className="flex items-center">
              <input
                type="radio"
                value="opportunities"
                checked={operationType === "opportunities"}
                onChange={(e) => setOperationType(e.target.value as "opportunities" | "organizations")}
                className="mr-2"
              />
              Opportunities
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                value="organizations"
                checked={operationType === "organizations"}
                onChange={(e) => setOperationType(e.target.value as "opportunities" | "organizations")}
                className="mr-2"
              />
              Organizations
            </label>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-300 rounded-md">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-green-100 border border-green-300 rounded-md">
            <p className="text-green-700">{success}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Bulk Import */}
          <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Bulk Import</h2>
            <p className="text-sm text-gray-600 mb-4">
              Import {operationType} data from CSV format. Make sure your CSV includes the required columns.
            </p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Upload CSV File</label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="csvFileUpload"
                />
                <label htmlFor="csvFileUpload" className="cursor-pointer">
                  <div className="flex flex-col items-center">
                    <svg className="w-12 h-12 text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
                    </svg>
                    <p className="text-sm text-gray-600 mb-1">
                      <span className="font-medium text-blue-600 hover:text-blue-500">Click to upload</span> or drag and drop
                    </p>
                    <p className="text-xs text-gray-500">CSV files only</p>
                    {uploadedFile && (
                      <p className="text-sm text-green-600 mt-2">
                        ✓ {uploadedFile.name} ({(uploadedFile.size / 1024).toFixed(1)} KB)
                      </p>
                    )}
                  </div>
                </label>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">CSV Data (or paste directly)</label>
              <textarea
                rows={8}
                value={csvData}
                onChange={(e) => setCsvData(e.target.value)}
                placeholder={`Upload a CSV file above or paste your CSV data here...\n\nSample format:\n${generateSampleCSV()}`}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm font-mono"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleBulkImport}
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-md font-medium"
              >
                {loading ? "Importing..." : "Import Data"}
              </button>
              <button
                onClick={() => setCsvData(generateSampleCSV())}
                className="border border-gray-300 text-gray-700 px-4 py-2 rounded-md font-medium hover:bg-gray-50"
              >
                Load Sample
              </button>
            </div>

            <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
              <p className="text-yellow-800 text-sm">
                <strong>Important:</strong> For array fields (naics_codes, states, set_asides, etc.), 
                separate values with semicolons (;). For dates, use ISO format (YYYY-MM-DDTHH:MM:SSZ).
              </p>
            </div>
          </div>

          {/* Bulk Export */}
          <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Bulk Export & Download</h2>
            <p className="text-sm text-gray-600 mb-4">
              Download all {operationType} data in CSV format that can be re-uploaded to add new entries.
            </p>

            <div className="space-y-3">
              <button
                onClick={handleBulkExport}
                disabled={loading}
                className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-4 py-2 rounded-md font-medium"
              >
                {loading ? "Exporting..." : `Download ${operationType} CSV`}
              </button>

              <button
                onClick={downloadReUploadableCSV}
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-md font-medium"
              >
                {loading ? "Preparing..." : `Download Re-uploadable Format`}
              </button>
            </div>

            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
              <p className="text-blue-800 text-sm">
                <strong>Two formats available:</strong><br/>
                • <strong>Full Export:</strong> All fields for backup<br/>
                • <strong>Re-uploadable:</strong> Clean format for re-importing new entries
              </p>
            </div>
          </div>

          {/* Data Statistics */}
          <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Data Statistics</h2>
            <div className="space-y-3">
              <DataStats table="opportunities" label="Opportunities" />
              <DataStats table="organizations" label="Organizations" />
              <DataStats table="documents" label="Documents" />
            </div>
          </div>

          {/* Danger Zone */}
          <div className="bg-white p-6 rounded-lg shadow border border-red-200">
            <h2 className="text-xl font-semibold text-red-900 mb-4">Danger Zone</h2>
            <p className="text-sm text-red-600 mb-4">
              Permanently delete all {operationType} data. This action cannot be undone.
            </p>

            <button
              onClick={handleBulkDelete}
              disabled={loading}
              className="bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white px-4 py-2 rounded-md font-medium"
            >
              {loading ? "Deleting..." : `Delete All ${operationType}`}
            </button>

            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-red-800 text-sm">
                <strong>Warning:</strong> This will permanently delete ALL {operationType} records 
                and cannot be undone. Make sure to export your data first if needed.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Component to show data statistics
function DataStats({ table, label }: { table: string; label: string }) {
  const [count, setCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const loadCount = async () => {
    try {
      // Use our mock data for demo
      const result = await new Promise((resolve) => {
        supabase.from(table).select("*").then(resolve);
      });
      
      const { data, error } = result as any;
      
      if (error) throw error;
      setCount(data ? data.length : 0);
    } catch (err) {
      setCount(0);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadCount();
  }, [table]);

  return (
    <div className="flex justify-between items-center">
      <span className="text-sm font-medium text-gray-700">{label}</span>
      <span className="text-sm text-gray-900">
        {loading ? "Loading..." : count !== null ? count.toString() : "0"}
      </span>
    </div>
  );
}