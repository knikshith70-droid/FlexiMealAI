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

  const prompt = `professional food photography, ${title}, ${description.slice(0, 80)}, overhead shot, natural lighting, on a ceramic plate, rustic wooden table, appetizing, high detail, shallow depth of field`;
  const seed = title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 40) || "fleximeal";
  // Pollinations.ai — free, no API key, returns an image directly
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=768&height=512&seed=${seed}&nologo=true&model=flux`;

  useEffect(() => {
    setStatus("loading");
    const img = new Image();
    img.src = url;
    img.onload = () => setStatus("loaded");
    img.onerror = () => setStatus("error");
    return () => { img.onload = null; img.onerror = null; };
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
      {status === "loaded" && (
        <img
          src={url}
          alt={title}
          className="w-full h-full object-cover animate-fade-in"
          loading="lazy"
        />
      )}
    </div>
  );
}
