import { useI18n } from "../lib/i18n";
import { Utensils, Leaf, Soup, Sandwich, Egg, Fish, CakeSlice, Pizza, Coffee, Salad, Wheat, Beef } from "lucide-react";

interface Props {
  title: string;
  description?: string;
  cuisine?: string;
  mealType?: string;
  ingredients?: string[];
}

/**
 * Deterministic food illustration — no external image fetching.
 * Picks a food icon and color palette based on recipe metadata.
 * Guarantees a food-themed visual with zero risk of non-food images.
 */

interface FoodStyle {
  icon: typeof Utensils;
  gradient: string;
  accent: string;
}

const FOOD_STYLES: { match: string[]; style: FoodStyle }[] = [
  { match: ["dosa", "idli", "sambar", "vada", "uttapam", "upma", "pongal"], style: { icon: Utensils, gradient: "from-amber-200 via-orange-200 to-amber-300", accent: "text-amber-700" } },
  { match: ["curry", "paneer", "tikka", "masala", "butter chicken", "dal", "chole", "rajma", "kadhi", "korma"], style: { icon: Soup, gradient: "from-orange-200 via-red-200 to-amber-200", accent: "text-red-700" } },
  { match: ["naan", "roti", "chapati", "paratha", "phulka", "kulcha", "puri", "bhatura", "bread", "loaf", "bun", "bagel", "baguette"], style: { icon: Wheat, gradient: "from-amber-100 via-yellow-200 to-amber-200", accent: "text-amber-800" } },
  { match: ["biryani", "pulao", "pilaf", "fried rice", "jeera rice", "lemon rice", "curd rice", "rice", "bowl", "grain"], style: { icon: Utensils, gradient: "from-yellow-100 via-amber-200 to-orange-200", accent: "text-amber-800" } },
  { match: ["samosa", "pakora", "bhaji", "vada pav", "pani puri", "chaat", "kachori", "dhokla", "khaman", "street food"], style: { icon: Sandwich, gradient: "from-orange-200 via-amber-200 to-yellow-200", accent: "text-orange-700" } },
  { match: ["halwa", "kheer", "payasam", "laddu", "barfi", "gulab jamun", "jalebi", "rasmalai", "sheera", "cake", "cookie", "brownie", "pudding", "mousse", "tart", "pie", "cheesecake", "ice cream", "sorbet"], style: { icon: CakeSlice, gradient: "from-pink-200 via-rose-200 to-amber-200", accent: "text-rose-700" } },
  { match: ["pasta", "spaghetti", "penne", "fusilli", "lasagna", "ravioli", "gnocchi", "risotto"], style: { icon: Utensils, gradient: "from-red-200 via-orange-200 to-yellow-200", accent: "text-red-700" } },
  { match: ["pizza", "flatbread", "focaccia", "calzone"], style: { icon: Pizza, gradient: "from-red-200 via-amber-200 to-yellow-200", accent: "text-red-700" } },
  { match: ["salad", "quinoa", "tabbouleh", "caesar", "coleslaw", "greek salad", "caprese"], style: { icon: Salad, gradient: "from-green-200 via-emerald-200 to-lime-200", accent: "text-emerald-700" } },
  { match: ["soup", "broth", "stew", "ramen", "pho", "minestrone", "lentil soup", "tomato soup"], style: { icon: Soup, gradient: "from-orange-200 via-amber-200 to-red-200", accent: "text-orange-700" } },
  { match: ["sandwich", "burger", "wrap", "taco", "burrito", "quesadilla", "panini", "sub"], style: { icon: Sandwich, gradient: "from-amber-200 via-orange-200 to-rose-200", accent: "text-amber-700" } },
  { match: ["omelette", "omelet", "scrambled", "egg", "frittata", "shakshuka", "avocado toast", "french toast", "pancake", "waffle"], style: { icon: Egg, gradient: "from-yellow-200 via-amber-200 to-orange-200", accent: "text-amber-700" } },
  { match: ["stir fry", "noodles", "chow mein", "hakka", "schezwan", "dumpling", "momos", "bao", "spring roll"], style: { icon: Utensils, gradient: "from-amber-200 via-orange-200 to-red-200", accent: "text-orange-700" } },
  { match: ["sushi", "onigiri", "miso", "tempura", "teriyaki", "donburi", "bento"], style: { icon: Utensils, gradient: "from-rose-200 via-amber-200 to-stone-200", accent: "text-rose-700" } },
  { match: ["enchilada", "tostada", "nachos", "fajita", "tortilla", "guacamole", "salsa"], style: { icon: Sandwich, gradient: "from-amber-200 via-lime-200 to-red-200", accent: "text-lime-700" } },
  { match: ["hummus", "falafel", "shawarma", "kebab", "mezze", "baba ganoush"], style: { icon: Sandwich, gradient: "from-amber-200 via-yellow-200 to-lime-200", accent: "text-amber-700" } },
  { match: ["smoothie", "juice", "shake", "lassi", "buttermilk", "tea", "coffee", "chai"], style: { icon: Coffee, gradient: "from-amber-200 via-orange-200 to-rose-200", accent: "text-amber-700" } },
  { match: ["vegetable", "veggie", "sabzi", "bhindi", "gobi", "aloo", "baingan", "palak", "mushroom", "leaf", "spinach"], style: { icon: Leaf, gradient: "from-green-200 via-emerald-200 to-teal-200", accent: "text-emerald-700" } },
  { match: ["lentil", "bean", "chickpea", "chana", "mung", "moong", "sprout"], style: { icon: Leaf, gradient: "from-amber-200 via-yellow-200 to-lime-200", accent: "text-amber-700" } },
  { match: ["chicken", "mutton", "lamb", "beef", "pork", "meat", "keema", "rogan"], style: { icon: Beef, gradient: "from-red-200 via-rose-200 to-amber-200", accent: "text-red-700" } },
  { match: ["fish", "prawn", "shrimp", "salmon", "tuna", "crab", "lobster", "seafood"], style: { icon: Fish, gradient: "from-blue-200 via-cyan-200 to-teal-200", accent: "text-cyan-700" } },
];

