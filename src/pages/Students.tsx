import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { listAssignments, getDownloadUrl } from '../api';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { Link } from 'react-router-dom';
import AWS from 'aws-sdk';

interface CognitoUserSummary {
  email: string;
  name?: string;
  status?: string; // ENABLED / FORCE_CHANGE_PASSWORD / etc.
}
interface SubmissionLS { assignmentId: string; studentId: string; submittedAt: string; fileKey: string; grade?: number; feedback?: string; }
interface AssignmentLS { id: string; title: string; description?: string; dueDate?: string; fileKey?: string; }

function readJSON<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
}

// Configure AWS SDK with optional credentials from env (NOT recommended for production in frontend)
const region = 'eu-north-1';
AWS.config.update({ region });
const accessKeyId = import.meta.env.VITE_AWS_ACCESS_KEY_ID as string | undefined;
const secretAccessKey = import.meta.env.VITE_AWS_SECRET_ACCESS_KEY as string | undefined;
const sessionToken = import.meta.env.VITE_AWS_SESSION_TOKEN as string | undefined;
if (accessKeyId && secretAccessKey) {
  AWS.config.credentials = new AWS.Credentials({ accessKeyId, secretAccessKey, sessionToken });
}

const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID as string | undefined;
const cognitoISP = new AWS.CognitoIdentityServiceProvider();

