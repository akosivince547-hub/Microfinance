import { createClient } from '@supabase/supabase-js';

const supa = createClient(
  'https://jwdpuwutumpxfisxhpqi.supabase.co',
  'sb_publishable_GItR1-CwpVFf6fuwDepY7Q_d_inQFLJ'
);

// Run SQL to drop the trigger and function
const sql = `
drop trigger if exists trg_areas_log on areas;
drop function if exists log_collector_change() cascade;
`;

async function run() {
  // We'll use the REST RPC approach - but actually let's try a different method
  // Since the supabase client may not allow raw DDL, let's try the endpoint
  console.log('Attempting to drop trigger...');
  
  // Try using the REST API directly
  const res = await fetch(
    'https://ypbsruxkpjjmbkhflnwh.supabase.com/rest/v1/rpc/exec_sql',
    {
      method: 'POST',
      headers: {
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiNGQ0ZTBmMDgtY2NhZi00NWRlLTg5ZmYtOTI5ZjA5Y2IwY2UwIiwicm9sZSI6IHNhbXB1RW5jb3JlIl19.MagneC3Gj7aLlVXJ5yfsR9BBrLX3FEzKAUCt2Wuvq76',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ sql: sql })
    }
  );
  
  const data = await res.json();
  console.log('Response:', data);
}

run().catch(console.error);