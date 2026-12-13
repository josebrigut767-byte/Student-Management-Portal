import { supabase } from '../lib/supabaseClient';

export const API_URL = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details || {};
  }
}

async function authHeader() {
  if (!supabase) return {};
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, { method = 'GET', body, form, raw = false } = {}) {
  const headers = await authHeader();
  let payload;
  if (form) payload = form; // the browser sets the multipart boundary
  else if (body) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: payload });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }
  if (raw && res.ok) return res;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || 'Something went wrong.', res.status, data.details);
  return data;
}

const query = (params = {}) => {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null));
  const s = new URLSearchParams(clean).toString();
  return s ? `?${s}` : '';
};

function studentForm(fields) {
  const fd = new FormData();
  Object.entries(fields).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') fd.append(k, v);
  });
  return fd;
}

// ---- Public ----
export const registerStudent = (f) =>
  request('/auth/register', {
    method: 'POST',
    form: studentForm({
      email: f.email, password: f.password, firstName: f.firstName, surname: f.surname,
      address: f.address, phone: f.phone, gender: f.gender, className: f.className, passport: f.passport,
    }),
  });

// ---- Signed-in user ----
export const getMe = () => request('/auth/me');

// ---- Student ----
export const getMyRecord = () => request('/students/me');
export const updateMyRecord = ({ address, phone, passport }) =>
  request('/students/me', { method: 'PATCH', form: studentForm({ address, phone, passport }) });

// ---- Admin ----
export const getAdminStats = () => request('/admin/stats');
export const listStudents = (params) => request(`/admin/students${query(params)}`);
export const getStudent = (id) => request(`/admin/students/${id}`);
export const updateStudent = (id, fields) =>
  request(`/admin/students/${id}`, { method: 'PATCH', form: studentForm(fields) });
export const deleteStudent = (id) => request(`/admin/students/${id}`, { method: 'DELETE' });

export async function downloadStudentsCsv(params) {
  const res = await request(`/admin/students/export${query(params)}`, { raw: true });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `students-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
