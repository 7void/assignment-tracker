import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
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
  const { accessToken, logout } = useAuth();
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

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold">Assignment Details</h1>
        <Button variant="secondary" onClick={logout}>Logout</Button>
      </div>
      {loading && <div>Loading...</div>}
      {error && <div className="text-red-600 text-sm">{error}</div>}
      <table className="w-full text-sm border">
        <thead className="bg-gray-100">
          <tr>
            <th className="p-2 border">Student</th>
            <th className="p-2 border">Submitted At</th>
            <th className="p-2 border">File Key</th>
            <th className="p-2 border">Grade</th>
            <th className="p-2 border">Actions</th>
          </tr>
        </thead>
        <tbody>
          {submissions.map((s) => (
            <tr key={s.studentId} className="border-t">
              <td className="p-2 border">{s.studentId}</td>
              <td className="p-2 border">{new Date(s.submittedAt).toLocaleString()}</td>
              <td className="p-2 border font-mono text-xs">{s.fileKey}</td>
              <td className="p-2 border">{s.grade !== undefined ? s.grade : '—'}</td>
              <td className="p-2 border">
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => handleDownload(s.fileKey)}>Open</Button>
                  <Button onClick={() => openGrade(s.studentId, s)}>Grade</Button>
                </div>
              </td>
            </tr>
          ))}
          {submissions.length === 0 && !loading && (
            <tr>
              <td colSpan={5} className="p-4 text-center text-gray-500">No submissions yet.</td>
            </tr>
          )}
        </tbody>
      </table>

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
    </div>
  );
};
