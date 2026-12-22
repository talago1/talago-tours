'use client';

import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Play, Loader2, CheckCircle2, AlertCircle, Layers } from 'lucide-react';

interface JobSummary {
  id: string;
  entityType: string;
  entityId: string;
  status: string;
  targetLangs: string;
  totalChunks: number;
  doneChunks: number;
  failedChunks: number;
  percent: number;
  updatedAt: string;
}

export default function ResumableTranslationQueue() {
  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [resumingId, setResumingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/translations/jobs');
      if (res.ok) {
        const d = await res.json();
        setJobs(d.jobs || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleResume = async (jobId: string) => {
    setResumingId(jobId);
    try {
      // Step up to 5 pending/failed chunks per click without restarting completed chunks
      for (let i = 0; i < 5; i++) {
        const res = await fetch('/api/admin/translate/job/step', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jobId }),
        });
        if (!res.ok) break;
        const d = await res.json();
        if (d.done || d.job?.status === 'DONE') break;
      }
      await load();
    } finally {
      setResumingId(null);
    }
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 dark:border-white/10 dark:bg-[#0B1528]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:bg-[#FFD700]/15 dark:text-[#FFD700]">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">Resumable AI Translation Queue</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Checkpointed per-chunk jobs. Interrupted translations resume exactly where they stopped.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold dark:border-white/10"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="py-6 flex justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-sky-500" />
        </div>
      ) : jobs.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
          No translation jobs recorded yet. Launch a translation from any Experience, Stay, or Content Page.
        </p>
      ) : (
        <div className="space-y-2.5">
          {jobs.map((job) => {
            const isDone = job.status === 'DONE';
            return (
              <div
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#070F1E]"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs font-black text-slate-900 dark:text-white">
                    <span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[10px] text-sky-700 dark:text-[#00E5FF]">
                      {job.entityType}
                    </span>
                    <span className="truncate">{job.entityId}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Languages: {job.targetLangs} · {job.doneChunks}/{job.totalChunks} chunks ({job.percent}%)
                    {job.failedChunks > 0 && ` · ${job.failedChunks} failed`}
                  </p>
                  <div className="h-1.5 w-56 max-w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all ${isDone ? 'bg-emerald-500' : 'bg-sky-500 dark:bg-[#00E5FF]'}`}
                      style={{ width: `${job.percent}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isDone ? (
                    <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Done
                    </span>
                  ) : (
                    <>
                      {job.failedChunks > 0 && <AlertCircle className="h-4 w-4 text-rose-500" />}
                      <button
                        type="button"
                        disabled={resumingId === job.id}
                        onClick={() => handleResume(job.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-black text-white hover:bg-sky-500 disabled:opacity-50 dark:bg-[#00E5FF] dark:text-[#070F1E]"
                      >
                        {resumingId === job.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Play className="h-3.5 w-3.5" />
                        )}
                        Resume
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
