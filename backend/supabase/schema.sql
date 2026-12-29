create extension if not exists pgcrypto;

create table if not exists public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  mongo_user_id text not null unique,
  name text not null,
  email text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  mongo_article_id text not null unique,
  mongo_user_id text not null,
  title text not null,
  source_url text,
  source_domain text,
  raw_text text not null,
  content_snippet text,
  query_used text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists articles_mongo_user_id_idx on public.articles (mongo_user_id);
create index if not exists articles_source_domain_idx on public.articles (source_domain);

create table if not exists public.analysis_results (
  id uuid primary key default gen_random_uuid(),
  mongo_analysis_id text not null unique,
  mongo_user_id text not null,
  mongo_article_id text not null,
  input_type text not null,
  verdict text not null check (verdict in ('Real', 'Fake', 'Misleading')),
  credibility_score integer not null check (credibility_score >= 0 and credibility_score <= 100),
  explanation text not null,
  ai_prediction jsonb,
  fact_checks jsonb not null default '[]'::jsonb,
  news_matches jsonb not null default '[]'::jsonb,
  score_breakdown jsonb,
  source_reputation_snapshot jsonb,
  verification_query text,
  analysis_date timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists analysis_results_mongo_user_id_idx on public.analysis_results (mongo_user_id);
create index if not exists analysis_results_mongo_article_id_idx on public.analysis_results (mongo_article_id);
create index if not exists analysis_results_verdict_idx on public.analysis_results (verdict);

create table if not exists public.source_reputation (
  id uuid primary key default gen_random_uuid(),
  domain text not null unique,
  reputation text not null,
  score integer not null check (score >= 0 and score <= 100),
  trusted_source_matches integer not null default 0,
  rationale text,
  last_evaluated_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists source_reputation_score_idx on public.source_reputation (score);
