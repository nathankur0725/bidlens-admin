# BidLens Admin Portal

A comprehensive admin portal for managing government contracting opportunities, organizations, and documents.

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Set up Supabase
1. Create a new project at [supabase.com](https://supabase.com)
2. Copy `.env.local.example` to `.env.local` and fill in your Supabase credentials
3. Run the `schema.sql` file in your Supabase SQL editor to create the database tables

### 3. Start Development Server
```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to access the admin portal.

## 📋 Features

### Core Management
- **Opportunities**: Full CRUD for RFPs, grants, and contracts with advanced filtering
- **Organizations**: Manage government agencies, contractors, and other entities  
- **Documents**: File management with upload capabilities and opportunity linking
- **Bulk Operations**: Import/export data via CSV, bulk delete operations

### Admin Features
- **Authentication**: Password-protected admin access with Supabase Auth
- **Search & Filter**: Advanced search across all data types
- **Data Validation**: Form validation and error handling
- **Responsive Design**: Works on desktop and mobile devices

## 🗄️ Database Schema

The system uses three main tables:

### Opportunities
Complete opportunity management with 40+ fields including:
- Basic info (title, description, type, status)
- Organization details (agency, funder, contractor info)
- Financial data (amount ranges, funding purpose)
- Location data (states, regions, delivery areas)
- Contact information and addresses
- NAICS codes, set-asides, eligibility criteria
- Important dates (posted, due dates)
- Full-text search capabilities

### Organizations
- Basic organization info (name, type, location)
- Website and contact details
- Linked to opportunities via foreign keys

### Documents
- File metadata (name, size, type)
- Cloud storage paths and download URLs
- Linked to specific opportunities

## 🔐 Authentication

The admin portal uses Supabase authentication with middleware protection:
- All `/admin` routes require authentication
- Users need `is_admin: true` in their user metadata
- Automatic redirects to login page for unauthorized access

## 📊 Bulk Operations

### Import Data
- CSV format with semicolon-separated array values
- Automatic data type conversion
- Error handling and validation

### Export Data
- Download all data as CSV
- Preserves data types and relationships
- Up to 1,000 records per export

### Sample CSV Format
```csv
source,source_record_id,title,type,status,organization_name,naics_codes,states
sam.gov,12345,Sample RFP,rfp,open,Department of Defense,541511;541512,CA;NY
```

## 🛠️ Development

### File Structure
```
src/app/
├── admin/
│   ├── page.tsx           # Dashboard
│   ├── opportunities/     # Opportunity management
│   ├── organizations/     # Organization management
│   ├── documents/         # Document management
│   └── bulk/             # Bulk operations
├── lib/
│   ├── supabaseClient.ts  # Client-side Supabase
│   └── supabaseAdmin.ts   # Server-side Supabase
├── login/                 # Authentication
└── middleware.ts          # Route protection
```

### Environment Variables
```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

## 🚀 Deployment

1. Deploy to Vercel, Netlify, or your preferred platform
2. Set environment variables in your deployment platform
3. Ensure your Supabase project is configured for production

## 📝 Usage Notes

- **Data Entry**: Use the individual pages for detailed data entry
- **Bulk Import**: Use CSV format for large data imports
- **File Upload**: Document upload requires cloud storage integration
- **Search**: Full-text search works across titles, descriptions, and organization names
- **Filtering**: Use status filters and search to find specific records

## 🔧 Customization

The portal is built with:
- **Next.js 15** with App Router
- **TypeScript** for type safety
- **Tailwind CSS** for styling
- **Supabase** for database and authentication

Modify the schema or add new features by updating the relevant components and database tables.