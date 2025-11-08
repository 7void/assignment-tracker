import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { listAssignments, myGrades, getDownloadUrl } from '../api';
import { Button } from '../components/Button';
import { SubmitModal } from './SubmitModal';

interface Assignment {
  id: string;
  title: string;
  description?: string;
  dueDate?: string;
  fileKey?: string;
}

interface GradeEntry {
  assignmentId: string;
  grade: number;
  feedback?: string;
}

export const StudentDashboard: React.FC = () => {
  const { accessToken, logout, userId } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [grades, setGrades] = useState<GradeEntry[]>([]);
  const [submissionsCount, setSubmissionsCount] = useState<number>(0);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    listAssignments(accessToken).then(setAssignments).catch((e) => setError(e.message));
    myGrades(accessToken).then(setGrades).catch(() => {});
  }, [accessToken]);

  // Load submissions count for current student
  const loadSubmissions = React.useCallback(() => {
    try {
      const raw = localStorage.getItem('submissions');
      const sid = userId || localStorage.getItem('email');
      if (!raw || !sid) {
        setSubmissionsCount(0);
        return;
      }
      const subs = JSON.parse(raw) as { assignmentId: string; studentId: string }[];
      const unique = new Set<string>();
      for (const s of subs) {
        if (s.studentId === sid) unique.add(s.assignmentId);
      }
      setSubmissionsCount(unique.size);
    } catch {
      setSubmissionsCount(0);
    }
  }, [userId]);

  useEffect(() => { loadSubmissions(); }, [loadSubmissions]);

  const openSubmit = (a: Assignment) => {
    setSelectedAssignment(a);
    setSubmitOpen(true);
  };

  const onUploaded = () => {
    setSubmitOpen(false);
    loadSubmissions();
  };

  const progress = useMemo(() => {
    if (assignments.length === 0) return 0;
    const pct = Math.round((submissionsCount / assignments.length) * 100);
    return Math.max(0, Math.min(100, pct));
  }, [submissionsCount, assignments.length]);

  const assignmentTitleById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const a of assignments) map[a.id] = a.title;
    return map;
  }, [assignments]);

  const openHeaderUpload = () => {
    if (assignments[0]) {
      setSelectedAssignment(assignments[0]);
      setSubmitOpen(true);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full font-display bg-[#f6f6f8] text-[#111318]">
      {/* Sidebar */}
      <aside className="flex w-64 flex-col bg-white border-r border-gray-200 p-4 sticky top-0 h-screen">
        <div className="flex items-center gap-2 mb-8">
          <span className="material-symbols-outlined text-[#2b6cee] text-3xl">school</span>
          <h1 className="text-xl font-bold">Academia</h1>
        </div>
        <div className="flex flex-col grow justify-between">
          <nav className="flex flex-col gap-2">
            <a className="flex items-center gap-3 px-3 py-2 rounded-lg bg-[#2b6cee]/10 text-[#2b6cee]" href="#">
              <span className="material-symbols-outlined">dashboard</span>
              <p className="text-sm font-medium">Dashboard</p>
            </a>
            <a className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100" href="#">
              <span className="material-symbols-outlined">calendar_today</span>
              <p className="text-sm font-medium">Calendar</p>
            </a>
            <a className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100" href="#">
              <span className="material-symbols-outlined">assignment</span>
              <p className="text-sm font-medium">All Assignments</p>
            </a>
            <a className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100" href="#">
              <span className="material-symbols-outlined">settings</span>
              <p className="text-sm font-medium">Settings</p>
            </a>
          </nav>
          <div className="flex flex-col gap-4 mt-6">
            <div className="flex items-center gap-3">
              <div className="bg-center bg-no-repeat aspect-square bg-cover rounded-full size-10" style={{backgroundImage:'url(https://lh3.googleusercontent.com/aida-public/AB6AXuBd9r9leZjUwTx0rvJ6VM0_NSGA59md1vwBBKgPgGNIsjmZASZU0Su1jSLoA6LTy2g3sIPIzat1vzNntjk8bwjTG89G0ADBE8wnlsq0x0PrTlCHkY58l2qubjcViAShHDtjwxBJG4f20EwFSPy-0tprD6Sc4lbgvZ07h5zTSxYR5jhn8-lVAtNiDGNcKpZ-f94JgVLLWGuNNDrrA1IarVNIYHfJYc8SlC3QS8-5izootRKScadAcn3haBu_wJSWNchC5NKEWg6v0aA)'}} />
              <div className="flex flex-col">
                <h1 className="text-base font-medium">Student</h1>
                <p className="text-sm text-[#616f89]">Logged in</p>
              </div>
            </div>
            <button onClick={logout} className="flex w-full items-center justify-center rounded-lg h-10 px-4 bg-[#2b6cee] text-white text-sm font-bold hover:bg-[#2b6cee]/90">
              <span className="truncate">Log Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
  <main className="flex-1 px-4 xl:px-6 py-6">
        <div className="w-full">
          {/* Header */}
          <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
            <div className="flex flex-col gap-1">
              <p className="text-4xl font-black leading-tight tracking-[-0.033em]">Welcome back!</p>
              <p className="text-base text-[#616f89]">Keep up the great work!</p>
            </div>
            <button onClick={openHeaderUpload} className="flex min-w-[84px] items-center justify-center gap-2 rounded-lg h-10 px-4 bg-[#2b6cee] text-white text-sm font-bold hover:bg-[#2b6cee]/90">
              <span className="material-symbols-outlined">add</span>
              <span className="truncate">Upload Assignment</span>
            </button>
          </div>

          {error && <div className="text-red-600 text-sm mb-4">{error}</div>}

          {/* Search */}
          <div className="mb-8">
            <label className="flex flex-col min-w-40 h-12 w-full">
              <div className="flex items-stretch rounded-lg h-full bg-white border border-gray-200">
                <div className="text-[#616f89] flex items-center justify-center pl-4">
                  <span className="material-symbols-outlined">search</span>
                </div>
                <input className="form-input flex w-full flex-1 rounded-lg text-[#111318] focus:outline-0 focus:ring-0 border-none bg-white h-full placeholder:text-[#616f89] px-4 pl-2 text-base" placeholder="Search for assignments, courses, or files..." />
              </div>
            </label>
          </div>

          {/* Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-[2fr,1fr] gap-10">
            {/* Left column */}
            <div className="flex flex-col gap-8">
              {/* Upcoming Assignments */}
              <div className="bg-white p-6 rounded-xl border border-gray-200">
                <h2 className="text-[22px] font-bold tracking-[-0.015em] mb-4">Upcoming Assignments</h2>
                <div className="flex flex-col divide-y divide-gray-200">
                  {assignments.map((a) => {
                    const subsRaw = localStorage.getItem('submissions');
                    let hasSubmission = false;
                    let fileKey: string | undefined;
                    if (subsRaw) {
                      try {
                        const subs = JSON.parse(subsRaw) as { assignmentId: string; studentId: string; fileKey: string }[];
                        const studentId = localStorage.getItem('email');
                        const found = subs.find(s => s.assignmentId === a.id && s.studentId === studentId);
                        if (found) {
                          hasSubmission = true;
                          fileKey = found.fileKey;
                        }
                      } catch {}
                    }
                    const viewSubmission = async () => {
                      if (!fileKey) return;
                      try {
                        const { url } = await getDownloadUrl(fileKey);
                        window.open(url, '_blank');
                      } catch (e) {
                        console.error(e);
                      }
                    };
                    return (
                      <div key={a.id} className="flex gap-4 py-4 justify-between items-center">
                        <div className="flex items-center gap-4">
                          <div className="text-[#2b6cee] flex items-center justify-center rounded-lg bg-[#2b6cee]/10 shrink-0 size-12">
                            <span className="material-symbols-outlined">description</span>
                          </div>
                          <div className="flex flex-1 flex-col justify-center">
                            <p className="text-base font-medium">{a.title}</p>
                            <p className="text-sm text-[#616f89]">{a.dueDate ? `Due: ${new Date(a.dueDate).toLocaleString()}` : a.description || '—'}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button onClick={() => openSubmit(a)}>Submit</Button>
                          {hasSubmission && <Button variant="secondary" onClick={viewSubmission}>View Submission</Button>}
                        </div>
                      </div>
                    );
                  })}
                  {assignments.length === 0 && (
                    <div className="py-8 text-center text-sm text-[#616f89]">No assignments yet.</div>
                  )}
                </div>
              </div>

              {/* Recently Graded */}
              <div className="bg-white p-6 rounded-xl border border-gray-200">
                <h2 className="text-[22px] font-bold tracking-[-0.015em] mb-4">Recently Graded</h2>
                <div className="flex flex-col divide-y divide-gray-200">
                  {grades.map((g) => {
                    const title = assignmentTitleById[g.assignmentId] || g.assignmentId;
                    return (
                      <div key={g.assignmentId} className="flex gap-4 py-4 justify-between items-center">
                        <div className="flex items-center gap-4">
                          <div className="text-[#2b6cee] flex items-center justify-center rounded-lg bg-[#2b6cee]/10 shrink-0 size-12">
                            <span className="material-symbols-outlined">task_alt</span>
                          </div>
                          <div className="flex flex-1 flex-col justify-center">
                            <p className="text-base font-medium">Assignment: {title}</p>
                            {g.feedback && <p className="text-sm text-[#616f89]">Feedback: {g.feedback}</p>}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-base font-bold text-green-600">{g.grade}</p>
                          <p className="text-sm text-[#616f89]">Grade</p>
                        </div>
                      </div>
                    );
                  })}
                  {grades.length === 0 && (
                    <div className="py-8 text-center text-sm text-[#616f89]">No grades yet.</div>
                  )}
                </div>
              </div>
            </div>

            {/* Right column */}
            <div>
              <div className="bg-white p-6 rounded-xl border border-gray-200">
                <h2 className="text-[22px] font-bold tracking-[-0.015em] mb-4">Overall Progress</h2>
                <div className="flex flex-col items-center gap-4">
                  <div className="relative size-40">
                    <svg className="size-full" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
                      <circle className="text-gray-200" cx="18" cy="18" r="16" fill="none" strokeWidth="3" stroke="currentColor"></circle>
                      <circle className="text-[#2b6cee]" cx="18" cy="18" r="16" fill="none" strokeWidth="3" strokeLinecap="round" stroke="currentColor" strokeDasharray="100" strokeDashoffset={`${100 - progress}`} transform="rotate(-90 18 18)"></circle>
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-3xl font-bold">{progress}%</span>
                      <span className="text-sm text-[#616f89]">Completed</span>
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-base font-medium">Great job so far!</p>
                    <p className="text-sm text-[#616f89]">You've completed {submissionsCount} of {assignments.length || 0} assignments.</p>
                  </div>
                  <button className="w-full flex items-center justify-center rounded-lg h-10 px-4 bg-[#2b6cee]/10 text-[#2b6cee] text-sm font-bold hover:bg-[#2b6cee]/20">
                    <span className="truncate">View Full Report</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      {accessToken && selectedAssignment && (
        <SubmitModal
          open={submitOpen}
          onOpenChange={setSubmitOpen}
          assignmentId={selectedAssignment.id!}
          onUploaded={onUploaded}
        />
      )}
    </div>
  );
};
