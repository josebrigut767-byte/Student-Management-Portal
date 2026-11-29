import { supabaseAdmin } from '../config/supabase.js';
import { HttpError } from '../utils/httpError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Verifies the Supabase access token, then loads the user's role from the database.
// The role is never taken from the token or from user-editable metadata.
export const requireAuth = asyncHandler(async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Please sign in to continue.');

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) throw new HttpError(401, 'Your session has expired. Please sign in again.');

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('user_profiles')
    .select('role')
    .eq('user_id', data.user.id)
    .maybeSingle();
  if (profileError) {
    console.error(profileError);
    throw new HttpError(500, 'Could not verify your account.');
  }
  if (!profile) throw new HttpError(403, 'No account profile was found for this user.');

  req.user = { id: data.user.id, email: data.user.email, role: profile.role };
  next();
});

export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role)
    ? next()
    : next(new HttpError(403, 'You do not have permission to do that.'));
