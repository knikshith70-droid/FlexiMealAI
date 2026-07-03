import { useEffect, useState } from "react";
import { useI18n } from "../lib/i18n";
import { Loader2, UtensilsCrossed } from "lucide-react";

interface Props {
  title: string;
  description?: string;
  cuisine?: string;
  mealType?: string;
  ingredients?: string[];
}

/**
 * Recipe image component using curated Pexels CDN photos.
 *
 * Photo IDs are verified to return HTTP 200 from images.pexels.com.
 * URLs are constructed directly — no API key, no CORS issues, no rate limits.
 * The same recipe title always maps to the same photo (deterministic hash).
 */

const PEXELS_BASE = "https://images.pexels.com/photos";
const PEXELS_PARAMS = "?auto=compress&cs=tinysrgb&w=800&h=533&fit=crop";

interface FoodCategory {
  match: string[];
  photos: number[];
}

const CATEGORIES: FoodCategory[] = [
  {
    match: ["dosa", "idli", "sambar", "vada", "uttapam", "upma", "pongal", "pesarattu", "appam"],
    photos: [4518843, 1640774, 376461, 3026805],
  },
  {
    match: ["curry", "paneer", "tikka", "masala", "butter chicken", "dal", "chole", "rajma", "kadhi", "korma", "rogan", "keema"],
    photos: [1279330, 1410235, 533325, 1413423, 461198, 248412],
  },
  {
    match: ["biryani", "pulao", "pilaf", "fried rice", "jeera rice", "lemon rice", "curd rice", "rice"],
    photos: [3338497, 2664216, 4198015, 1640777],
  },
  {
    match: ["naan", "roti", "chapati", "paratha", "phulka", "kulcha", "puri", "bhatura", "bread", "loaf", "bun", "bagel", "baguette", "focaccia"],
    photos: [1583884, 4518843, 1640774],
  },
  {
    match: ["samosa", "pakora", "bhaji", "vada pav", "pani puri", "chaat", "kachori", "dhokla", "khaman", "fritter"],
    photos: [533325, 1413423, 461198],
  },
  {
    match: ["halwa", "kheer", "payasam", "laddu", "barfi", "gulab jamun", "jalebi", "rasmalai", "sheera", "cake", "cookie", "brownie", "pudding", "mousse", "tart", "pie", "cheesecake", "ice cream", "sorbet", "dessert", "sweet"],
    photos: [1437267, 3026805, 70497, 1640771],
  },
  {
    match: ["pasta", "spaghetti", "penne", "fusilli", "lasagna", "ravioli", "gnocchi", "risotto", "noodles", "chow mein", "hakka", "schezwan"],
    photos: [1437267, 1279330, 1410235, 4518843],
  },
  {
    match: ["pizza", "flatbread", "calzone"],
    photos: [70497, 1640777, 4198015],
  },
  {
    match: ["salad", "quinoa", "tabbouleh", "caesar", "coleslaw", "greek salad", "caprese", "leaf", "spinach", "fresh"],
    photos: [1213710, 1059900, 2664216, 3338497],
  },
  {
    match: ["soup", "broth", "stew", "ramen", "pho", "minestrone", "lentil soup", "tomato soup", "rasam"],
    photos: [539451, 793785, 1393382, 699953],
  },
  {
    match: ["sandwich", "burger", "wrap", "taco", "burrito", "quesadilla", "panini", "sub", "roll"],
    photos: [1640777, 533325, 1413423],
  },
  {
    match: ["omelette", "omelet", "scrambled", "egg", "frittata", "shakshuka", "avocado toast", "french toast", "pancake", "waffle", "breakfast", "brunch"],
    photos: [4518843, 1640774, 376461, 3026805],
  },
  {
    match: ["dumpling", "momos", "bao", "spring roll", "dim sum"],
    photos: [3214285, 539451, 699953],
  },
  {
    match: ["sushi", "onigiri", "tempura", "teriyaki", "donburi", "bento"],
    photos: [1279330, 1410235, 2098085],
  },
  {
    match: ["enchilada", "tostada", "nachos", "fajita", "tortilla", "guacamole", "salsa", "mexican"],
    photos: [1413423, 461198, 533325],
  },
  {
    match: ["hummus", "falafel", "shawarma", "kebab", "mezze", "baba ganoush", "middle eastern"],
    photos: [4518843, 1640774, 376461],
  },
  {
    match: ["smoothie", "juice", "shake", "lassi", "buttermilk", "tea", "coffee", "chai", "drinks", "smoothies", "drink"],
    photos: [539451, 793785, 1393382],
  },
  {
    match: ["vegetable", "veggie", "sabzi", "bhindi", "gobi", "aloo", "baingan", "palak", "mushroom", "stir fry", "stir-fry"],
    photos: [2664216, 3338497, 4198015, 1640777],
  },
  {
    match: ["lentil", "bean", "chickpea", "chana", "mung", "moong", "sprout", "legume"],
    photos: [1279330, 533325, 1410235],
  },
  {
    match: ["chicken", "mutton", "lamb", "beef", "pork", "meat", "steak", "grill", "roast"],
    photos: [1413423, 461198, 248412, 533325],
  },
  {
    match: ["fish", "prawn", "shrimp", "salmon", "tuna", "crab", "lobster", "seafood"],
    photos: [1279330, 1410235, 4198015],
  },
];

