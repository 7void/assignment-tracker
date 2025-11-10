const RAW_API_URL = import.meta.env.VITE_API_URL as string;
// Ensure no trailing slash on base
const API_URL = RAW_API_URL.replace(/\/$/, '');

// Derive a human-friendly title from an S3 key like `submissions/Project_Plan.pdf`
function deriveTitleFromKey(key?: string | null): string | undefined {
  if (!key) return undefined;
  try {
    const last = decodeURIComponent(key).split('/').pop() || '';
    if (!last) return undefined;
    const base = last.includes('.') ? last.substring(0, last.lastIndexOf('.')) : last;
    const pretty = base.replace(/[\-_]+/g, ' ').trim();
    // Capitalize first letter of each word
    return pretty.replace(/\b\w/g, (m) => m.toUpperCase());
  } catch {
    return undefined;
  }
}

// Mask helper for tokens in logs
function maskToken(tok?: string | null) {
  if (!tok) return '(none)';
  if (tok.length <= 10) return tok.replace(/./g, '*');
  return tok.slice(0, 5) + '…' + tok.slice(-5);
}

export interface AssignmentBody {
  title: string;
  description?: string;
  dueDate?: string; // ISO
  s3Key?: string; // optional when creating
}

export interface Assignment {
  id: string;
  title: string;
  description?: string;
  dueDate?: string;
  fileKey?: string; // optional pointer to uploaded assignment file
}

export interface Submission {
  assignmentId: string;
  studentId: string;
  submittedAt: string;
  fileKey: string;
  grade?: number;
  feedback?: string;
}

export interface GradeEntry {
  assignmentId: string;
  grade: number;
  feedback?: string;
  assignmentTitle?: string;
}

// (Local storage helpers removed — now using backend for data)

// ---------- Upload/Download via Lambda Function URL ----------
export async function getUploadUrl(
  folder: 'assignments' | 'submissions',
  filename: string,
  mime: string,
  idToken: string
): Promise<{ key: string; url: string }> {
  // [DEBUG] entry log
  // eslint-disable-next-line no-console
  console.log('[DEBUG] getUploadUrl() entered', { folder, filename, mime, API_URL });
  const res = await fetch(`${API_URL}/upload-url`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ folder, filename, mime }),
  });
  if (!res.ok) throw new Error(`Failed to get upload URL: ${res.status}`);
  return res.json();
}

export async function putFile(signedUrl: string, file: File): Promise<true> {
  const res = await fetch(signedUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type },
    body: file,
  });
  if (!res.ok) throw new Error(`Failed to upload file: ${res.status}`);
  return true;
}

