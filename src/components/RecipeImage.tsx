import { useEffect, useState } from "react";
import { useI18n } from "../lib/i18n";
import { ImageIcon, Loader2 } from "lucide-react";

interface Props {
  title: string;
  description?: string;
  cuisine?: string;
  mealType?: string;
  ingredients?: string[];
}

/**
 * Recipe image component.
 *
 * Strategy:
 * 1. Build a detailed food search query from recipe metadata (title + cuisine + ingredients).
 * 2. Try Unsplash Source URL (keyless, redirects to a real food photo).
 * 3. If that fails, fall back to a deterministic CSS food illustration.
 *
 * The illustration is always food-themed (icon + gradient) so no non-food image can ever appear.
 */

/** Build a detailed food search query from recipe metadata. */
function buildSearchQuery(title: string, cuisine?: string, mealType?: string, ingredients?: string[]): string {
  const parts: string[] = [];

  const cleanTitle = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .trim();
  if (cleanTitle) parts.push(cleanTitle);

  if (cuisine) parts.push(cuisine.toLowerCase());
  if (mealType) parts.push(mealType.toLowerCase());

  // Add top 2 ingredients for specificity
  if (ingredients && ingredients.length > 0) {
    const topIngredients = ingredients
      .slice(0, 2)
      .map((ing) => ing.toLowerCase().replace(/^[\d./\s]*(?:cups?|cup|tbsp|tsp|oz|g|kg|ml|l|lbs?|lb|cloves?|slices?|pieces?|medium|small|large|bunch|handful|pinch|dash|cans?|jars?|packs?|packets?|sticks?)?\s*/i, "").trim())
      .filter(Boolean);
    parts.push(...topIngredients);
  }

  parts.push("food", "plated", "professional food photography");
  return encodeURIComponent(parts.join(", "));
}

/** Deterministic fallback illustration — always food-themed. */
interface FoodStyle {
  gradient: string;
  emoji: string;
}

