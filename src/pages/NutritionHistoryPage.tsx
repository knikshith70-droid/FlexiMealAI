import { useEffect, useState } from "react";
import { fetchNutritionHistory } from "../lib/api";
import type { NutritionHistoryEntry, Nutrition } from "../lib/supabase";
import { BarChart2, Flame, Loader2, AlertCircle, Calendar, Beef, Wheat, Droplet } from "lucide-react";

type View = "weekly" | "monthly";

function startOf(view: View) {
  const d = new Date();
  if (view === "weekly") {
    const day = d.getDay();
    d.setDate(d.getDate() - day);
  } else {
    d.setDate(1);
  }
  d.setHours(0, 0, 0, 0);
  return d;
}

function sumNutrition(entries: NutritionHistoryEntry[]): Nutrition {
  return entries.reduce(
    (acc, e) => ({
      calories: acc.calories + (e.nutrition?.calories ?? 0),
      protein_g: acc.protein_g + (e.nutrition?.protein_g ?? 0),
      carbs_g: acc.carbs_g + (e.nutrition?.carbs_g ?? 0),
      fat_g: acc.fat_g + (e.nutrition?.fat_g ?? 0),
      fiber_g: acc.fiber_g + (e.nutrition?.fiber_g ?? 0),
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 },
  );
}

export function NutritionHistoryPage() {
  const [entries, setEntries] = useState<NutritionHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>("weekly");

  useEffect(() => {
    let mounted = true;
    fetchNutritionHistory(100)
      .then((data) => { if (mounted) setEntries(data); })
      .catch((e) => { if (mounted) setError(e instanceof Error ? e.message : "Failed to load history."); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  const windowStart = startOf(view);
  const windowEntries = entries.filter((e) => new Date(e.generated_at) >= windowStart);
  const totals = sumNutrition(windowEntries);

  const avgCalories = windowEntries.length > 0
    ? Math.round(totals.calories / windowEntries.length)
    : null;

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-6 w-6 animate-spin text-sage-600" /></div>;
  }

  return (
    <div className="px-5 sm:px-8 py-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-2.5 mb-2">
        <BarChart2 className="h-6 w-6 text-emerald-600" />
        <h1 className="font-serif text-3xl text-charcoal-900">Nutrition History</h1>
      </div>
      <p className="muted mb-6">A log of every recipe you've generated, with AI nutrition estimates.</p>

      {error && (
        <div className="mb-5 flex items-start gap-2 text-sm text-clay-700 bg-clay-50 border border-clay-200 rounded-xl px-3.5 py-3">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /><span>{error}</span>
        </div>
      )}

      {/* View toggle */}
      <div className="flex items-center gap-2 mb-6">
        <Calendar className="h-4 w-4 text-charcoal-700/50" />
        {(["weekly", "monthly"] as View[]).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={`chip ${view === v ? "chip-on" : "chip-off"} text-xs`}
          >
            {v === "weekly" ? "This Week" : "This Month"}
          </button>
        ))}
      </div>

      {/* Summary cards */}
      {windowEntries.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8">
          <SummaryCard icon={<Flame className="h-5 w-5 text-clay-500" />} label="Calories" value={`${totals.calories}`} unit="kcal total" color="bg-clay-50 border-clay-200" />
          <SummaryCard icon={<Beef className="h-5 w-5 text-sage-600" />} label="Protein" value={`${Math.round(totals.protein_g)}g`} unit="total" color="bg-sage-50 border-sage-200" />
          <SummaryCard icon={<Wheat className="h-5 w-5 text-amber-500" />} label="Carbs" value={`${Math.round(totals.carbs_g)}g`} unit="total" color="bg-amber-50 border-amber-200" />
          <SummaryCard icon={<Droplet className="h-5 w-5 text-rose-400" />} label="Fat" value={`${Math.round(totals.fat_g)}g`} unit="total" color="bg-rose-50 border-rose-200" />
          <SummaryCard icon={<Flame className="h-5 w-5 text-emerald-600" />} label="Avg/recipe" value={avgCalories != null ? `${avgCalories}` : "—"} unit="kcal avg" color="bg-emerald-50 border-emerald-200" />
        </div>
      )}

      {entries.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-dashed border-cream-300">
          <BarChart2 className="h-10 w-10 text-charcoal-700/20 mx-auto mb-3" />
          <p className="muted">No history yet. Generate recipes to see your nutrition log here.</p>
        </div>
      ) : (
        <>
          {windowEntries.length === 0 && (
            <div className="text-center py-8 rounded-xl bg-cream-100 border border-cream-200 mb-6">
              <p className="muted text-sm">No recipes generated {view === "weekly" ? "this week" : "this month"} yet.</p>
            </div>
          )}

          <h2 className="font-serif text-xl mb-4">All entries</h2>
          <div className="space-y-2">
            {entries.map((entry) => (
              <div key={entry.id} className="card px-4 sm:px-5 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium text-charcoal-900 text-sm truncate">{entry.recipe_title}</div>
                    <div className="text-xs muted mt-0.5 capitalize">{entry.meal_type} · {new Date(entry.generated_at).toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" })}</div>
                  </div>
                  {entry.nutrition && (
                    <div className="flex flex-wrap gap-x-3 gap-y-1 justify-end shrink-0 text-xs">
                      <span className="text-clay-700 font-medium">{entry.nutrition.calories} kcal</span>
                      <span className="muted">P {entry.nutrition.protein_g}g</span>
                      <span className="muted">C {entry.nutrition.carbs_g}g</span>
                      <span className="muted">F {entry.nutrition.fat_g}g</span>
                    </div>
                  )}
                </div>
                {/* Inline calorie bar */}
                {entry.nutrition?.calories != null && entry.nutrition.calories > 0 && (
                  <div className="mt-2.5 h-1.5 rounded-full bg-cream-200 overflow-hidden">
                    <div
                      className="h-full bg-sage-500 rounded-full"
                      style={{ width: `${Math.min(100, (entry.nutrition.calories / 800) * 100)}%` }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function SummaryCard({ icon, label, value, unit, color }: { icon: React.ReactNode; label: string; value: string; unit: string; color: string }) {
  return (
    <div className={`card p-4 border ${color}`}>
      <div className="mb-2">{icon}</div>
      <div className="font-serif text-xl text-charcoal-900">{value}</div>
      <div className="text-xs muted mt-0.5">{label}</div>
      <div className="text-[10px] text-charcoal-700/40">{unit}</div>
    </div>
  );
}
