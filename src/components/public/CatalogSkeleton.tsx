export default function CatalogSkeleton() {
  return (
    <main className="min-h-screen bg-[#070F1E] text-[#F8FAFC]">
      <div className="border-b border-white/10 bg-[#0B1528]/70 px-5 py-16 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-7xl space-y-4">
          <div className="h-6 w-40 rounded-full bg-white/10 animate-pulse" />
          <div className="h-10 w-80 max-w-full rounded-xl bg-white/10 animate-pulse" />
          <div className="h-4 w-96 max-w-full rounded bg-white/10 animate-pulse" />
          <div className="mt-6 h-12 max-w-2xl rounded-2xl bg-white/10 animate-pulse" />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10">
        <div className="h-16 rounded-xl bg-white/5 animate-pulse mb-8" />
        <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[360px] sm:h-[410px] rounded-[2rem] border border-white/10 bg-[#0B1528] p-5 flex flex-col justify-between animate-pulse"
            >
              <div className="flex justify-between">
                <div className="h-6 w-24 rounded-full bg-white/10" />
                <div className="h-8 w-8 rounded-full bg-white/10" />
              </div>
              <div className="space-y-3">
                <div className="h-5 w-3/4 rounded bg-white/10" />
                <div className="h-4 w-1/2 rounded bg-white/10" />
                <div className="h-8 w-full rounded-xl bg-white/10" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