export async function getDownloadUrl(key: string): Promise<{ url: string }> {
  // [DEBUG] entry log
  // eslint-disable-next-line no-console
  console.log('[DEBUG] getDownloadUrl() entered', { key, API_URL });
  const res = await fetch(`${API_URL}/download-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key }),
  });
  if (!res.ok) throw new Error(`Failed to get download URL: ${res.status}`);
  return res.json();
}

// ---------- Backend data via Function URL ----------
function buildUrl(path: string): string {
  // path expected like '/assignment/list'
  return `${API_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

async function postJSON<T>(path: string, body?: any, token?: string | null): Promise<T> {
  const url = buildUrl(path);
  const method = 'POST';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const requestInit: RequestInit = {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  };

  // [DEBUG] function entry and request details
  // eslint-disable-next-line no-console
  console.log('[DEBUG] postJSON() entered', {
    url,
    method,
    headers: {
      ...headers,
      ...(headers.Authorization ? { Authorization: `Bearer ${maskToken(token)}` } : {}),
    },
    bodyBeforeStringify: body ?? null,
  });

  let res: Response;
  try {
    res = await fetch(url, requestInit);
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error('[DEBUG] postJSON() network error', {
      url,
      method,
      errorName: err?.name,
      message: err?.message,
      isTypeError: err instanceof TypeError,
    });
    throw err;
  }

  // [DEBUG] response status + text (from clone)
  try {
    const text = await res.clone().text();
    // eslint-disable-next-line no-console
    console.log('[DEBUG] postJSON() response', { url, status: res.status, ok: res.ok, text: text?.slice(0, 500) });
  } catch {
    // eslint-disable-next-line no-console
    console.log('[DEBUG] postJSON() response (no text available)', { url, status: res.status, ok: res.ok });
  }

  if (!res.ok) {
    let msg: string | undefined;
    try { msg = await res.text(); } catch {}
    throw new Error(`${url} failed: ${res.status}${msg ? ` - ${msg.slice(0,200)}` : ''}`);
  }
  return res.json() as Promise<T>;
}

export async function listAssignments(accessToken: string) {
  // [DEBUG] entry for listAssignments
  // eslint-disable-next-line no-console
  console.log('[DEBUG] listAssignments() called', { tokenPresent: !!accessToken, tokenMasked: maskToken(accessToken) });
  // Teacher vs student body
  const email = localStorage.getItem('email');
  const teacherEmail = 'sohamb2005@gmail.com';
  const isTeacher = email === teacherEmail;
  const body = isTeacher ? { userId: email } : { mode: 'all' };
  // eslint-disable-next-line no-console
  console.log('[DEBUG] listAssignments() request body', body);
  const raw = await postJSON<any[]>('/assignment/list', body, accessToken);
  // Normalize to our Assignment shape: ensure `id` exists (fallback to assignmentId) and map common alt keys
  const normalized: Assignment[] = raw.map((it, idx) => {
    const id = it?.id ?? it?.assignmentId ?? it?.assignmentID ?? it?.pk ?? it?.key;
    const title = it?.title ?? it?.name ?? `Untitled ${idx+1}`;
    const description = it?.description;
    const dueDate = it?.dueDate ?? it?.due_date ?? it?.due;
    const fileKey = it?.fileKey ?? it?.s3Key ?? it?.assignmentKey;
    if (!id) {
      // eslint-disable-next-line no-console
      console.warn('[DEBUG] listAssignments() item missing id-like field', it);
    }
    return { id, title, description, dueDate, fileKey } as Assignment;
  });
  // eslint-disable-next-line no-console
  console.log('[DEBUG] listAssignments() normalized', { count: normalized.length, sample: normalized.slice(0,3) });
  return normalized;
}

export async function createAssignment(accessToken: string, body: AssignmentBody) {
  // [DEBUG] entry for createAssignment
  // eslint-disable-next-line no-console
  console.log('[DEBUG] createAssignment() called', { tokenPresent: !!accessToken, tokenMasked: maskToken(accessToken), body, s3Key: body?.s3Key });
  const userId = localStorage.getItem('email');
  return postJSON<Assignment>('/assignment/create', { ...body, userId }, accessToken);
}

export async function getSubmissions(accessToken: string, assignmentId: string) {
  // [DEBUG]
  // eslint-disable-next-line no-console
  console.log('[DEBUG] getSubmissions() called', { assignmentId });
  const raw = await postJSON<any[]>('/submission/list', { assignmentId }, accessToken);
  // eslint-disable-next-line no-console
  console.log('[DEBUG] getSubmissions() raw', { count: raw?.length ?? 0, sample: raw?.slice?.(0,3) });
  const normalized: Submission[] = (raw || []).map((s: any) => ({
    assignmentId: s.assignmentId ?? s.assignmentID ?? s.assignment_id ?? s.aid,
    studentId: s.studentId ?? s.userId ?? s.email ?? s.uid,
    submittedAt: s.submittedAt ?? s.submitted_at ?? s.createdAt ?? s.created_at ?? new Date().toISOString(),
    fileKey: s.fileKey ?? s.s3Key ?? s.key ?? s.path,
    grade: s.grade,
    feedback: s.feedback,
  }));
  // eslint-disable-next-line no-console
  console.log('[DEBUG] getSubmissions() normalized', { count: normalized.length, sample: normalized.slice(0,3) });
  return normalized;
}

export async function recordSubmission(accessToken: string, assignmentId: string, studentId: string, fileKey: string) {
  const userId = localStorage.getItem('email');
  const payload = {
    assignmentId,
    // Many backends standardize on userId; include both for compatibility
    userId,
    studentId,
    // Some backends expect s3Key instead of fileKey
    s3Key: fileKey,
    fileKey,
    submittedAt: new Date().toISOString(),
  };
  // eslint-disable-next-line no-console
  console.log('[DEBUG] recordSubmission() payload', payload);
  return postJSON<{ success: true }>('/submission/create', payload, accessToken);
}

export async function gradeSubmission(
  accessToken: string,
  assignmentId: string,
  studentId: string,
  grade: number,
  feedback: string
) {
  return postJSON<Submission>('/submission/grade', { assignmentId, studentId, grade, feedback }, accessToken);
}

export async function myGrades(accessToken: string) {
  const studentId = localStorage.getItem('email');
  if (!studentId) return [];
  const [subs, assignments] = await Promise.all([
    submissionsOfStudent(accessToken, studentId),
    listAssignments(accessToken),
  ]);
  const graded = subs.filter((s) => typeof s.grade === 'number');
  const byId = new Map<string, string>();
  const byFileKey = new Map<string, { id: string; title: string }>();
  for (const a of assignments as any[]) {
    if (a?.id) byId.set(a.id, a.title);
    const fk = (a as any).fileKey;
    if (fk) byFileKey.set(fk, { id: a.id, title: a.title });
  }
  const result: GradeEntry[] = graded.map((s) => {
    let id = s.assignmentId;
    let title = (id && byId.get(id)) || undefined;
    if (!title && (s as any).fileKey) {
      const hit = byFileKey.get((s as any).fileKey);
      if (hit) { id = hit.id; title = hit.title; }
    }
    // Fallback: derive from the student's submission key "submissions/<name>.ext"
    if (!title) {
      title = deriveTitleFromKey((s as any).fileKey || (s as any).s3Key);
    }
    return {
      assignmentId: id,
      grade: s.grade as number,
      feedback: s.feedback,
      assignmentTitle: title,
    } as GradeEntry;
  });
  // eslint-disable-next-line no-console
  console.log('[DEBUG] myGrades() joined with assignments', { count: result.length, sample: result.slice(0,3) });
  return result;
}

export async function submissionsOfStudent(accessToken: string, studentId: string) {
  // [DEBUG] submissionsOfStudent entered
  // eslint-disable-next-line no-console
  console.log('[DEBUG] submissionsOfStudent() called', { studentId });
  const raw = await postJSON<any[]>('/submission/of-student', { studentId, userId: studentId }, accessToken);
  // eslint-disable-next-line no-console
  console.log('[DEBUG] submissionsOfStudent() raw', { count: raw?.length ?? 0, sample: raw?.slice?.(0,3) });
  const normalized: Submission[] = (raw || []).map((s: any) => ({
    assignmentId: s.assignmentId ?? s.assignmentID ?? s.assignment_id ?? s.aid,
    studentId: s.studentId ?? s.userId ?? s.email ?? s.uid,
    submittedAt: s.submittedAt ?? s.submitted_at ?? s.createdAt ?? s.created_at ?? new Date().toISOString(),
    fileKey: s.fileKey ?? s.s3Key ?? s.key ?? s.path,
    grade: s.grade,
    feedback: s.feedback,
  }));
  // eslint-disable-next-line no-console
  console.log('[DEBUG] submissionsOfStudent() normalized', { count: normalized.length, sample: normalized.slice(0,3) });
  return normalized;
}
