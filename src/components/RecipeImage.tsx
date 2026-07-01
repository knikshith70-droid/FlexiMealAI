import { useEffect, useState } from "react";
import { useI18n } from "../lib/i18n";
import { ImageIcon, Loader2 } from "lucide-react";

interface Props {
  title: string;
  description: string;
}

export function RecipeImage({ title, description }: Props) {
  const { t } = useI18n();
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");

  // Safe defaults
  const safeTitle = title?.trim() || "Homemade Dish";
  const safeDesc = description?.slice(0, 100) || "";

  const prompt = `professional food photography, ${safeTitle}, ${safeDesc}, overhead shot, natural lighting, on a ceramic plate, rustic wooden table, appetizing, high detail, shallow depth of field`;
  const seed = safeTitle.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 40) || "comfymeal";
  // Pollinations.ai — free, no API key, returns an image directly
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=768&height=512&seed=${seed}&nologo=true&model=flux`;

  useEffect(() => {
    setStatus("loading");
    const img = new Image();
    img.src = url;
    img.onload = () => setStatus("loaded");
    img.onerror = () => setStatus("error");

    // Timeout fallback - if image doesn't load in 15s, show error
    const timeout = setTimeout(() => {
      if (status === "loading") setStatus("error");
    }, 15000);

    return () => {
      img.onload = null;
      img.onerror = null;
      clearTimeout(timeout);
    };
  }, [url]);

  if (status === "error") {
    return (
      <div className="relative w-full aspect-[3/2] rounded-2xl overflow-hidden bg-cream-100 border border-cream-200 flex items-center justify-center">
        <div className="text-center px-4">
          <ImageIcon className="h-8 w-8 text-charcoal-700/30 mx-auto mb-2" />
          <p className="text-xs muted">{t("recipeImage")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-[3/2] rounded-2xl overflow-hidden bg-cream-100 border border-cream-200">
      {status === "loading" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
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