const DEFAULT_STYLE: FoodStyle = { icon: Utensils, gradient: "from-amber-200 via-orange-200 to-rose-200", accent: "text-amber-700" };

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

function FoodIllustration({ title, cuisine, mealType, ingredients, compact = false }: {
  title: string;
  cuisine?: string;
  mealType?: string;
  ingredients?: string[];
  compact?: boolean;
}) {
  const safeTitle = title?.trim() || "Homemade Dish";
  const style = matchStyle(safeTitle, cuisine, mealType, ingredients);
  const Icon = style.icon;

  if (compact) {
    return (
      <div className={`absolute inset-0 flex items-center justify-center bg-gradient-to-br ${style.gradient}`}>
        <Icon className={`h-10 w-10 ${style.accent} opacity-80`} strokeWidth={1.2} />
      </div>
    );
  }

  return (
    <div className={`relative w-full aspect-[3/2] rounded-2xl overflow-hidden border border-cream-200 bg-gradient-to-br ${style.gradient} flex items-center justify-center`}>
      {/* Decorative circles for visual interest */}
      <div className="absolute top-4 right-4 h-20 w-20 rounded-full bg-white/20 blur-sm" />
      <div className="absolute bottom-6 left-6 h-16 w-16 rounded-full bg-white/15 blur-sm" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-32 w-32 rounded-full bg-white/10 blur-md" />

      <div className="relative text-center px-6 z-10">
        <div className={`inline-flex items-center justify-center h-16 w-16 rounded-full bg-white/40 backdrop-blur-sm mb-3 mx-auto`}>
          <Icon className={`h-8 w-8 ${style.accent}`} strokeWidth={1.3} />
        </div>
        <p className="font-serif text-lg text-charcoal-800 leading-snug line-clamp-2 max-w-xs mx-auto">{safeTitle}</p>
      </div>
    </div>
  );
}

/** Compact image for modal headers — fills its container, no fixed aspect ratio. */
export function CompactRecipeImage({ title, cuisine, mealType, ingredients }: Omit<Props, "description">) {
  return <FoodIllustration title={title} cuisine={cuisine} mealType={mealType} ingredients={ingredients} compact />;
}

export function RecipeImage({ title, description: _description, cuisine, mealType, ingredients }: Props) {
  return <FoodIllustration title={title} cuisine={cuisine} mealType={mealType} ingredients={ingredients} />;
}
