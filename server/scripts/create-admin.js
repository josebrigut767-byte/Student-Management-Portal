// Creates an administrator account. Admins can ONLY be created this way (or directly in Supabase).
// 1) Temporarily add ADMIN_EMAIL and ADMIN_PASSWORD to the root .env
// 2) npm --prefix server run create-admin
// 3) Delete those two lines from .env
let supabaseAdmin;
try {
  ({ supabaseAdmin } = await import('../src/config/supabase.js'));
} catch (e) {
  console.error(`✗ ${e.message}`);
  process.exit(1);
}

const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || '';

if (!email || !password) {
  console.error('✗ Add ADMIN_EMAIL and ADMIN_PASSWORD to the root .env first, then run this again.');
  process.exit(1);
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
  console.error('✗ ADMIN_EMAIL is not a valid email address.');
  process.exit(1);
}
if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
  console.error('✗ Admin passwords need at least 10 characters, including a letter and a number.');
  process.exit(1);
}

const { data, error } = await supabaseAdmin.auth.admin.createUser({ email, password, email_confirm: true });
if (error) {
  console.error(`✗ Could not create the user: ${error.message}`);
  process.exit(1);
}

// The sign-up trigger creates a student profile; upgrade it to admin
const { error: roleError } = await supabaseAdmin
  .from('user_profiles')
  .upsert({ user_id: data.user.id, role: 'admin' }, { onConflict: 'user_id' });
if (roleError) {
  await supabaseAdmin.auth.admin.deleteUser(data.user.id); // do not leave a half-made account
  console.error(`✗ Could not assign the admin role: ${roleError.message}`);
  process.exit(1);
}

console.log(`✓ Administrator created: ${email}`);
console.log('  Now DELETE ADMIN_EMAIL and ADMIN_PASSWORD from your .env file.');
