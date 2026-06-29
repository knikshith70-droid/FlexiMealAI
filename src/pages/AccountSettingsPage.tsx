import { useState } from "react";
import { useAuth } from "../lib/auth";
import { upsertProfile } from "../lib/api";
import { ChipSelector } from "../components/ChipSelector";
import type { Profile } from "../lib/supabase";
import {
  Settings, AlertCircle, Salad, Globe, Users, Target, Loader2, Check, Minus, Plus,
} from "lucide-react";

interface Props {
  profile: Profile;
}

export function AccountSettingsPage({ profile }: Props) {
  const { refreshProfile } = useAuth();
  const [draft, setDraft] = useState<Profile>({ ...profile });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await upsertProfile({ ...draft, onboarded: true });
      await refreshProfile();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save profile.");
    } finally {
      setSaving(false);
    }
  };

  const servings = Math.max(1, draft.adults + Math.round(draft.children * 0.6));

  return (
    <div className="px-5 sm:px-8 py-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-2.5 mb-2">
        <Settings className="h-6 w-6 text-sage-700" />
        <h1 className="font-serif text-3xl text-charcoal-900">Account Settings</h1>
      </div>
      <p className="muted mb-8">Update your dietary preferences and household settings at any time.</p>

      <div className="space-y-7">
        {/* Allergies */}
        <Section icon={<AlertCircle className="h-5 w-5" />} title="Allergies & exclusions" sub="Hard constraints — these ingredients will never appear in your recipes.">
          <ChipSelector
            category="allergy"
            selected={draft.allergies}
            onChange={(allergies) => setDraft({ ...draft, allergies })}
            color="clay"
            placeholder="e.g. corn"
          />
        </Section>

        {/* Lifestyle */}
        <Section icon={<Salad className="h-5 w-5" />} title="Dietary lifestyle" sub="Shapes every recipe we suggest.">
          <ChipSelector
            category="lifestyle"
            selected={draft.lifestyle}
            onChange={(lifestyle) => setDraft({ ...draft, lifestyle })}
          />
        </Section>

        {/* Cuisines */}
        <Section icon={<Globe className="h-5 w-5" />} title="Preferred cuisines" sub="We'll lean toward these when we can.">
          <ChipSelector
            category="cuisine"
            selected={draft.cuisines}
            onChange={(cuisines) => setDraft({ ...draft, cuisines })}
          />
        </Section>

        {/* Household */}
        <Section icon={<Users className="h-5 w-5" />} title="Household size" sub="We'll scale recipe servings to match.">
          <div className="grid sm:grid-cols-2 gap-4">
            <Counter
              label="Adults"
              value={draft.adults}
              onChange={(adults) => setDraft({ ...draft, adults: Math.max(0, adults) })}
            />
            <Counter
              label="Children"
              value={draft.children}
              onChange={(children) => setDraft({ ...draft, children: Math.max(0, children) })}
            />
          </div>
          <p className="text-sm muted mt-3">
            Target servings: <span className="font-medium text-charcoal-900">{servings}</span>
          </p>
        </Section>

        {/* Goals */}
        <Section icon={<Target className="h-5 w-5" />} title="Meal planning goals" sub="Pick all the goals you care about — we'll optimise for them.">
          <ChipSelector
            category="goal"
            selected={draft.goals}
            onChange={(goals) => setDraft({ ...draft, goals })}
          />
        </Section>
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-2 text-sm text-clay-700 bg-clay-50 border border-clay-200 rounded-xl px-3.5 py-3">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /><span>{error}</span>
        </div>
      )}

      {saved && (
        <div className="mt-6 flex items-center gap-2 text-sm text-sage-700 bg-sage-50 border border-sage-200 rounded-xl px-3.5 py-3 animate-fade-in">
          <Check className="h-4 w-4 shrink-0" /> Profile saved!
        </div>
      )}

      <div className="mt-8">
        <button type="button" onClick={handleSave} disabled={saving} className="btn-primary px-8">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}

function Section({ icon, title, sub, children }: { icon: React.ReactNode; title: string; sub: string; children: React.ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-sage-700">{icon}</span>
        <h2 className="font-serif text-lg text-charcoal-900">{title}</h2>
      </div>
      <p className="muted text-sm mb-4">{sub}</p>
      {children}
    </section>
  );
}

function Counter({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-cream-100 border border-cream-200 px-4 py-3">
      <div>
        <div className="text-sm muted">{label}</div>
        <div className="font-serif text-2xl text-charcoal-900">{value}</div>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(value - 1)}
          disabled={value <= 0}
          className="h-9 w-9 inline-flex items-center justify-center rounded-full bg-cream-200 hover:bg-cream-300 text-charcoal-700 disabled:opacity-40 active:scale-95 transition"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onChange(value + 1)}
          className="h-9 w-9 inline-flex items-center justify-center rounded-full bg-sage-600 hover:bg-sage-700 text-cream-50 active:scale-95 transition"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
