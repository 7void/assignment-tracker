import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getSubmissions, gradeSubmission, getDownloadUrl } from '../api';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { Input } from '../components/Input';

interface Submission {
  studentId: string;
  submittedAt: string;
  fileKey: string;
  grade?: number;
  feedback?: string;
}

export const AssignmentDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { accessToken } = useAuth();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gradeOpen, setGradeOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [grade, setGrade] = useState<number>(0);
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  const refresh = () => {
  if (!accessToken || !id) return;
    setLoading(true);
  getSubmissions(accessToken, id)
      .then(setSubmissions)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { refresh(); }, [accessToken, id]);

  const openGrade = (studentId: string, existing?: Submission) => {
    setSelectedStudent(studentId);
    setGrade(existing?.grade || 0);
    setFeedback(existing?.feedback || '');
    setGradeOpen(true);
  };

  const handleGrade = async () => {
  if (!accessToken || !id || !selectedStudent) return;
    setSaving(true);
    setError(null);
    try {
  await gradeSubmission(accessToken, id, selectedStudent, grade, feedback);
      setGradeOpen(false);
      refresh();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async (fileKey: string) => {
    setError(null);
    try {
      const { url } = await getDownloadUrl(fileKey);
      window.location.href = url;
    } catch (e: any) {
      setError(e.message);
    }
  };

  const stats = useMemo(() => ({ total: submissions.length, graded: submissions.filter(s=>typeof s.grade==='number').length }), [submissions]);

  return (
    <div className="relative flex min-h-screen w-full font-display bg-[#f6f6f8]">
      {/* Sidebar (soft link back to Assignments) */}
      <aside className="flex h-screen w-64 flex-col border-r border-[#e2e8f0] bg-white sticky top-0">
        <div className="flex h-full flex-col justify-between p-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 p-2">
              <div className="size-8 text-[#2b6cee]"><span className="material-symbols-outlined">school</span></div>
              <h2 className="text-lg font-bold tracking-[-0.015em]">EduTrack</h2>
            </div>
            <div className="flex flex-col gap-2 mt-4">
              <Link className="flex items-center gap-3 rounded-lg px-3 py-2 text-[#616f89] hover:bg-black/5 transition-colors" to="/teacher">
                <span className="material-symbols-outlined">arrow_back</span>
                <p className="text-sm font-medium">Back to Assignments</p>
              </Link>
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex flex-1 flex-col">
        {/* Top bar */}
        <header className="flex items-center justify-between border-b border-[#e2e8f0] px-4 xl:px-6 py-3 sticky top-0 bg-white/80 backdrop-blur-sm z-10">
          <div className="flex items-center gap-8">
            <div className="flex min-w-72 flex-col gap-1">
              <p className="text-2xl font-black tracking-[-0.02em]">Assignment Details</p>
              <p className="text-sm text-[#616f89]">Submissions overview for this assignment</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-center bg-no-repeat bg-cover rounded-full size-8" style={{backgroundImage:'url(https://lh3.googleusercontent.com/aida-public/AB6AXuD1QxRAekFRsQhNiiKakENWn3J8omzMj-xGqSAVuR7-n7aWbU-OjVxxrlwy68PNAzPxh6No5bjq-5sncRkuXIiu-zct7SnO8-i3hghiFE2c2bhppd9_IE3FT6xw8wf_jeuFlfk5jYRUEMMNnSBIluea8xRiKhBTLdr-2_1rHZvDefpxcbzb0_4JfdCv-5Nizn0ZCbETORVuIo5aZ6LDVFfhzeEdH6fhcOvmKLPcuZ_WutaQ4xapg_jKuPPimEpSkDaP-NCHAXcYh0c)'}} />
          </div>
        </header>

        <div className="px-4 xl:px-6 py-8 w-full">
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="flex flex-col gap-2 rounded-xl p-6 border border-[#e2e8f0] bg-white">
              <p className="text-[#616f89]">Total Submissions</p>
              <div className="flex items-baseline gap-2"><p className="text-3xl font-bold">{stats.total}</p></div>
            </div>
            <div className="flex flex-col gap-2 rounded-xl p-6 border border-[#e2e8f0] bg-white">
              <p className="text-[#616f89]">Graded</p>
              <div className="flex items-baseline gap-2"><p className="text-3xl font-bold">{stats.graded}</p></div>
            </div>
            <div className="flex flex-col gap-2 rounded-xl p-6 border border-[#e2e8f0] bg-white">
              <p className="text-[#616f89]">Pending</p>
              <div className="flex items-baseline gap-2"><p className="text-3xl font-bold">{stats.total - stats.graded}</p></div>
            </div>
          </div>

          {/* Table */}
          <div className="mt-2 bg-white border border-[#e2e8f0] rounded-xl overflow-hidden">
            <div className="flex justify-between gap-2 p-4 border-b border-[#e2e8f0]">
              <div className="flex items-center gap-2 text-[#616f89]">
                <span className="material-symbols-outlined text-base">task</span>
                <span className="text-sm">Submissions</span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="text-xs text-[#616f89] uppercase bg-[#f6f6f8]">
                  <tr>
                    <th className="px-6 py-3">Student</th>
                    <th className="px-6 py-3">Submitted At</th>
                    <th className="px-6 py-3">File Key</th>
                    <th className="px-6 py-3">Grade</th>
                    <th className="px-6 py-3">Feedback</th>
                    <th className="px-6 py-3"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2e8f0]">
                  {submissions.map((s) => (
                    <tr key={s.studentId} className="bg-white hover:bg-black/5 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">{s.studentId}</td>
                      <td className="px-6 py-4 text-[#616f89]">{new Date(s.submittedAt).toLocaleString()}</td>
                      <td className="px-6 py-4 font-mono text-xs">{s.fileKey}</td>
                      <td className="px-6 py-4">{s.grade !== undefined ? s.grade : '—'}</td>
                      <td className="px-6 py-4 text-[#616f89]">{s.feedback ? s.feedback : '—'}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="secondary" onClick={() => handleDownload(s.fileKey)}>Open</Button>
                          <Button onClick={() => openGrade(s.studentId, s)}>Grade</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {submissions.length === 0 && !loading && (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-sm text-[#616f89]">No submissions yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          {error && <div className="text-red-600 text-sm mt-4">{error}</div>}
        </div>

        {/* Grading Modal */}
        <Modal
          open={gradeOpen}
          onOpenChange={setGradeOpen}
          title={`Grade Student ${selectedStudent || ''}`}
          footer={
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setGradeOpen(false)}>Cancel</Button>
              <Button onClick={handleGrade} disabled={saving}>{saving ? 'Saving...' : 'Save Grade'}</Button>
            </div>
          }
        >
          <Input label="Grade" type="number" value={grade} onChange={(e) => setGrade(Number(e.target.value))} />
          <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
            <span>Feedback</span>
            <textarea
              className="border rounded px-3 py-2 focus:outline-none focus:ring focus:ring-blue-300 text-sm"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
            />
          </label>
          {error && <div className="text-red-600 text-sm">{error}</div>}
        </Modal>
      </main>
    </div>
  );
};
