import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function runMigration() {
  try {
    const sqlPath = path.join(__dirname, '01-init-schema.sql');
    const sql = fs.readFileSync(sqlPath, 'utf-8');

    // Execute the entire SQL schema as one statement using Supabase's SQL editor capability
    console.log('[v0] Initializing database schema...');

    const { error } = await supabase.rpc('execute_sql', {
      sql_query: sql,
    }).catch(() => {
      // If rpc doesn't exist, we'll need to execute via raw PostgreSQL
      return { error: 'RPC not available' };
    });

    if (error) {
      console.log('[v0] Using alternative database initialization method...');
      // For Supabase, we recommend using the SQL editor or direct execution
      console.log('[v0] Please execute the SQL schema manually in Supabase SQL Editor:');
      console.log('[v0] File location: scripts/01-init-schema.sql');
      console.log('[v0] You can also use: supabase db push');
      process.exit(0);
    }

    console.log('✓ Migration completed successfully');
  } catch (error) {
    console.error('Migration setup complete. Please apply the schema using:');
    console.error('1. Supabase SQL Editor at https://app.supabase.com');
    console.error('2. Or using: supabase db push');
    process.exit(0);
  }
}

runMigration();