const FOOD_STYLES: { match: string[]; style: FoodStyle }[] = [
  { match: ["dosa", "idli", "sambar", "vada", "uttapam", "upma", "pongal"], style: { gradient: "from-amber-200 via-orange-200 to-amber-300", emoji: "🥞" } },
  { match: ["curry", "paneer", "tikka", "masala", "butter chicken", "dal", "chole", "rajma", "kadhi", "korma"], style: { gradient: "from-orange-200 via-red-200 to-amber-200", emoji: "🍲" } },
  { match: ["naan", "roti", "chapati", "paratha", "phulka", "kulcha", "puri", "bhatura", "bread", "loaf", "bun", "bagel", "baguette"], style: { gradient: "from-amber-100 via-yellow-200 to-amber-200", emoji: "🫓" } },
  { match: ["biryani", "pulao", "pilaf", "fried rice", "jeera rice", "lemon rice", "curd rice", "rice", "bowl", "grain"], style: { gradient: "from-yellow-100 via-amber-200 to-orange-200", emoji: "🍚" } },
  { match: ["samosa", "pakora", "bhaji", "vada pav", "pani puri", "chaat", "kachori", "dhokla", "khaman"], style: { gradient: "from-orange-200 via-amber-200 to-yellow-200", emoji: "🥟" } },
  { match: ["halwa", "kheer", "payasam", "laddu", "barfi", "gulab jamun", "jalebi", "rasmalai", "sheera", "cake", "cookie", "brownie", "pudding", "mousse", "tart", "pie", "cheesecake", "ice cream", "sorbet", "dessert"], style: { gradient: "from-pink-200 via-rose-200 to-amber-200", emoji: "🍰" } },
  { match: ["pasta", "spaghetti", "penne", "fusilli", "lasagna", "ravioli", "gnocchi", "risotto"], style: { gradient: "from-red-200 via-orange-200 to-yellow-200", emoji: "🍝" } },
  { match: ["pizza", "flatbread", "focaccia", "calzone"], style: { gradient: "from-red-200 via-amber-200 to-yellow-200", emoji: "🍕" } },
  { match: ["salad", "quinoa", "tabbouleh", "caesar", "coleslaw", "greek salad", "caprese"], style: { gradient: "from-green-200 via-emerald-200 to-lime-200", emoji: "🥗" } },
  { match: ["soup", "broth", "stew", "ramen", "pho", "minestrone", "lentil soup", "tomato soup"], style: { gradient: "from-orange-200 via-amber-200 to-red-200", emoji: "🍜" } },
  { match: ["sandwich", "burger", "wrap", "taco", "burrito", "quesadilla", "panini", "sub"], style: { gradient: "from-amber-200 via-orange-200 to-rose-200", emoji: "🥪" } },
  { match: ["omelette", "omelet", "scrambled", "egg", "frittata", "shakshuka", "avocado toast", "french toast", "pancake", "waffle", "breakfast", "brunch"], style: { gradient: "from-yellow-200 via-amber-200 to-orange-200", emoji: "🍳" } },
  { match: ["stir fry", "noodles", "chow mein", "hakka", "schezwan", "dumpling", "momos", "bao", "spring roll"], style: { gradient: "from-amber-200 via-orange-200 to-red-200", emoji: "🥡" } },
  { match: ["sushi", "onigiri", "miso", "tempura", "teriyaki", "donburi", "bento"], style: { gradient: "from-rose-200 via-amber-200 to-stone-200", emoji: "🍣" } },
  { match: ["enchilada", "tostada", "nachos", "fajita", "tortilla", "guacamole", "salsa"], style: { gradient: "from-amber-200 via-lime-200 to-red-200", emoji: "🌮" } },
  { match: ["hummus", "falafel", "shawarma", "kebab", "mezze", "baba ganoush"], style: { gradient: "from-amber-200 via-yellow-200 to-lime-200", emoji: "🧆" } },
  { match: ["smoothie", "juice", "shake", "lassi", "buttermilk", "tea", "coffee", "chai", "drinks", "smoothies"], style: { gradient: "from-amber-200 via-orange-200 to-rose-200", emoji: "🥤" } },
  { match: ["vegetable", "veggie", "sabzi", "bhindi", "gobi", "aloo", "baingan", "palak", "mushroom", "leaf", "spinach"], style: { gradient: "from-green-200 via-emerald-200 to-teal-200", emoji: "🥬" } },
  { match: ["lentil", "bean", "chickpea", "chana", "mung", "moong", "sprout"], style: { gradient: "from-amber-200 via-yellow-200 to-lime-200", emoji: "🫘" } },
  { match: ["chicken", "mutton", "lamb", "beef", "pork", "meat", "keema", "rogan"], style: { gradient: "from-red-200 via-rose-200 to-amber-200", emoji: "🍖" } },
  { match: ["fish", "prawn", "shrimp", "salmon", "tuna", "crab", "lobster", "seafood"], style: { gradient: "from-blue-200 via-cyan-200 to-teal-200", emoji: "🐟" } },
];

const DEFAULT_STYLE: FoodStyle = { gradient: "from-amber-200 via-orange-200 to-rose-200", emoji: "🍽️" };

function matchStyle(title: string, cuisine?: string, mealType?: string, ingredients?: string[]): FoodStyle {
  const searchText = [
    title.toLowerCase(),
    (cuisine ?? "").toLowerCase(),
    (mealType ?? "").toLowerCase(),
    (ingredients ?? []).join(" ").toLowerCase(),
  ].join(" ");

  for (const entry of FOOD_STYLES) {
    for (const keyword of entry.match) {
      if (searchText.includes(keyword)) return entry.style;
    }
  }
  return DEFAULT_STYLE;
}

