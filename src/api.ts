const API_URL = import.meta.env.VITE_API_URL as string;

export interface AssignmentBody {
  title: string;
  description?: string;
  dueDate?: string; // ISO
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
}

// ---------- Local storage helpers ----------
function lsGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function lsSet<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function genId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// ---------- Upload/Download via Lambda Function URL ----------
export async function getUploadUrl(
  folder: 'assignments' | 'submissions',
  filename: string,
  mime: string,
  idToken: string
): Promise<{ key: string; url: string }> {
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
  const res = await fetch(`${API_URL}/download-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key }),
  });
  if (!res.ok) throw new Error(`Failed to get download URL: ${res.status}`);
  return res.json();
}

// ---------- Local data (no external APIs except upload/download) ----------
const ASSIGNMENTS_KEY = 'assignments';
const SUBMISSIONS_KEY = 'submissions';

export async function listAssignments(_accessToken: string) {
  return lsGet<Assignment[]>(ASSIGNMENTS_KEY, []);
}

export async function createAssignment(_accessToken: string, body: AssignmentBody) {
  const list = lsGet<Assignment[]>(ASSIGNMENTS_KEY, []);
  const created: Assignment = {
    id: genId(),
    title: body.title,
    description: body.description,
    dueDate: body.dueDate,
  };
  list.push(created);
  lsSet(ASSIGNMENTS_KEY, list);
  return created;
}

export async function getSubmissions(_accessToken: string, assignmentId: string) {
  const subs = lsGet<Submission[]>(SUBMISSIONS_KEY, []);
  return subs.filter((s) => s.assignmentId === assignmentId);
}

export async function recordSubmission(assignmentId: string, studentId: string, fileKey: string) {
  const subs = lsGet<Submission[]>(SUBMISSIONS_KEY, []);
  subs.push({
    assignmentId,
    studentId,
    fileKey,
    submittedAt: new Date().toISOString(),
  });
  lsSet(SUBMISSIONS_KEY, subs);
  return true;
}

export async function gradeSubmission(
  _accessToken: string,
  assignmentId: string,
  studentId: string,
  grade: number,
  feedback: string
) {
  const subs = lsGet<Submission[]>(SUBMISSIONS_KEY, []);
  const idx = subs.findIndex((s) => s.assignmentId === assignmentId && s.studentId === studentId);
  if (idx === -1) throw new Error('Submission not found');
  subs[idx] = { ...subs[idx], grade, feedback };
  lsSet(SUBMISSIONS_KEY, subs);
  return subs[idx];
}

export async function myGrades(_accessToken: string) {
  const studentId = localStorage.getItem('email');
  if (!studentId) return [];
  const subs = lsGet<Submission[]>(SUBMISSIONS_KEY, []);
  return subs
    .filter((s) => s.studentId === studentId && typeof s.grade === 'number')
    .map((s) => ({ assignmentId: s.assignmentId, grade: s.grade as number, feedback: s.feedback })) as GradeEntry[];
}
