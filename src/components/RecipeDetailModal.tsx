import { useState } from "react";
import type { PantryItem, Recipe } from "../lib/supabase";
import { saveRecipe } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { RecipeImage } from "./RecipeImage";
import { NutritionChart } from "./NutritionChart";
import {
  Bookmark, Check, Clock, Flame, Leaf, Loader2, X, Utensils, Users, RefreshCw,
  ShoppingCart, Plus, AlertCircle,
} from "lucide-react";

interface Props {
  recipe: Recipe | null | undefined;
  pantry: PantryItem[] | null | undefined;
  onClose: () => void;
  onRegenerate?: () => void;
  regenerating?: boolean;
  mealSlot?: string;
}

export function RecipeDetailModal({ recipe, pantry, onClose, onRegenerate, regenerating, mealSlot }: Props) {
  const { t } = useI18n();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [shoppingList, setShoppingList] = useState<string[]>([]);
  const [addedToShopping, setAddedToShopping] = useState(false);

  // Guard: If no recipe, show error state
  if (!recipe) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-900/50 backdrop-blur-sm animate-fade-in" onClick={onClose}>
        <div
          className="bg-cream-50 rounded-2xl shadow-2xl w-full max-w-md p-6 text-center animate-pop"
          onClick={(e) => e.stopPropagation()}
        >
          <AlertCircle className="h-12 w-12 text-clay-500 mx-auto mb-4" />
          <h2 className="font-serif text-xl text-charcoal-900 mb-2">{t("recipeUnavailable")}</h2>
          <p className="text-charcoal-700 text-sm mb-4">{t("recipeUnavailableDesc")}</p>
          <button type="button" onClick={onClose} className="btn-primary">
            {t("close")}
          </button>
        </div>
      </div>
    );
  }

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveRecipe(safeRecipe);
      setSaved(true);
    } catch {
      // Silently fail for now
    } finally {
      setSaving(false);
    }
  };

  // Safe defaults for all recipe fields
  const safeRecipe = {
    title: recipe?.title ?? "Untitled Recipe",
    description: recipe?.description ?? "",
    time_minutes: recipe?.time_minutes ?? 30,
    servings: recipe?.servings ?? 1,
    ingredients: Array.isArray(recipe?.ingredients) ? recipe.ingredients : [],
    steps: Array.isArray(recipe?.steps) ? recipe.steps : [],
    tags: Array.isArray(recipe?.tags) ? recipe.tags : [],
    nutrition: recipe?.nutrition ?? undefined,
  };

  // Check which ingredients are available in pantry
  const safePantry = Array.isArray(pantry) ? pantry : [];
  const pantryNames = new Set(safePantry.map((p) => p.name.toLowerCase()));
  const ingredientStatus = safeRecipe.ingredients.map((ing) => {
    const ingLower = ing.toLowerCase();
    const isAvailable = Array.from(pantryNames).some((p) => ingLower.includes(p) || p.includes(ingLower.split(" ")[0] || ""));
    return { ingredient: ing, available: isAvailable };
  });

  const availableCount = ingredientStatus.filter((i) => i.available).length;
  const missingIngredients = ingredientStatus.filter((i) => !i.available).map((i) => i.ingredient);

  const toggleShoppingItem = (item: string) => {
    setShoppingList((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const addAllToShoppingList = () => {
    setShoppingList(missingIngredients);
    setAddedToShopping(true);
    // In a real app, this would persist to a shopping_list table
    setTimeout(() => setAddedToShopping(false), 2000);
  };

  // Estimate difficulty based on steps and time
  const getDifficulty = () => {
    if (safeRecipe.steps.length <= 5 && safeRecipe.time_minutes <= 20) return t("difficultyEasy");
    if (safeRecipe.steps.length <= 10 && safeRecipe.time_minutes <= 45) return t("difficultyMedium");
    return t("difficultyHard");
  };

  // Estimate prep vs cook time (split total roughly 40/60)
  const prepTime = Math.round(safeRecipe.time_minutes * 0.4);
  const cookTime = Math.round(safeRecipe.time_minutes * 0.6);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-900/50 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div
        className="bg-cream-50 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col animate-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative shrink-0">
          <div className="p-4 sm:p-6 pb-4">
            <RecipeImage title={safeRecipe.title} description={safeRecipe.description} />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 h-9 w-9 inline-flex items-center justify-center rounded-full bg-charcoal-900/40 text-cream-50 hover:bg-charcoal-900/60 transition"
            aria-label={t("close")}
          >
            <X className="h-5 w-5" />
          </button>
          {mealSlot && (
            <div className="absolute top-3 left-3 px-3 py-1.5 rounded-full bg-sage-600 text-cream-50 text-xs font-semibold uppercase tracking-wide">
              {mealSlot}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 pt-0">
          <div className="mb-4">
            <h2 className="font-serif text-2xl sm:text-3xl text-charcoal-900">{safeRecipe.title}</h2>
            {safeRecipe.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {safeRecipe.tags.map((tag, i) => (
                  <span key={i} className="inline-flex items-center rounded-full bg-sage-100 text-sage-800 text-xs font-medium px-2.5 py-1">{tag}</span>
                ))}
              </div>
            )}
          </div>

          <p className="text-charcoal-700 leading-relaxed mb-5">{safeRecipe.description}</p>

          {/* Time and servings grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
            <div className="rounded-xl bg-cream-100/70 border border-cream-200 px-3 py-2.5 text-center">
              <div className="text-xs text-charcoal-700/70 mb-0.5">{t("prepTime")}</div>
              <div className="font-semibold text-charcoal-900">{prepTime} {t("min")}</div>
            </div>
            <div className="rounded-xl bg-cream-100/70 border border-cream-200 px-3 py-2.5 text-center">
              <div className="text-xs text-charcoal-700/70 mb-0.5">{t("cookTimeLabel")}</div>
              <div className="font-semibold text-charcoal-900">{cookTime} {t("min")}</div>
            </div>
            <div className="rounded-xl bg-cream-100/70 border border-cream-200 px-3 py-2.5 text-center">
              <div className="text-xs text-charcoal-700/70 mb-0.5">{t("totalTime")}</div>
              <div className="font-semibold text-charcoal-900">{safeRecipe.time_minutes} {t("min")}</div>
            </div>
            <div className="rounded-xl bg-cream-100/70 border border-cream-200 px-3 py-2.5 text-center">
              <div className="text-xs text-charcoal-700/70 mb-0.5">{t("servings")}</div>
              <div className="font-semibold text-charcoal-900">{safeRecipe.servings}</div>
            </div>
          </div>

          {/* Difficulty */}
          <div className="flex items-center gap-4 mb-5">
            <div className="flex items-center gap-2 text-sm text-charcoal-700">
              <Flame className="h-4 w-4 text-sage-600" />
              <span>{t("difficulty")}: <span className="font-medium text-charcoal-900">{getDifficulty()}</span></span>
            </div>
            <div className="flex items-center gap-2 text-sm text-charcoal-700">
              <Users className="h-4 w-4 text-sage-600" />
              <span>{t("serves")} <span className="font-medium text-charcoal-900">{safeRecipe.servings}</span></span>
            </div>
          </div>

          {/* Pantry status */}
          <div className="rounded-xl bg-sage-50 border border-sage-200 px-4 py-3 mb-5">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-sm font-medium text-sage-800">
                <Leaf className="h-4 w-4" />
                {t("pantryStatus")}
              </div>
              <span className="text-xs text-sage-700">{availableCount}/{safeRecipe.ingredients.length} {t("available")}</span>
            </div>
            <div className="h-2 rounded-full bg-sage-200 overflow-hidden">
              <div
                className="h-full bg-sage-500 rounded-full transition-all"
                style={{ width: `${safeRecipe.ingredients.length > 0 ? (availableCount / safeRecipe.ingredients.length) * 100 : 0}%` }}
              />
            </div>
            {missingIngredients.length > 0 && (
              <div className="mt-3">
                <p className="text-xs text-sage-700 mb-2">{t("missingIngredients")}</p>
                <div className="flex flex-wrap gap-1.5">
                  {missingIngredients.map((ing, i) => (
                    <span key={i} className="inline-flex items-center gap-1 rounded-full bg-charcoal-900/5 text-charcoal-700 text-xs px-2 py-1">
                      {shoppingList.includes(ing) && <Check className="h-3 w-3 text-sage-600" />}
                      {ing}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Ingredients */}
          <div className="mb-6">
            <h3 className="font-serif text-lg mb-3 flex items-center gap-2">
              <Utensils className="h-5 w-5 text-sage-600" />
              {t("ingredients")}
            </h3>
            {safeRecipe.ingredients.length > 0 ? (
              <ul className="space-y-2">
                {ingredientStatus.map((item, i) => (
                  <li
                    key={i}
                    className={`flex items-start gap-3 p-2 rounded-lg transition cursor-pointer ${
                      shoppingList.includes(item.ingredient)
                        ? "bg-sage-100 border border-sage-200"
                        : item.available
                        ? "bg-cream-50"
                        : "bg-charcoal-900/5 hover:bg-charcoal-900/10"
                    }`}
                    onClick={() => !item.available && toggleShoppingItem(item.ingredient)}
                  >
                    {!item.available && !shoppingList.includes(item.ingredient) && (
                      <Plus className="h-4 w-4 text-charcoal-700/50 mt-0.5 shrink-0" />
                    )}
                    {!item.available && shoppingList.includes(item.ingredient) && (
                      <Check className="h-4 w-4 text-sage-600 mt-0.5 shrink-0" />
                    )}
                    {item.available && (
                      <Check className="h-4 w-4 text-sage-600 mt-0.5 shrink-0" />
                    )}
                    <span className={`text-sm ${item.available ? "text-charcoal-700" : "text-charcoal-900"}`}>
                      {item.ingredient}
                    </span>
                    {item.available && (
                      <span className="text-xs text-sage-600 ml-auto">{t("inPantry")}</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-charcoal-700/70 italic">{t("noIngredients")}</p>
            )}
          </div>

          {/* Steps */}
          <div className="mb-6">
            <h3 className="font-serif text-lg mb-3 flex items-center gap-2">
              <Clock className="h-5 w-5 text-sage-600" />
              {t("instructions")}
            </h3>
            {safeRecipe.steps.length > 0 ? (
              <ol className="space-y-4">
                {safeRecipe.steps.map((step, i) => (
                  <li key={i} className="flex gap-4">
                    <span className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-sage-100 text-sage-700 text-sm font-semibold shrink-0">
                      {i + 1}
                    </span>
                    <span className="text-charcoal-700 leading-relaxed pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-charcoal-700/70 italic">{t("noInstructions")}</p>
            )}
          </div>

          {/* Nutrition */}
          {safeRecipe.nutrition && (
            <div className="mb-6">
              <NutritionChart nutrition={safeRecipe.nutrition} servings={safeRecipe.servings} />
            </div>
          )}

          {/* Shopping list summary */}
          {shoppingList.length > 0 && (
            <div className="rounded-xl bg-clay-50 border border-clay-200 px-4 py-3 mb-5 animate-fade-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-clay-700 text-sm font-medium">
                  <ShoppingCart className="h-4 w-4" />
                  {t("shoppingList")} ({shoppingList.length})
                </div>
                <button
                  type="button"
                  onClick={() => setShoppingList([])}
                  className="text-xs text-clay-600 hover:text-clay-800 underline"
                >
                  {t("clear")}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="shrink-0 border-t border-cream-200 bg-cream-100/50 px-4 sm:px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || saved}
              className="btn-secondary"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <Check className="h-4 w-4 text-sage-700" /> : <Bookmark className="h-4 w-4" />}
              {saved ? t("saved") : t("saveRecipe")}
            </button>

            {missingIngredients.length > 0 && (
              <button
                type="button"
                onClick={addAllToShoppingList}
                disabled={addedToShopping}
                className="btn-secondary"
              >
                {addedToShopping ? <Check className="h-4 w-4 text-sage-700" /> : <ShoppingCart className="h-4 w-4" />}
                {addedToShopping ? t("addedToList") : t("addAllToShopping")}
              </button>
            )}

            {onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                disabled={regenerating}
                className="btn-ghost"
              >
                {regenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                {t("regenerate")}
              </button>
            )}

            <div className="flex-1" />

            <button
              type="button"
              onClick={onClose}
              className="btn-ghost"
            >
              <X className="h-4 w-4" />
              {t("close")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