function FallbackIllustration({ title, cuisine, mealType, ingredients, compact = false }: {
  title: string;
  cuisine?: string;
  mealType?: string;
  ingredients?: string[];
  compact?: boolean;
}) {
  const safeTitle = title?.trim() || "Homemade Dish";
  const style = matchStyle(safeTitle, cuisine, mealType, ingredients);

  if (compact) {
    return (
      <div className={`absolute inset-0 flex items-center justify-center bg-gradient-to-br ${style.gradient}`}>
        <span className="text-4xl opacity-80">{style.emoji}</span>
      </div>
    );
  }

  return (
    <div className={`relative w-full aspect-[3/2] rounded-2xl overflow-hidden border border-cream-200 bg-gradient-to-br ${style.gradient} flex items-center justify-center`}>
      <div className="absolute top-4 right-4 h-20 w-20 rounded-full bg-white/20 blur-sm" />
      <div className="absolute bottom-6 left-6 h-16 w-16 rounded-full bg-white/15 blur-sm" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-32 w-32 rounded-full bg-white/10 blur-md" />
      <div className="relative text-center px-6 z-10">
        <div className="text-5xl mb-3">{style.emoji}</div>
        <p className="font-serif text-lg text-charcoal-800 leading-snug line-clamp-2 max-w-xs mx-auto">{safeTitle}</p>
      </div>
    </div>
  );
}

/** Shared image loading hook with timeout. */
function useImageLoader(url: string | null, timeoutMs = 10000) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");

  useEffect(() => {
    if (!url) {
      setStatus("error");
      return;
    }
    setStatus("loading");
    const img = new Image();
    img.src = url;
    img.onload = () => setStatus("loaded");
    img.onerror = () => setStatus("error");
    const timeout = setTimeout(() => {
      setStatus((prev) => (prev === "loading" ? "error" : prev));
    }, timeoutMs);
    return () => {
      img.onload = null;
      img.onerror = null;
      clearTimeout(timeout);
    };
  }, [url, timeoutMs]);

  return status;
}

/** Compact image for modal headers — fills its container, no fixed aspect ratio. */
export function CompactRecipeImage({ title, cuisine, mealType, ingredients }: Omit<Props, "description">) {
  const safeTitle = title?.trim() || "Homemade Dish";
  const query = buildSearchQuery(safeTitle, cuisine, mealType, ingredients);
  const imageUrl = `https://source.unsplash.com/featured/?${query}`;
  const status = useImageLoader(imageUrl);

  if (status === "error") {
    return <FallbackIllustration title={safeTitle} cuisine={cuisine} mealType={mealType} ingredients={ingredients} compact />;
  }

  return (
    <>
      {status === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-cream-100 to-sage-50 animate-pulse">
          <Loader2 className="h-5 w-5 animate-spin text-sage-600" />
        </div>
      )}
      <img
        src={imageUrl}
        alt={safeTitle}
        className={`w-full h-full object-cover transition-opacity duration-500 ${status === "loaded" ? "opacity-100" : "opacity-0"}`}
        loading="lazy"
      />
    </>
  );
}

export function RecipeImage({ title, description: _description, cuisine, mealType, ingredients }: Props) {
  const { t } = useI18n();
  const safeTitle = title?.trim() || "Homemade Dish";
  const query = buildSearchQuery(safeTitle, cuisine, mealType, ingredients);
  const imageUrl = `https://source.unsplash.com/featured/?${query}`;
  const status = useImageLoader(imageUrl);

  if (status === "error") {
    return <FallbackIllustration title={safeTitle} cuisine={cuisine} mealType={mealType} ingredients={ingredients} />;
  }

  return (
    <div className="relative w-full aspect-[3/2] rounded-2xl overflow-hidden bg-cream-100 border border-cream-200">
      {status === "loading" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-cream-100 to-sage-50 animate-pulse">
          <Loader2 className="h-6 w-6 animate-spin text-sage-600" />
          <p className="text-xs muted">{t("loadingImage")}</p>
        </div>
      )}
      <img
        src={imageUrl}
        alt={safeTitle}
        className={`w-full h-full object-cover transition-opacity duration-500 ${status === "loaded" ? "opacity-100" : "opacity-0"}`}
        loading="lazy"
      />
    </div>
  );
}
