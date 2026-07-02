import { useEffect, useState } from "react";
import { useI18n } from "../lib/i18n";
import { ImageIcon, Loader2 } from "lucide-react";

interface Props {
  title: string;
  description?: string;
}

// Build a LoremFlickr URL that searches for a real food photo matching the recipe title.
// LoremFlickr is keyless and returns real Flickr photos by keyword.
function buildImageUrl(title: string, width = 768, height = 512): string {
  const cleanTitle = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 4)
    .join(",");
  const keywords = cleanTitle || "food,meal";
  // lock prevents the same recipe from getting a different image on every render
  const seed = title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20) || "comfymeal";
  return `https://loremflickr.com/${width}/${height}/food,${encodeURIComponent(keywords)}/all?lock=${seed}`;
}

/** Compact image for modal headers — fills its container, no fixed aspect ratio. */
export function CompactRecipeImage({ title }: { title: string }) {
  const { t } = useI18n();
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
  const safeTitle = title?.trim() || "Homemade Dish";
  const url = buildImageUrl(safeTitle, 600, 300);

  useEffect(() => {
    setStatus("loading");
    const img = new Image();
    img.src = url;
    img.onload = () => setStatus("loaded");
    img.onerror = () => setStatus("error");
    const timeout = setTimeout(() => {
      setStatus((prev) => (prev === "loading" ? "error" : prev));
    }, 12000);
    return () => {
      img.onload = null;
      img.onerror = null;
      clearTimeout(timeout);
    };
  }, [url]);

  if (status === "error") {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-sage-100 to-cream-200">
        <div className="inline-flex items-center justify-center h-10 w-10 rounded-full bg-sage-200/60">
          <ImageIcon className="h-5 w-5 text-sage-600" />
        </div>
      </div>
    );
  }

  return (
    <>
      {status === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-cream-100 to-sage-50">
          <Loader2 className="h-5 w-5 animate-spin text-sage-600" />
        </div>
      )}
      <img
        src={url}
        alt={safeTitle}
        className={`w-full h-full object-cover transition-opacity duration-500 ${status === "loaded" ? "opacity-100" : "opacity-0"}`}
        loading="lazy"
        onLoad={() => setStatus("loaded")}
        onError={() => setStatus("error")}
      />
    </>
  );
}

export function RecipeImage({ title, description: _description }: Props) {
  const { t } = useI18n();
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");

  const safeTitle = title?.trim() || "Homemade Dish";
  const url = buildImageUrl(safeTitle);

  useEffect(() => {
    setStatus("loading");
    const img = new Image();
    img.src = url;
    img.onload = () => setStatus("loaded");
    img.onerror = () => setStatus("error");

    const timeout = setTimeout(() => {
      setStatus((prev) => (prev === "loading" ? "error" : prev));
    }, 12000);

    return () => {
      img.onload = null;
      img.onerror = null;
      clearTimeout(timeout);
    };
  }, [url]);

  if (status === "error") {
    return (
      <div className="relative w-full aspect-[3/2] rounded-2xl overflow-hidden bg-gradient-to-br from-sage-100 to-cream-200 border border-cream-200 flex items-center justify-center">
        <div className="text-center px-4">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-sage-200/60 mb-3">
            <ImageIcon className="h-7 w-7 text-sage-600" />
          </div>
          <p className="text-sm font-medium text-sage-800">{safeTitle}</p>
          <p className="text-xs text-sage-600/70 mt-1">{t("recipeImage")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-[3/2] rounded-2xl overflow-hidden bg-cream-100 border border-cream-200">
      {status === "loading" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-cream-100 to-sage-50">
          <Loader2 className="h-6 w-6 animate-spin text-sage-600" />
          <p className="text-xs muted">{t("loadingImage")}</p>
        </div>
      )}
      <img
        src={url}
        alt={safeTitle}
        className={`w-full h-full object-cover transition-opacity duration-500 ${status === "loaded" ? "opacity-100" : "opacity-0"}`}
        loading="lazy"
        onLoad={() => setStatus("loaded")}
        onError={() => setStatus("error")}
      />
    </div>
  );
}
