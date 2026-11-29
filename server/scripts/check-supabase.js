// Run with: npm --prefix server run check:db
const ok = (m) => console.log(`  ✓ ${m}`);
const bad = (m) => { console.log(`  ✗ ${m}`); process.exitCode = 1; };

console.log('Checking Supabase setup...');
let supabaseAdmin, env;
try {
  ({ env } = await import('../src/config/env.js'));
  ({ supabaseAdmin } = await import('../src/config/supabase.js'));
  ok('.env values found');
} catch (e) {
  bad(e.message);
  process.exit(1);
}

for (const table of ['students', 'user_profiles']) {
  const { error } = await supabaseAdmin.from(table).select('id', { head: true, count: 'exact' });
  error ? bad(`Table "${table}": ${error.message}`) : ok(`Table "${table}" exists`);
}
const stats = await supabaseAdmin.rpc('get_student_stats');
stats.error ? bad(`Function get_student_stats: ${stats.error.message}`) : ok('Function get_student_stats works');

const bucket = await supabaseAdmin.storage.getBucket(env.passportBucket);
if (bucket.error) bad(`Storage bucket "${env.passportBucket}": ${bucket.error.message}`);
else bucket.data.public ? bad('Bucket is PUBLIC. It must be private.') : ok(`Bucket "${env.passportBucket}" exists and is private`);

console.log(process.exitCode ? '\nSome checks failed. Re-run database/schema.sql and check your keys.' : '\nAll checks passed.');
