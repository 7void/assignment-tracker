import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { listAssignments } from '../api';
import { Link } from 'react-router-dom';

type Day = { date: Date; inCurrentMonth: boolean };

function startOfMonth(d: Date) { const x = new Date(d); x.setDate(1); x.setHours(0,0,0,0); return x; }
function addMonths(d: Date, n: number) { return new Date(d.getFullYear(), d.getMonth()+n, 1); }
function formatMonthYear(d: Date) { return d.toLocaleString(undefined, { month: 'long', year: 'numeric' }); }
function isSameDay(a: Date, b: Date) { return a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate(); }

export const Calendar: React.FC = () => {
  const { accessToken, logout, isStudent } = useAuth();
  const [anchor, setAnchor] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState<Date>(new Date());
  const [assignments, setAssignments] = useState<{ id: string; title: string; dueDate?: string }[]>([]);

  useEffect(() => { if (!accessToken) return; listAssignments(accessToken).then(setAssignments).catch(()=>{}); }, [accessToken]);

  const matrix = useMemo(() => {
  const start = startOfMonth(anchor);
    // determine grid: start from Sunday of the week that contains the 1st
    const startWeekday = start.getDay();
    const gridStart = new Date(start); gridStart.setDate(start.getDate() - startWeekday);
    const totalDays = 42; // 6 rows * 7 cols
    const days: Day[] = [];
    for (let i=0;i<totalDays;i++){
      const d = new Date(gridStart); d.setDate(gridStart.getDate()+i);
      days.push({ date: d, inCurrentMonth: d.getMonth()===anchor.getMonth() });
    }
    return days;
  }, [anchor]);

  const assignmentsByDay = useMemo(() => {
    const map = new Map<string, { id: string; title: string; dueDate?: string }[]>();
    for (const a of assignments) {
      if (!a.dueDate) continue;
      const dt = new Date(a.dueDate);
      const key = dt.toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(a);
    }
    return map;
  }, [assignments]);

  const selectedKey = selected.toDateString();
  const selectedList = assignmentsByDay.get(selectedKey) || [];

  const goPrev = () => setAnchor(prev => addMonths(prev, -1));
  const goNext = () => setAnchor(prev => addMonths(prev, 1));
  const goToday = () => { const t = new Date(); setAnchor(startOfMonth(t)); setSelected(t); };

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
            <Link className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100" to={isStudent?'/student':'/teacher'}>
              <span className="material-symbols-outlined">dashboard</span>
              <p className="text-sm font-medium">Dashboard</p>
            </Link>
            <a className="flex items-center gap-3 px-3 py-2 rounded-lg bg-[#2b6cee]/10 text-[#2b6cee]" href="#">
              <span className="material-symbols-outlined" style={{fontVariationSettings: '"FILL" 1'}}>calendar_month</span>
              <p className="text-sm font-medium">Calendar</p>
            </a>
            <a className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100" href="#">
              <span className="material-symbols-outlined">book</span>
              <p className="text-sm font-medium">Courses</p>
            </a>
            <a className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100" href="#">
              <span className="material-symbols-outlined">task_alt</span>
              <p className="text-sm font-medium">Tasks</p>
            </a>
            <a className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100" href="#">
              <span className="material-symbols-outlined">settings</span>
              <p className="text-sm font-medium">Settings</p>
            </a>
          </nav>
          <div className="flex flex-col gap-4 mt-6">
            <button onClick={logout} className="flex w-full items-center justify-center rounded-lg h-10 px-4 bg-[#2b6cee] text-white text-sm font-bold hover:bg-[#2b6cee]/90">
              <span className="truncate">Log Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 px-4 xl:px-6 py-6 overflow-hidden">
        <header className="flex flex-wrap justify-between items-center gap-4 pb-4 border-b border-gray-200">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold">Calendar</h1>
            <p className="text-sm text-[#616f89]">Keep track of your assignment deadlines.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 items-center justify-center rounded-lg bg-white border border-gray-200 p-1">
              <label className="flex cursor-pointer h-full items-center justify-center rounded px-3 has-[:checked]:bg-[#2b6cee] has-[:checked]:text-white text-sm text-[#616f89]">
                <span>Month</span>
                <input defaultChecked className="invisible w-0" type="radio" name="view" value="Month" />
              </label>
              <label className="flex cursor-pointer h-full items-center justify-center rounded px-3 has-[:checked]:bg-[#2b6cee] has-[:checked]:text-white text-sm text-[#616f89]">
                <span>Week</span>
                <input className="invisible w-0" type="radio" name="view" value="Week" />
              </label>
              <label className="flex cursor-pointer h-full items-center justify-center rounded px-3 has-[:checked]:bg-[#2b6cee] has-[:checked]:text-white text-sm text-[#616f89]">
                <span>Day</span>
                <input className="invisible w-0" type="radio" name="view" value="Day" />
              </label>
            </div>
            <button className="flex min-w-[84px] items-center justify-center gap-2 rounded-lg h-10 px-4 bg-[#2b6cee] text-white text-sm font-bold hover:bg-[#2b6cee]/90">
              <span className="material-symbols-outlined">add</span>
              <span className="truncate">Add New Assignment</span>
            </button>
          </div>
        </header>

        <div className="flex gap-6 mt-4 overflow-hidden">
          {/* Calendar grid */}
          <section className="flex-1 flex flex-col bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <button onClick={goPrev} className="p-2 text-[#616f89] rounded hover:bg-gray-100"><span className="material-symbols-outlined">chevron_left</span></button>
                <button onClick={goNext} className="p-2 text-[#616f89] rounded hover:bg-gray-100"><span className="material-symbols-outlined">chevron_right</span></button>
                <p className="ml-2 font-semibold">{formatMonthYear(anchor)}</p>
              </div>
              <button onClick={goToday} className="h-9 rounded-lg border border-gray-200 px-4 text-sm hover:bg-gray-100">Today</button>
            </div>

            <div className="grid grid-cols-7 grid-rows-[auto,repeat(6,1fr)]">
              {['SUN','MON','TUE','WED','THU','FRI','SAT'].map((d)=> (
                <div key={d} className="text-xs font-bold tracking-wider flex items-center justify-center py-3 border-b border-gray-200 text-[#616f89]">
                  {d}
                </div>
              ))}
              {matrix.map(({date,inCurrentMonth}) => {
                const key = date.toDateString();
                const isToday = isSameDay(date, new Date());
                const isSel = isSameDay(date, selected);
                const items = assignmentsByDay.get(key) || [];
                return (
                  <button
                    key={key}
                    onClick={() => setSelected(date)}
                    className={`relative p-2 text-sm text-right border-l border-t border-gray-200 focus:outline-none hover:bg-gray-50 transition-colors ${inCurrentMonth ? 'text-[#111318]' : 'text-[#616f89]'} ${isSel ? 'ring-2 ring-[#2b6cee]' : ''}`}
                  >
                    <div className={`inline-flex items-center justify-center w-7 h-7 rounded-full ${isToday ? 'bg-[#2b6cee] text-white' : ''}`}>{date.getDate()}</div>
                    {items.length > 0 && (
                      <div className="mt-1 flex items-center justify-center gap-1">
                        {items.slice(0,3).map((_,i) => (
                          <span key={i} className={`w-1.5 h-1.5 rounded-full ${i===0?'bg-yellow-400':i===1?'bg-green-500':'bg-red-500'}`} />
                        ))}
                        {items.length > 3 && <span className="text-[10px] text-[#616f89]">+{items.length-3}</span>}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Side panel */}
          <aside className="w-96 flex-shrink-0 bg-white rounded-lg border border-gray-200 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="font-semibold text-base">Assignments for {selected.toLocaleDateString()}</h3>
            </div>
            <div className="p-4 space-y-4 overflow-y-auto">
              {selectedList.map(a => (
                <div key={a.id} className="border border-gray-200 p-4 rounded-lg">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-[#616f89]">{new Date(a.dueDate!).toLocaleDateString(undefined,{weekday:'short'})}</p>
                      <p className="font-medium text-sm mt-1">{a.title}</p>
                    </div>
                    <span className="text-xs font-medium text-yellow-600 bg-yellow-100 px-2 py-1 rounded-full">Upcoming</span>
                  </div>
                  <Link className="text-[#2b6cee] text-sm font-medium mt-3 inline-block hover:underline" to={isStudent?'/student':'/teacher'}>View Details</Link>
                </div>
              ))}
              {selectedList.length === 0 && (
                <div className="flex flex-col items-center justify-center text-center py-12 text-[#616f89]">
                  <span className="material-symbols-outlined text-5xl opacity-50">event_busy</span>
                  <p className="mt-2 font-medium text-[#111318]">No deadlines</p>
                  <p className="text-sm">This day is clear of any assignments.</p>
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default Calendar;
