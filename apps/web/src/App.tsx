import { CRITERIA_DEFINITIONS } from "@tender/shared";

export default function App() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <header className="mb-8 border-b border-slate-200 pb-6">
        <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
          الأساسات جاهزة — Day 1
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
          مُدقّق كراسة الشروط السريع
        </h1>
        <p className="mt-2 text-slate-600">
          Tender Go/No-Go Matrix — تحليل سريع لمطابقة كراسة الشروط مع ملف شركتك مع
          اقتباسات موثّقة وأرقام الصفحات.
        </p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">
          معايير التقييم العشرة الثابتة ({CRITERIA_DEFINITIONS.length})
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {CRITERIA_DEFINITIONS.map((criterion, index) => (
            <div
              key={criterion.code}
              className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                {index + 1}
              </span>
              <div>
                <p className="font-medium text-slate-900">{criterion.nameAr}</p>
                <p className="text-xs text-slate-500" dir="ltr">
                  {criterion.code} — {criterion.nameEn}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

