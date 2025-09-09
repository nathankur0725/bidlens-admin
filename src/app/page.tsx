import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-md w-full space-y-8 text-center">
        <div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">BidLens Admin</h1>
          <p className="text-lg text-gray-600">Opportunity Management System</p>
        </div>
        
        <div className="space-y-4">
          <Link
            href="/admin"
            className="block w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition-colors"
          >
            Enter Admin Dashboard
          </Link>
          
          <Link
            href="/login"
            className="block w-full border border-gray-300 hover:border-gray-400 text-gray-700 font-medium py-3 px-6 rounded-lg transition-colors"
          >
            Admin Login
          </Link>
        </div>
        
        <div className="pt-6 text-sm text-gray-500">
          <p>Manage opportunities, track bids, and analyze performance</p>
        </div>
      </div>
    </div>
  );
}