const GENERIC_FOOD_PHOTOS = [
  4518843, 1640777, 1279330, 1410235, 533325, 1413423, 461198,
  5848482, 1640774, 376461, 1437267, 3026805, 70497, 3338497,
  2664216, 248412, 1583884, 4198015, 539451, 793785, 1393382,
  699953, 3214285, 1640771, 847289,
];

/** Simple deterministic hash to pick a stable photo for a given string. */
function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function pickPhoto(title: string, cuisine?: string, mealType?: string, ingredients?: string[]): number {
  const searchText = [
    title.toLowerCase(),
    (cuisine ?? "").toLowerCase(),
    (mealType ?? "").toLowerCase(),
    (ingredients ?? []).join(" ").toLowerCase(),
  ].join(" ");

  for (const cat of CATEGORIES) {
    for (const keyword of cat.match) {
      if (searchText.includes(keyword)) {
        const idx = hashString(title + keyword) % cat.photos.length;
        return cat.photos[idx];
      }
    }
  }

  const idx = hashString(title) % GENERIC_FOOD_PHOTOS.length;
  return GENERIC_FOOD_PHOTOS[idx];
}

function buildPexelsUrl(photoId: number): string {
  return `${PEXELS_BASE}/${photoId}/pexels-photo-${photoId}.jpeg${PEXELS_PARAMS}`;
}

/** Clean fallback — gradient + recipe title, no emojis. */
function FallbackImage({ title, compact = false }: { title: string; compact?: boolean }) {
  if (compact) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-cream-100 via-sage-50 to-cream-200">
        <UtensilsCrossed className="h-8 w-8 text-sage-400" />
      </div>
    );
  }
  return (
    <div className="relative w-full aspect-[3/2] rounded-2xl overflow-hidden border border-cream-200 bg-gradient-to-br from-cream-100 via-sage-50 to-cream-200 flex items-center justify-center">
      <div className="absolute top-4 right-4 h-20 w-20 rounded-full bg-sage-200/30 blur-sm" />
      <div className="absolute bottom-6 left-6 h-16 w-16 rounded-full bg-cream-300/20 blur-sm" />
      <div className="relative text-center px-6 z-10">
        <UtensilsCrossed className="h-8 w-8 text-sage-400 mx-auto mb-3" />
        <p className="font-serif text-lg text-charcoal-700 leading-snug line-clamp-2 max-w-xs mx-auto">{title}</p>
      </div>
    </div>
  );
}

/** Image loading hook with timeout. */
function useImageLoader(url: string, timeoutMs = 8000) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");

  useEffect(() => {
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

/** Compact image for modal headers — fills its container. */
export function CompactRecipeImage({ title, cuisine, mealType, ingredients }: Omit<Props, "description">) {
  const safeTitle = title?.trim() || "Homemade Dish";
  const photoId = pickPhoto(safeTitle, cuisine, mealType, ingredients);
  const imageUrl = buildPexelsUrl(photoId);
  const status = useImageLoader(imageUrl);

  if (status === "error") {
    return <FallbackImage title={safeTitle} compact />;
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
  const photoId = pickPhoto(safeTitle, cuisine, mealType, ingredients);
  const imageUrl = buildPexelsUrl(photoId);
  const status = useImageLoader(imageUrl);

  if (status === "error") {
    return <FallbackImage title={safeTitle} />;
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
