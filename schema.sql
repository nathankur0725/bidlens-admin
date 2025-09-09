-- BidLens Admin Database Schema
-- Run this in your Supabase SQL editor to create the complete schema

-- Organizations table
create table public.organizations (
  id uuid not null default gen_random_uuid (),
  name text not null,
  type text null,
  location text null,
  website text null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  constraint organizations_pkey primary key (id)
) TABLESPACE pg_default;

-- Opportunities table with full schema
create table public.opportunities (
  id uuid not null default gen_random_uuid (),
  source text not null,
  source_record_id text not null,
  source_url text null,
  type text not null,
  status text not null default 'open'::text,
  is_public boolean not null default true,
  organization_id uuid null,
  organization_name text null,
  agency text null,
  funder text null,
  title text not null,
  summary text null,
  description text null,
  solicitation_number text null,
  contract_type text null,
  set_asides text[] null default '{}'::text[],
  naics_codes text[] null default '{}'::text[],
  eligibility text[] null default '{}'::text[],
  funding_purpose text[] null default '{}'::text[],
  sectors text[] null default '{}'::text[],
  location text null,
  regions text[] null default '{}'::text[],
  states text[] null default '{}'::text[],
  amount_min numeric null,
  amount_max numeric null,
  posted_at timestamp with time zone null,
  due_at timestamp with time zone null,
  deadline_text text null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  search_vector tsvector GENERATED ALWAYS as (
    to_tsvector(
      'english'::regconfig,
      (
        (
          (
            (
              (
                (
                  (
                    (
                      (
                        (COALESCE(title, ''::text) || ' '::text) || COALESCE(summary, ''::text)
                      ) || ' '::text
                    ) || COALESCE(description, ''::text)
                  ) || ' '::text
                ) || COALESCE(organization_name, ''::text)
              ) || ' '::text
            ) || COALESCE(agency, ''::text)
          ) || ' '::text
        ) || COALESCE(funder, ''::text)
      )
    )
  ) STORED null,
  contact_info_name text null,
  contact_info_email text null,
  contact_info_phone text null,
  contact_info_fax text null,
  contact_info_address_line text null,
  contact_info_city text null,
  contact_info_province text null,
  contact_info_postal_code text null,
  contact_info_country text null,
  regions_of_opportunity text null,
  regions_of_delivery text null,
  organization_address_line text null,
  organization_address_city text null,
  organization_address_province text null,
  organization_address_postal_code text null,
  organization_address_country text null,
  attachments_from_source text[] null,
  procurement_method text null,
  selection_criteria text null,
  constraint opportunities_pkey primary key (id),
  constraint opportunities_source_source_record_id_key unique (source, source_record_id),
  constraint opportunities_organization_id_fkey foreign KEY (organization_id) references organizations (id) on delete set null,
  constraint opportunities_check check (
    (
      (amount_min is null)
      or (amount_max is null)
      or (amount_min <= amount_max)
    )
  ),
  constraint opportunities_status_check check (
    (
      status = any (
        array[
          'open'::text,
          'closed'::text,
          'forecast'::text,
          'archived'::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

-- Documents table
create table public.documents (
  id uuid not null default gen_random_uuid (),
  opportunity_id uuid not null,
  name text not null,
  file_size bigint null,
  file_type text null,
  gcs_path text null,
  download_url text null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone null,
  constraint documents_pkey primary key (id),
  constraint documents_opportunity_id_fkey foreign KEY (opportunity_id) references opportunities (id) on delete CASCADE
) TABLESPACE pg_default;

-- Indexes for opportunities
create index IF not exists idx_opps_due_at on public.opportunities using btree (due_at) TABLESPACE pg_default;
create index IF not exists idx_opps_posted_at on public.opportunities using btree (posted_at) TABLESPACE pg_default;
create index IF not exists idx_opps_type_status on public.opportunities using btree (type, status) TABLESPACE pg_default;
create index IF not exists idx_opps_search on public.opportunities using gin (search_vector) TABLESPACE pg_default;
create index IF not exists idx_opps_naics on public.opportunities using gin (naics_codes) TABLESPACE pg_default;
create index IF not exists idx_opps_set_asides on public.opportunities using gin (set_asides) TABLESPACE pg_default;
create index IF not exists idx_opps_states on public.opportunities using gin (states) TABLESPACE pg_default;
create index IF not exists idx_opps_regions on public.opportunities using gin (regions) TABLESPACE pg_default;

-- Index for documents
create index IF not exists idx_docs_opportunity_id on public.documents using btree (opportunity_id) TABLESPACE pg_default;

-- Enable Row Level Security
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

-- Create policies for authenticated users (adjust as needed)
CREATE POLICY "Enable all operations for authenticated users" ON public.opportunities FOR ALL USING (true);
CREATE POLICY "Enable all operations for authenticated users" ON public.organizations FOR ALL USING (true);
CREATE POLICY "Enable all operations for authenticated users" ON public.documents FOR ALL USING (true);