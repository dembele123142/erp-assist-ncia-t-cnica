import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://cxlwhptbivoruesgjkcp.supabase.co',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN4bHdocHRiaXZvcnVlc2dqa2NwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI0MDg1NDIsImV4cCI6MjA5Nzk4NDU0Mn0.YtojMCPrd59zdAdzcm7lj2qszdapXmShihMfD2t-6Zo'
)
