import { useEffect, useState } from "react";
import { fetchFavorites, deleteFavorite } from "../lib/api";
import type { FavoriteRecipe } from "../lib/supabase";
import { Heart, Clock, Utensils, Trash2, Loader2, AlertCircle, ChevronDown, ChevronUp } from "lucide-react";

export function FavoritesPage() {
  const [favorites, setFavorites] = useState<FavoriteRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchFavorites()
      .then((data) => { if (mounted) setFavorites(data); })
      .catch((e) => { if (mounted) setError(e instanceof Error ? e.message : "Failed to load favorites."); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  const handleRemove = async (id: string) => {
    setRemoving(id);
    try {
      await deleteFavorite(id);
      setFavorites((prev) => prev.filter((f) => f.id !== id));
      if (expanded === id) setExpanded(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not remove favorite.");
    } finally {
      setRemoving(null);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-6 w-6 animate-spin text-sage-600" /></div>;
  }

  return (
    <div className="px-5 sm:px-8 py-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-2.5 mb-2">
        <Heart className="h-6 w-6 text-rose-500" />
        <h1 className="font-serif text-3xl text-charcoal-900">Favorites</h1>
      </div>
      <p className="muted mb-7">Recipes you've loved — used to weight future AI recommendations.</p>

      {error && (
        <div className="mb-5 flex items-start gap-2 text-sm text-clay-700 bg-clay-50 border border-clay-200 rounded-xl px-3.5 py-3">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /><span>{error}</span>
        </div>
      )}

      {favorites.length === 0 && !loading && (
        <div className="text-center py-16 rounded-2xl border border-dashed border-cream-300">
          <Heart className="h-10 w-10 text-rose-200 mx-auto mb-3" />
          <p className="muted">No favorites yet. Heart recipes from the Generate page.</p>
        </div>
      )}

      <div className="space-y-3">
        {favorites.map((fav) => {
          const recipe = fav.recipe_data;
          const open = expanded === fav.id;
          return (
            <div key={fav.id} className="card overflow-hidden">
              <div
                className="flex items-center justify-between gap-3 px-5 py-4 cursor-pointer hover:bg-cream-100/50 transition"
                onClick={() => setExpanded(open ? null : fav.id)}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Heart className="h-3.5 w-3.5 text-rose-400 shrink-0 fill-rose-400" />
                    <span className="font-medium text-charcoal-900 truncate">{fav.recipe_title}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs muted mt-1">
                    <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{recipe.time_minutes}m</span>
                    <span className="inline-flex items-center gap-1"><Utensils className="h-3 w-3" />Serves {recipe.servings}</span>
                    <span>Liked {new Date(fav.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); handleRemove(fav.id); }}
                    disabled={removing === fav.id}
                    className="h-8 w-8 inline-flex items-center justify-center rounded-full text-charcoal-700/40 hover:text-clay-700 hover:bg-clay-50 transition"
                    aria-label="Remove"
                  >
                    {removing === fav.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  </button>
                  {open ? <ChevronUp className="h-4 w-4 text-charcoal-700/40" /> : <ChevronDown className="h-4 w-4 text-charcoal-700/40" />}
                </div>
              </div>

              {open && (
                <div className="px-5 pb-5 border-t border-cream-200 pt-4 animate-fade-up">
                  <p className="text-sm text-charcoal-700 mb-4 leading-relaxed">{recipe.description}</p>
                  <div className="grid sm:grid-cols-2 gap-5">
                    <div>
                      <h3 className="font-serif text-base mb-2">Ingredients</h3>
                      <ul className="space-y-1.5">
                        {recipe.ingredients.map((ing, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-charcoal-700">
                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-rose-400 shrink-0" />{ing}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-serif text-base mb-2">Steps</h3>
                      <ol className="space-y-2">
                        {recipe.steps.map((step, i) => (
                          <li key={i} className="flex gap-2.5 text-sm text-charcoal-700">
                            <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-rose-100 text-rose-600 text-xs font-semibold shrink-0">{i + 1}</span>
                            <span className="leading-relaxed">{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