export const Students: React.FC = () => {
  const { accessToken } = useAuth();
  const [assignments, setAssignments] = useState<AssignmentLS[]>([]);
  const [students, setStudents] = useState<CognitoUserSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<CognitoUserSummary | null>(null);
  const submissions = useMemo<SubmissionLS[]>(() => readJSON<SubmissionLS[]>('submissions', []), []);

  useEffect(() => {
    if (!accessToken) return; setLoading(true); setError(null);
    listAssignments(accessToken).then(a => setAssignments(a as AssignmentLS[])).catch(e => setError(e.message)).finally(()=>setLoading(false));
  }, [accessToken]);

  // Fetch users from Cognito user pool
  useEffect(() => {
    if (!userPoolId) {
      setError('Missing Cognito user pool id. Showing discovered students only.');
      const discovered = Array.from(new Set(submissions.map(s => s.studentId)))
        .filter(e => e)
        .map(e => ({ email: e }));
      setStudents(discovered);
      return;
    }

    const creds = AWS.config.credentials as AWS.Credentials | null | undefined;
    if (!creds || (!accessKeyId && !secretAccessKey)) {
      setError('AWS credentials not configured in .env.local. Showing discovered students only.');
      const discovered = Array.from(new Set(submissions.map(s => s.studentId)))
        .filter(e => e)
        .map(e => ({ email: e }));
      setStudents(discovered);
      return;
    }

    const fetchUsers = async () => {
      try {
        const result = await cognitoISP.listUsers({ UserPoolId: userPoolId }).promise();
        const mapped: CognitoUserSummary[] = (result.Users || []).map(u => {
          const emailAttr = u.Attributes?.find(a => a.Name === 'email')?.Value;
          const nameAttr = u.Attributes?.find(a => a.Name === 'name')?.Value;
          return { email: emailAttr || u.Username || 'unknown', name: nameAttr, status: u.UserStatus };
        });
        const discovered = Array.from(new Set(submissions.map(s => s.studentId)))
          .filter(e => e && !mapped.some(m => m.email === e))
          .map(e => ({ email: e }));
        setStudents([...mapped, ...discovered]);
      } catch (e: any) {
        console.warn('Cognito listUsers failed, falling back to discovered students', e);
        setError('Could not fetch from Cognito (CORS/permission). Showing discovered students only.');
        const discovered = Array.from(new Set(submissions.map(s => s.studentId)))
          .filter(e => e)
          .map(e => ({ email: e }));
        setStudents(discovered);
      }
    };
    fetchUsers();
  }, [submissions]);

  const metrics = useMemo(() => {
    const totalAssignments = assignments.length;
    return students.map(s => {
      const subs = submissions.filter(sub => sub.studentId === s.email);
      const submittedCount = subs.length;
      const gradedSubs = subs.filter(sub => typeof sub.grade === 'number');
      const gradedCount = gradedSubs.length;
      const averageGrade = gradedCount ? Math.round(gradedSubs.reduce((acc, cur) => acc + (cur.grade || 0), 0) / gradedCount) : null;
      const completionRate = totalAssignments ? Math.round((submittedCount / totalAssignments) * 100) : 0;
      const missing = totalAssignments - submittedCount;
      return { student: s, submittedCount, gradedCount, averageGrade, completionRate, missing };
    });
  }, [students, assignments.length, submissions]);

  const openDetails = (student: CognitoUserSummary) => { setSelectedStudent(student); setDetailsOpen(true); };

  const studentDetails = useMemo(() => {
    if (!selectedStudent) return [];
    return assignments.map(a => {
      const sub = submissions.find(s => s.assignmentId === a.id && s.studentId === selectedStudent.email);
      return { assignment: a, submission: sub };
    });
  }, [selectedStudent, assignments, submissions]);

  const openFile = async (fileKey?: string) => {
    if (!fileKey) return;
    try { const { url } = await getDownloadUrl(fileKey); window.open(url, '_blank'); } catch {}
  };

  return (
    <div className="relative flex min-h-screen w-full font-display bg-[#f6f6f8]">
      {/* Sidebar (reused simplified version) */}
      <aside className="flex h-screen w-64 flex-col border-r border-[#e2e8f0] bg-white sticky top-0">
        <div className="flex h-full flex-col justify-between p-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 p-2">
              <div className="size-8 text-[#2b6cee]"><span className="material-symbols-outlined">school</span></div>
              <h2 className="text-lg font-bold tracking-[-0.015em]">Academia</h2>
            </div>
            <div className="flex flex-col gap-2 mt-4">
              <Link className="flex items-center gap-3 rounded-lg px-3 py-2 text-[#616f89] hover:bg-black/5 transition-colors" to="/teacher">
                <span className="material-symbols-outlined">description</span>
                <p className="text-sm font-medium">Assignments</p>
              </Link>
              <Link className="flex items-center gap-3 rounded-lg bg-[#2b6cee]/10 px-3 py-2 text-[#2b6cee]" to="/teacher/students">
                <span className="material-symbols-outlined">group</span>
                <p className="text-sm font-medium">Students</p>
              </Link>
            </div>
          </div>
        </div>
      </aside>
      {/* Main content */}
      <main className="flex flex-1 flex-col">
        <div className="px-4 xl:px-6 py-8 w-full">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="flex flex-col gap-1">
              <h1 className="text-4xl font-black tracking-[-0.033em]">Students</h1>
            </div>
            <div className="flex gap-2">
              <Link to="/teacher" className="flex items-center justify-center rounded-lg h-10 px-4 bg-[#2b6cee] text-white text-sm font-bold hover:bg-[#2b6cee]/90">Assignments</Link>
            </div>
          </div>
          {loading && <div className="text-sm text-[#616f89] mb-4">Loading assignments...</div>}
          {error && <div className="text-sm text-red-600 mb-4">{error}</div>}
          <div className="bg-white border border-[#e2e8f0] rounded-xl overflow-hidden">
            <div className="flex justify-between p-4 border-b border-[#e2e8f0] bg-[#f6f6f8]">
              <p className="text-sm font-medium text-[#616f89]">Class Overview</p>
              <p className="text-xs text-[#616f89]">Total Assignments: {assignments.length}</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="text-xs text-[#616f89] uppercase bg-[#f6f6f8]">
                  <tr>
                    <th className="px-6 py-3">Student</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Submissions</th>
                    <th className="px-6 py-3">Completion</th>
                    <th className="px-6 py-3">Graded</th>
                    <th className="px-6 py-3">Avg Grade</th>
                    <th className="px-6 py-3">Missing</th>
                    <th className="px-6 py-3"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2e8f0]">
                  {metrics.map(m => (
                    <tr key={m.student.email} className="bg-white hover:bg-black/5 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium">{m.student.name || m.student.email}</span>
                          {m.student.name && <span className="text-xs text-[#616f89]">{m.student.email}</span>}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-[#616f89] text-xs">{m.student.status || '—'}</td>
                      <td className="px-6 py-4 text-[#616f89]">{m.submittedCount}</td>
                      <td className="px-6 py-4 text-[#616f89]">{m.completionRate}%</td>
                      <td className="px-6 py-4 text-[#616f89]">{m.gradedCount}</td>
                      <td className="px-6 py-4 text-[#616f89]">{m.averageGrade !== null ? m.averageGrade : '—'}</td>
                      <td className="px-6 py-4 text-[#616f89]">{m.missing}</td>
                      <td className="px-6 py-4 text-right"><Button variant="secondary" onClick={() => openDetails(m.student)}>Details</Button></td>
                    </tr>
                  ))}
                  {metrics.length === 0 && (
                    <tr><td colSpan={8} className="px-6 py-8 text-center text-sm text-[#616f89]">No students found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        {/* Student Details Modal */}
        <Modal
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
          title={`Student Details${selectedStudent ? ': ' + (selectedStudent.name || selectedStudent.email) : ''}`}
          footer={<Button variant="secondary" onClick={() => setDetailsOpen(false)}>Close</Button>}
        >
          {selectedStudent && studentDetails.length > 0 ? (
            <div className="flex flex-col gap-2">
              {studentDetails.map(row => {
                const sub = row.submission;
                const graded = sub && typeof sub.grade === 'number';
                return (
                  <div key={row.assignment.id} className="flex flex-col border rounded p-3 gap-1">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">{row.assignment.title}</span>
                      {sub && <Button variant="secondary" onClick={() => openFile(sub.fileKey)}>File</Button>}
                    </div>
                    <span className="text-xs text-[#616f89]">Due: {row.assignment.dueDate ? new Date(row.assignment.dueDate).toLocaleDateString() : '—'}</span>
                    {sub ? (
                      <div className="text-xs flex gap-3 flex-wrap">
                        <span className="text-green-700">Submitted {new Date(sub.submittedAt).toLocaleDateString()}</span>
                        {graded ? <span className="text-blue-700">Grade: {sub.grade}</span> : <span className="text-[#616f89]">Pending grade</span>}
                        {sub.feedback && <span className="text-[#616f89] italic truncate max-w-64">Feedback: {sub.feedback}</span>}
                      </div>
                    ) : (
                      <span className="text-xs text-red-600">Not submitted</span>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-sm text-[#616f89]">No assignment data.</div>
          )}
        </Modal>
      </main>
    </div>
  );
};

export default Students;