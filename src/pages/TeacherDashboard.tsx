import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { listAssignments, createAssignment, getDownloadUrl, getUploadUrl, putFile } from '../api';
import { Link } from 'react-router-dom';
import type { Assignment } from '../api';
import { Button } from '../components/Button';

// using Assignment type from api (includes optional fileKey)

export const TeacherDashboard: React.FC = () => {
  const { accessToken, token, logout } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [creating, setCreating] = useState(false);
  const [openCreate, setOpenCreate] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = () => {
    if (!accessToken) return;
    listAssignments(accessToken).then(setAssignments).catch((e) => setError(e.message));
  };

  useEffect(() => { refresh(); }, [accessToken]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setCreating(true);
    setError(null);
    try {
      // Ensure a file is selected
      if (!file) {
        throw new Error('Please select a file for the assignment.');
      }

      // Prepare upload
      const filename = (file.name || '').trim() || `assignment-${Date.now()}`;
      const mime = (file.type || '').trim() || 'application/octet-stream';
      // [DEBUG]
      // eslint-disable-next-line no-console
      console.log('[DEBUG] Teacher handleCreate start', { title, dueDate, filename, mime, hasFile: !!file });

      if (!token) throw new Error('Missing ID token for upload.');

      // Request signed URL for assignments folder
      const { url: signedUrl, key } = await getUploadUrl('assignments', filename, mime, token);
      // [DEBUG]
      // eslint-disable-next-line no-console
      console.log('[DEBUG] Received upload-url', { key, signedUrl: signedUrl?.slice(0, 80) + '…' });

      // Upload the file
      await putFile(signedUrl, file);
      // [DEBUG]
      // eslint-disable-next-line no-console
      console.log('[DEBUG] Upload completed', { key });

      // Create assignment with required fields { userId, title, dueDate, s3Key }
      // userId is injected in api.ts; pass title, dueDate, s3Key
      // [DEBUG]
      // eslint-disable-next-line no-console
      console.log('[DEBUG] Creating assignment with payload', { title, dueDate: dueDate || undefined, s3Key: key });
      await createAssignment(accessToken, { title, dueDate: dueDate || undefined, s3Key: key });
      setTitle('');
      setDescription('');
      setDueDate('');
      setFile(null);
      setOpenCreate(false);
      refresh();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCreating(false);
    }
  };

  const stats = useMemo(() => ({
    active: assignments.length,
    toGrade: 0,
    average: assignments.length ? 88 : 0,
  }), [assignments.length]);

  return (
    <div className="relative flex min-h-screen w-full font-display bg-[#f6f6f8]">
      {/* Sidebar */}
      <aside className="flex h-screen w-64 flex-col border-r border-[#e2e8f0] bg-white sticky top-0">
        <div className="flex h-full flex-col justify-between p-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 p-2">
              <div className="size-8 text-[#2b6cee]">
                <span className="material-symbols-outlined">school</span>
              </div>
              <h2 className="text-lg font-bold tracking-[-0.015em]">EduTrack</h2>
            </div>
            <div className="flex flex-col gap-2 mt-4">
              <a className="flex items-center gap-3 rounded-lg bg-[#2b6cee]/10 px-3 py-2 text-[#2b6cee]" href="#">
                <span className="material-symbols-outlined">description</span>
                <p className="text-sm font-medium">Assignments</p>
              </a>
              <Link className="flex items-center gap-3 rounded-lg px-3 py-2 text-[#616f89] hover:bg-black/5 transition-colors" to="/calendar">
                <span className="material-symbols-outlined">calendar_month</span>
                <p className="text-sm font-medium">Calendar</p>
              </Link>
              <a className="flex items-center gap-3 rounded-lg px-3 py-2 text-[#616f89] hover:bg-black/5 transition-colors" href="#">
                <span className="material-symbols-outlined">grade</span>
                <p className="text-sm font-medium">Grading</p>
              </a>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <a className="flex items-center gap-3 rounded-lg px-3 py-2 text-[#616f89] hover:bg-black/5 transition-colors" href="#">
              <span className="material-symbols-outlined">settings</span>
              <p className="text-sm font-medium">Settings</p>
            </a>
            <div className="flex gap-3 border-t border-[#e2e8f0] pt-4 mt-2">
              <div className="bg-center bg-no-repeat aspect-square bg-cover rounded-full size-10" style={{backgroundImage:'url(https://lh3.googleusercontent.com/aida-public/AB6AXuCoAthUAAhApjIBhyP4i8jz84kfSwTJsCgftnLrBwS6_2OcqsDeMBz_bSQil9uRH1BqdU6nI462WuncOtpmgeyBNJpI0TFI6Zh9JKJGoo6frerPjbmGI0lSvGbzsxCJ86UP4OLx-FzhFTQHve3MnhudNXdWNVit9F1iKBes0PJPUKKD86WCMCMbPSfi4HqOfU2FyKP5Spf2x7L5j_1BfzuFv-6HJKlvocFnMvgCrQk9ntPWg9xWkZ18zKZfgvl5DsXTIhLs38SeL3s)'}} />
              <div className="flex flex-col">
                <h1 className="text-base font-medium">Mr. Harrison</h1>
                <p className="text-sm text-[#616f89]">Science Teacher</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex flex-1 flex-col">
        {/* Top bar */}
  <header className="flex items-center justify-between border-b border-[#e2e8f0] px-4 xl:px-6 py-3 sticky top-0 bg-white/80 backdrop-blur-sm z-10">
          <div className="flex items-center gap-8">
            <label className="flex flex-col !h-10 max-w-64 min-w-40">
              <div className="flex items-stretch rounded-lg h-full">
                <div className="flex items-center justify-center pl-4 rounded-l-lg bg-[#f6f6f8]">
                  <span className="material-symbols-outlined">search</span>
                </div>
                <input className="form-input flex w-full flex-1 rounded-lg focus:outline-0 focus:ring-0 border-none bg-[#f6f6f8] h-full px-4 rounded-l-none" placeholder="Search assignments..." />
              </div>
            </label>
          </div>
          <div className="flex flex-1 justify-end gap-2">
            <button className="flex items-center justify-center rounded-lg h-10 w-10 hover:bg-black/5 text-[#616f89]">
              <span className="material-symbols-outlined">notifications</span>
            </button>
            <button className="flex items-center justify-center rounded-lg h-10 w-10 hover:bg-black/5 text-[#616f89]">
              <span className="material-symbols-outlined">chat_bubble</span>
            </button>
            <div className="bg-center bg-no-repeat bg-cover rounded-full size-10 ml-2" style={{backgroundImage:'url(https://lh3.googleusercontent.com/aida-public/AB6AXuD1QxRAekFRsQhNiiKakENWn3J8omzMj-xGqSAVuR7-n7aWbU-OjVxxrlwy68PNAzPxh6No5bjq-5sncRkuXIiu-zct7SnO8-i3hghiFE2c2bhppd9_IE3FT6xw8wf_jeuFlfk5jYRUEMMNnSBIluea8xRiKhBTLdr-2_1rHZvDefpxcbzb0_4JfdCv-5Nizn0ZCbETORVuIo5aZ6LDVFfhzeEdH6fhcOvmKLPcuZ_WutaQ4xapg_jKuPPimEpSkDaP-NCHAXcYh0c)'}} />
            <Button variant="secondary" onClick={logout}>Logout</Button>
          </div>
        </header>

  <div className="px-4 xl:px-6 py-8 w-full">
          {/* Heading */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-72 flex-col gap-2">
              <p className="text-4xl font-black tracking-[-0.033em]">Assignments</p>
              <p className="text-[#616f89]">Manage and track all your class assignments here.</p>
            </div>
            <button onClick={() => setOpenCreate(true)} className="flex min-w-[84px] items-center gap-2 rounded-lg h-10 px-4 bg-[#2b6cee] text-white text-sm font-bold hover:bg-[#2b6cee]/90">
              <span className="material-symbols-outlined text-base">add_circle</span>
              <span className="truncate">Create New Assignment</span>
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-3 gap-6 mt-10">
            <div className="flex flex-col gap-2 rounded-xl p-6 border border-[#e2e8f0] bg-white">
              <p className="text-[#616f89]">Active Assignments</p>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-bold">{stats.active}</p>
                <p className="text-[#07883b] text-sm font-medium">+0</p>
              </div>
            </div>
            <div className="flex flex-col gap-2 rounded-xl p-6 border border-[#e2e8f0] bg-white">
              <p className="text-[#616f89]">Submissions to Grade</p>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-bold">{stats.toGrade}</p>
                <p className="text-[#e73908] text-sm font-medium">0</p>
              </div>
            </div>
            <div className="flex flex-col gap-2 rounded-xl p-6 border border-[#e2e8f0] bg-white">
              <p className="text-[#616f89]">Overall Class Average</p>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-bold">{stats.average}%</p>
                <p className="text-[#07883b] text-sm font-medium">+0%</p>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="mt-10 bg-white border border-[#e2e8f0] rounded-xl overflow-hidden">
            <div className="flex justify-between gap-2 p-4 border-b border-[#e2e8f0]">
              <div className="flex gap-2">
                <button className="flex items-center gap-2 justify-center rounded-lg h-10 bg-transparent text-[#616f89] text-sm px-3 border border-[#e2e8f0] hover:bg-black/5">
                  <span className="material-symbols-outlined text-base">filter_list</span>
                  <span className="truncate">Filter</span>
                </button>
                <button className="flex items-center gap-2 justify-center rounded-lg h-10 bg-transparent text-[#616f89] text-sm px-3 border border-[#e2e8f0] hover:bg-black/5">
                  <span className="material-symbols-outlined text-base">swap_vert</span>
                  <span className="truncate">Sort</span>
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="text-xs text-[#616f89] uppercase bg-[#f6f6f8]">
                  <tr>
                    <th className="px-6 py-3">Assignment Title</th>
                    <th className="px-6 py-3">Due Date</th>
                    <th className="px-6 py-3">Submissions</th>
                    <th className="px-6 py-3">Avg. Grade</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2e8f0]">
                  {assignments.map((a) => {
                    const openFile = async () => {
                      if (!a.fileKey) return;
                      try {
                        const { url } = await getDownloadUrl(a.fileKey);
                        window.open(url, '_blank');
                      } catch (e) {
                        console.error(e);
                      }
                    };
                    return (
                      <tr key={a.id} className="bg-white hover:bg-black/5 transition-colors">
                        <td className="px-6 py-4 font-medium whitespace-nowrap">{a.title}</td>
                        <td className="px-6 py-4 text-[#616f89]">{a.dueDate ? new Date(a.dueDate).toLocaleDateString() : '—'}</td>
                        <td className="px-6 py-4 text-[#616f89]">
                          <div className="flex items-center gap-2">
                            <span>—</span>
                            <div className="w-20 h-1.5 bg-[#f6f6f8] rounded-full"><div className="h-1.5 bg-green-500 rounded-full" style={{width: '0%'}}></div></div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-[#616f89]">—</td>
                        <td className="px-6 py-4"><span className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-700 bg-blue-100 rounded-md">Active</span></td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {a.fileKey && <Button variant="secondary" onClick={openFile}>Open File</Button>}
                            <Button asChild variant="secondary"><Link to={`/assignment/${a.id}`}>Details</Link></Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {assignments.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-sm text-[#616f89]">No assignments yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>

      {/* Create Assignment modal (simple inline) */}
      {openCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-lg shadow w-full max-w-md p-6">
            <h3 className="text-lg font-semibold mb-4">Create Assignment</h3>
            {error && <div className="text-red-600 text-sm mb-3">{error}</div>}
            <form onSubmit={handleCreate} className="grid gap-3">
              <label className="text-sm font-medium">Title<input className="mt-1 border rounded px-3 py-2 w-full" value={title} onChange={(e)=>setTitle(e.target.value)} required /></label>
              <label className="text-sm font-medium">Description<input className="mt-1 border rounded px-3 py-2 w-full" value={description} onChange={(e)=>setDescription(e.target.value)} /></label>
              <label className="text-sm font-medium">Due Date<input className="mt-1 border rounded px-3 py-2 w-full" type="datetime-local" value={dueDate} onChange={(e)=>setDueDate(e.target.value)} /></label>
              <label className="text-sm font-medium">Assignment File
                <input
                  className="mt-1 border rounded px-3 py-2 w-full"
                  type="file"
                  onChange={(e)=> setFile(e.currentTarget.files?.[0] || null)}
                  required
                />
              </label>
              <div className="flex justify-end gap-2 mt-2">
                <Button variant="secondary" type="button" onClick={()=>setOpenCreate(false)}>Cancel</Button>
                <Button type="submit" disabled={creating}>{creating ? 'Creating...' : 'Create'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
