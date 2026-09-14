"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Save,
  Image as ImageIcon,
  Trash2,
  Loader2 as LoadIcon,
  Upload,
  Plus,
  ChevronUp,
  ChevronDown,
  Globe,
  Palette,
  Share2,
  Search,
  FileText,
  KeyRound,
  AlertTriangle,
} from "lucide-react";
import { fetchSiteSettings } from "@/lib/supabase";
import {
  AdminCard,
  PageHeader,
  CharcoalButton,
  Field,
  inputCls,
  TabBar,
} from "@/components/admin/ui";
import type { AboutStat, SiteSettings } from "@/types";
import { cn } from "@/lib/utils";
import { adminSaveSettingsAction, adminChangePasswordAction } from "./actions";
import { adminUploadImageAction } from "../actions";

const DEFAULT_ABOUT_STATS: AboutStat[] = [
  { value: "10k+", label: "Commandes livrées" },
  { value: "500+", label: "Makers actifs" },
  { value: "30+", label: "Catégories de produits" },
  { value: "24-48h", label: "Livraison partout au Maroc" },
];

interface SettingsForm {
  store_name: string;
  site_logo_url: string;
  favicon_url: string;
  watermark_url: string;
  brand_tagline: string;
  announcement_text: string;
  announcement_phone: string;
  announcement_is_active: boolean;
  free_shipping_enabled: boolean;
  free_shipping_threshold: string;
  whatsapp: string;
  phone: string;
  email: string;
  address: string;
  facebook_url: string;
  instagram_url: string;
  linkedin_url: string;
  twitter_url: string;
  youtube_url: string;
  site_description: string;
  site_keywords: string;
  about_title: string;
  about_subtitle: string;
  about_content: string;
  about_vision: string;
  about_image: string;
  about_images: string[];
  about_stats: AboutStat[];
}

const INITIAL_FORM: SettingsForm = {
  store_name: "",
  site_logo_url: "",
  favicon_url: "",
  watermark_url: "",
  brand_tagline: "",
  announcement_text: "",
  announcement_phone: "",
  announcement_is_active: true,
  free_shipping_enabled: true,
  free_shipping_threshold: "500",
  whatsapp: "",
  phone: "",
  email: "",
  address: "",
  facebook_url: "",
  instagram_url: "",
  linkedin_url: "",
  twitter_url: "",
  youtube_url: "",
  site_description: "",
  site_keywords: "",
  about_title: "",
  about_subtitle: "",
  about_content: "",
  about_vision: "",
  about_image: "",
  about_images: [],
  about_stats: DEFAULT_ABOUT_STATS,
};

const SOCIAL_FIELDS: {
  key:
    | "facebook_url"
    | "instagram_url"
    | "linkedin_url"
    | "twitter_url"
    | "youtube_url";
  label: string;
  placeholder: string;
  color: string;
}[] = [
  {
    key: "facebook_url",
    label: "Facebook",
    placeholder: "https://facebook.com/votre-page",
    color: "text-blue-600",
  },
  {
    key: "instagram_url",
    label: "Instagram",
    placeholder: "https://instagram.com/votre-compte",
    color: "text-pink-600",
  },
  {
    key: "linkedin_url",
    label: "LinkedIn",
    placeholder: "https://linkedin.com/company/votre-page",
    color: "text-blue-700",
  },
  {
    key: "twitter_url",
    label: "X / Twitter",
    placeholder: "https://x.com/votre-compte",
    color: "text-slate-900",
  },
  {
    key: "youtube_url",
    label: "YouTube",
    placeholder: "https://youtube.com/@votre-chaine",
    color: "text-red-600",
  },
];

interface PasswordFieldErrors {
  current?: string;
  new?: string;
  confirm?: string;
  form?: string;
}

function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<PasswordFieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: PasswordFieldErrors = {};
    if (!currentPassword.trim()) {
      next.current = "Veuillez saisir votre mot de passe actuel.";
    }
    if (!newPassword || newPassword.length < 8) {
      next.new =
        "Le nouveau mot de passe doit contenir au moins 8 caractères.";
    }
    if (newPassword !== confirmPassword) {
      next.confirm = "Les mots de passe ne correspondent pas.";
    }
    if (next.current || next.new || next.confirm) {
      setErrors(next);
      setSuccess(false);
      return;
    }
    setErrors({});
    setSubmitting(true);
    setSuccess(false);
    try {
      const res = await adminChangePasswordAction(
        currentPassword,
        newPassword
      );
      if (res.success) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setSuccess(true);
        setTimeout(() => setSuccess(false), 4000);
      } else {
        setErrors({ form: res.error ?? "Une erreur est survenue." });
      }
    } catch {
      setErrors({ form: "Une erreur est survenue. Réessayez." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <AdminCard>
        <h3 className="mb-4 text-base font-bold text-slate-900">
          Changer le mot de passe
        </h3>
        <p className="mb-5 text-sm text-slate-500">
          Saisissez votre mot de passe actuel puis choisissez un nouveau mot de
          passe d&apos;au moins 8 caractères.
        </p>
        {errors.form && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-600">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {errors.form}
          </div>
        )}
        <div className="space-y-4">
          <Field label="Mot de passe actuel">
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              className={inputCls}
            />
            {errors.current && (
              <p className="mt-1 text-xs text-red-600">{errors.current}</p>
            )}
          </Field>
          <Field label="Nouveau mot de passe">
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="new-password"
              className={inputCls}
            />
            {errors.new && (
              <p className="mt-1 text-xs text-red-600">{errors.new}</p>
            )}
          </Field>
          <Field label="Confirmer le nouveau mot de passe">
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="new-password"
              className={inputCls}
            />
            {errors.confirm && (
              <p className="mt-1 text-xs text-red-600">{errors.confirm}</p>
            )}
          </Field>
        </div>
      </AdminCard>

      <div className="flex items-center gap-4">
        <CharcoalButton type="submit" disabled={submitting}>
          {submitting ? (
            <LoadIcon className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {submitting
            ? "Modification..."
            : "Mettre à jour le mot de passe"}
        </CharcoalButton>
        {success && (
          <span className="flex items-center gap-1.5 text-sm text-green-600">
            <Check className="h-4 w-4" />
            Mot de passe modifié
          </span>
        )}
      </div>
    </form>
  );
}

export default function AdminSettings() {
  const [form, setForm] = useState<SettingsForm>(INITIAL_FORM);
  const [activeTab, setActiveTab] = useState("general");
  const [savingTab, setSavingTab] = useState<string | null>(null);
  const [successTab, setSuccessTab] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const [uploadingWatermark, setUploadingWatermark] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const settings = (await fetchSiteSettings()) as SiteSettings[];
        const map: Record<string, string> = {};
        settings.forEach((s) => {
          const key =
            s.key === "announcement" ? "announcement_text" : s.key;
          const value =
            typeof s.value === "string"
              ? s.value.replace(/^"|"$/g, "")
              : JSON.stringify(s.value);
          map[key] = value;
        });
        const parseBool = (raw: string | undefined): boolean =>
          raw === "true" || raw === "1";
        const parseNum = (raw: string | undefined, fallback: number): number => {
          const n = Number(raw);
          return Number.isFinite(n) ? n : fallback;
        };
        const parseArray = (raw: string | undefined, fallback: unknown[]) => {
          if (!raw) return fallback;
          try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : fallback;
          } catch {
            return fallback;
          }
        };
        setForm((prev) => ({
          store_name: map.store_name ?? prev.store_name,
          site_logo_url: map.site_logo_url ?? prev.site_logo_url,
          favicon_url: map.favicon_url ?? prev.favicon_url,
          watermark_url: map.watermark_url ?? prev.watermark_url,
          brand_tagline: map.brand_tagline ?? prev.brand_tagline,
          announcement_text: map.announcement_text ?? prev.announcement_text,
          announcement_phone:
            map.announcement_phone ?? prev.announcement_phone,
          announcement_is_active: parseBool(map.announcement_is_active),
          free_shipping_enabled: parseBool(map.free_shipping_enabled),
          free_shipping_threshold: String(
            parseNum(map.free_shipping_threshold, 500)
          ),
          whatsapp: map.whatsapp ?? prev.whatsapp,
          phone: map.phone ?? prev.phone,
          email: map.email ?? prev.email,
          address: map.address ?? prev.address,
          facebook_url: map.facebook_url ?? prev.facebook_url,
          instagram_url: map.instagram_url ?? prev.instagram_url,
          linkedin_url: map.linkedin_url ?? prev.linkedin_url,
          twitter_url: map.twitter_url ?? prev.twitter_url,
          youtube_url: map.youtube_url ?? prev.youtube_url,
          site_description: map.site_description ?? prev.site_description,
          site_keywords: map.site_keywords ?? prev.site_keywords,
          about_title: map.about_title ?? prev.about_title,
          about_subtitle: map.about_subtitle ?? prev.about_subtitle,
          about_content: map.about_content ?? prev.about_content,
          about_vision: map.about_vision ?? prev.about_vision,
          about_image: map.about_image ?? prev.about_image,
          about_images: parseArray(map.about_images, []) as string[],
          about_stats: parseArray(
            map.about_stats,
            DEFAULT_ABOUT_STATS
          ) as AboutStat[],
        }));
      } catch {
        // ignore
      }
    })();
  }, []);

  const saveTab = async (tabId: string, keys: (keyof SettingsForm)[]) => {
    setSavingTab(tabId);
    setSuccessTab(null);
    try {
      const entries = keys
        .filter((k) => typeof form[k] !== "object")
        .map((k) => {
          const value =
            k === "free_shipping_threshold"
              ? Number(form[k]) || 0
              : form[k];
          return { key: k as string, value };
        });
      await adminSaveSettingsAction(entries);
      setSuccessTab(tabId);
      setTimeout(() => setSuccessTab(null), 3000);
    } catch {
      // ignore
    } finally {
      setSavingTab(null);
    }
  };

  const saveAboutTab = async () => {
    setSavingTab("about");
    setSuccessTab(null);
    try {
      await adminSaveSettingsAction([
        { key: "about_title", value: form.about_title },
        { key: "about_subtitle", value: form.about_subtitle },
        { key: "about_content", value: form.about_content },
        { key: "about_vision", value: form.about_vision },
        { key: "about_image", value: form.about_image },
        { key: "about_images", value: form.about_images },
        { key: "about_stats", value: form.about_stats },
      ]);
      setSuccessTab("about");
      setTimeout(() => setSuccessTab(null), 3000);
    } catch {
      // ignore
    } finally {
      setSavingTab(null);
    }
  };

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    bucket: string,
    field: keyof SettingsForm
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const loaders: Record<
      "site_logo_url" | "favicon_url" | "watermark_url",
      (v: boolean) => void
    > = {
      site_logo_url: setUploadingLogo,
      favicon_url: setUploadingFavicon,
      watermark_url: setUploadingWatermark,
    };
    const setLoading =
      loaders[field as "site_logo_url" | "favicon_url" | "watermark_url"];
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const { url } = await adminUploadImageAction(bucket as "brand", formData);
      setForm((prev) => ({ ...prev, [field]: url }));
    } catch {
      // ignore
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  };

  const handleAboutGalleryUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploadingGallery(true);
    try {
      const urls: string[] = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        const { url } = await adminUploadImageAction("brand", formData);
        urls.push(url);
      }
      setForm((prev) => ({
        ...prev,
        about_images: [...prev.about_images, ...urls],
      }));
    } catch {
      // ignore
    } finally {
      setUploadingGallery(false);
      e.target.value = "";
    }
  };

  const moveAboutImage = (index: number, dir: -1 | 1) => {
    setForm((prev) => {
      const next = [...prev.about_images];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, about_images: next };
    });
  };

  const removeAboutImage = (index: number) =>
    setForm((prev) => ({
      ...prev,
      about_images: prev.about_images.filter((_, i) => i !== index),
    }));

  const updateStat = (index: number, patch: Partial<AboutStat>) =>
    setForm((prev) => ({
      ...prev,
      about_stats: prev.about_stats.map((s, i) =>
        i === index ? { ...s, ...patch } : s
      ),
    }));

  const addStat = () =>
    setForm((prev) => ({
      ...prev,
      about_stats: [...prev.about_stats, { value: "", label: "" }],
    }));

  const moveStat = (index: number, dir: -1 | 1) => {
    setForm((prev) => {
      const next = [...prev.about_stats];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, about_stats: next };
    });
  };

  const removeStat = (index: number) =>
    setForm((prev) => ({
      ...prev,
      about_stats: prev.about_stats.filter((_, i) => i !== index),
    }));

  const set = <K extends keyof SettingsForm>(key: K, val: SettingsForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: val }));

  const tabs = [
    { id: "general", label: "Général", icon: <Globe className="h-4 w-4" /> },
    { id: "branding", label: "Branding & Logos", icon: <Palette className="h-4 w-4" /> },
    { id: "social", label: "Réseaux Sociaux", icon: <Share2 className="h-4 w-4" /> },
    { id: "seo", label: "SEO & Métadonnées", icon: <Search className="h-4 w-4" /> },
    { id: "about", label: "Page À Propos", icon: <FileText className="h-4 w-4" /> },
    { id: "password", label: "Mot de passe", icon: <KeyRound className="h-4 w-4" /> },
  ];

  return (
    <div>
      <PageHeader
        title="Paramètres du site"
        subtitle="Configurez votre boutique section par section"
      />

      <TabBar tabs={tabs} active={activeTab} onChange={setActiveTab} />

      {/* ── Général ──────────────────────────── */}
      {activeTab === "general" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveTab("general", [
              "store_name",
              "address",
              "phone",
              "whatsapp",
              "email",
              "announcement_text",
              "announcement_phone",
              "announcement_is_active",
              "free_shipping_enabled",
              "free_shipping_threshold",
            ]);
          }}
          className="max-w-3xl space-y-6"
        >
          <AdminCard>
            <h3 className="mb-4 text-base font-bold text-slate-900">
              Informations de la boutique
            </h3>
            <div className="space-y-4">
              <Field label="Nom de la boutique">
                <input
                  type="text"
                  value={form.store_name}
                  onChange={(e) => set("store_name", e.target.value)}
                  placeholder="IKEWTECH"
                  className={inputCls}
                />
              </Field>
              <Field label="Adresse">
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => set("address", e.target.value)}
                  placeholder="Kénitra, Maroc"
                  className={inputCls}
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Numéro de téléphone">
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => set("phone", e.target.value)}
                    placeholder="+2126XXXXXXXX"
                    className={inputCls}
                  />
                </Field>
                <Field label="Numéro WhatsApp">
                  <input
                    type="text"
                    value={form.whatsapp}
                    onChange={(e) => set("whatsapp", e.target.value)}
                    placeholder="+2126XXXXXXXX"
                    className={inputCls}
                  />
                </Field>
              </div>
              <Field label="Email contact">
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="contact@ikewtech.ma"
                  className={inputCls}
                />
              </Field>
            </div>
          </AdminCard>

          <AdminCard>
            <h3 className="mb-4 text-base font-bold text-slate-900">
              Barre d&apos;annonce
            </h3>
            <div className="space-y-4">
              <Field label="Afficher la barre supérieure">
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.announcement_is_active}
                  onClick={() =>
                    set("announcement_is_active", !form.announcement_is_active)
                  }
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    form.announcement_is_active
                      ? "bg-primary"
                      : "bg-muted-foreground/30"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      form.announcement_is_active
                        ? "translate-x-[22px]"
                        : "translate-x-0.5"
                    }`}
                  />
                </button>
                <span className="ml-2 align-middle text-sm text-muted-foreground">
                  {form.announcement_is_active ? "Affichée" : "Masquée"}
                </span>
              </Field>
              <Field label="Message de la barre supérieure">
                <input
                  type="text"
                  value={form.announcement_text}
                  onChange={(e) => set("announcement_text", e.target.value)}
                  placeholder="Livraison rapide partout au Maroc — Paiement à la livraison"
                  className={inputCls}
                />
              </Field>
              <Field label="Numéro de la barre supérieure">
                <input
                  type="text"
                  value={form.announcement_phone}
                  onChange={(e) => set("announcement_phone", e.target.value)}
                  placeholder="+2126XXXXXXXX"
                  className={inputCls}
                />
              </Field>
            </div>
          </AdminCard>

          <AdminCard>
            <h3 className="mb-4 text-base font-bold text-slate-900">
              Livraison gratuite
            </h3>
            <div className="space-y-4">
              <Field label="Activer la livraison gratuite">
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.free_shipping_enabled}
                  onClick={() =>
                    set("free_shipping_enabled", !form.free_shipping_enabled)
                  }
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    form.free_shipping_enabled
                      ? "bg-primary"
                      : "bg-muted-foreground/30"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      form.free_shipping_enabled
                        ? "translate-x-[22px]"
                        : "translate-x-0.5"
                    }`}
                  />
                </button>
                <span className="ml-2 align-middle text-sm text-muted-foreground">
                  {form.free_shipping_enabled ? "Activée" : "Désactivée"}
                </span>
              </Field>
              <Field label="Montant minimum (DH)">
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={form.free_shipping_threshold}
                  onChange={(e) =>
                    set("free_shipping_threshold", e.target.value)
                  }
                  placeholder="500"
                  className={`${inputCls} w-40`}
                  disabled={!form.free_shipping_enabled}
                />
              </Field>
            </div>
          </AdminCard>

          <div className="flex items-center gap-4">
            <CharcoalButton
              type="submit"
              disabled={savingTab === "general"}
            >
              {savingTab === "general" ? (
                <LoadIcon className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {savingTab === "general"
                ? "Enregistrement..."
                : "Enregistrer les modifications"}
            </CharcoalButton>
            {successTab === "general" && (
              <span className="flex items-center gap-1.5 text-sm text-green-600">
                <Check className="h-4 w-4" />
                Enregistré
              </span>
            )}
          </div>
        </form>
      )}

      {/* ── Branding & Logos ─────────────────── */}
      {activeTab === "branding" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveTab("branding", [
              "site_logo_url",
              "favicon_url",
              "watermark_url",
              "brand_tagline",
            ]);
          }}
          className="max-w-3xl space-y-6"
        >
          <AdminCard>
            <h3 className="mb-4 text-base font-bold text-slate-900">
              Logo du site
            </h3>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                {form.site_logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.site_logo_url}
                    alt="Aperçu du logo"
                    className="h-12 w-auto rounded-xl border border-slate-200 bg-white object-contain p-1"
                  />
                ) : (
                  <div className="grid h-12 w-40 place-items-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
                    Aucun logo
                  </div>
                )}
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-primary hover:text-primary">
                  <ImageIcon className="h-4 w-4" />
                  {form.site_logo_url ? "Remplacer" : "Téléverser"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      handleImageUpload(e, "brand", "site_logo_url")
                    }
                    className="hidden"
                  />
                </label>
                {uploadingLogo && (
                  <LoadIcon className="h-4 w-4 animate-spin text-slate-400" />
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={form.site_logo_url}
                  onChange={(e) => set("site_logo_url", e.target.value)}
                  placeholder="https://... ou laissez vide pour l'icône par défaut"
                  className={`${inputCls} flex-1`}
                />
                {form.site_logo_url && (
                  <button
                    type="button"
                    onClick={() => set("site_logo_url", "")}
                    className="shrink-0 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-400 hover:border-red-400 hover:text-red-500"
                  >
                    Retirer
                  </button>
                )}
              </div>
              <Field label="Slogan / sous-titre">
                <input
                  type="text"
                  value={form.brand_tagline}
                  onChange={(e) => set("brand_tagline", e.target.value)}
                  placeholder="Electronics & Robotics"
                  className={inputCls}
                />
              </Field>
            </div>
          </AdminCard>

          <AdminCard>
            <h3 className="mb-4 text-base font-bold text-slate-900">
              Favicon
            </h3>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                {form.favicon_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.favicon_url}
                    alt="Favicon"
                    className="h-10 w-10 rounded-lg border border-slate-200 bg-white object-contain p-1"
                  />
                ) : (
                  <div className="grid h-10 w-10 place-items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
                    <ImageIcon className="h-4 w-4" />
                  </div>
                )}
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-primary hover:text-primary">
                  <ImageIcon className="h-4 w-4" />
                  {form.favicon_url ? "Remplacer" : "Téléverser"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      handleImageUpload(e, "brand", "favicon_url")
                    }
                    className="hidden"
                  />
                </label>
                {uploadingFavicon && (
                  <LoadIcon className="h-4 w-4 animate-spin text-slate-400" />
                )}
              </div>
              <p className="text-xs text-slate-400">
                PNG 32x32 ou SVG recommandé. L&apos;icône affichée dans l&apos;onglet du navigateur.
              </p>
            </div>
          </AdminCard>

          <AdminCard>
            <h3 className="mb-4 text-base font-bold text-slate-900">
              Filigrane (Watermark)
            </h3>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                {form.watermark_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.watermark_url}
                    alt="Watermark"
                    className="h-10 w-10 rounded-lg border border-slate-200 bg-white object-contain p-1"
                  />
                ) : (
                  <div className="grid h-10 w-10 place-items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
                    <ImageIcon className="h-4 w-4" />
                  </div>
                )}
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-primary hover:text-primary">
                  <ImageIcon className="h-4 w-4" />
                  {form.watermark_url ? "Remplacer" : "Téléverser"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      handleImageUpload(e, "brand", "watermark_url")
                    }
                    className="hidden"
                  />
                </label>
                {uploadingWatermark && (
                  <LoadIcon className="h-4 w-4 animate-spin text-slate-400" />
                )}
              </div>
              <p className="text-xs text-slate-400">
                Logo transparent appliqué en filigrane sur les images produits.
              </p>
            </div>
          </AdminCard>

          <div className="flex items-center gap-4">
            <CharcoalButton
              type="submit"
              disabled={savingTab === "branding"}
            >
              {savingTab === "branding" ? (
                <LoadIcon className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {savingTab === "branding"
                ? "Enregistrement..."
                : "Enregistrer les modifications"}
            </CharcoalButton>
            {successTab === "branding" && (
              <span className="flex items-center gap-1.5 text-sm text-green-600">
                <Check className="h-4 w-4" />
                Enregistré
              </span>
            )}
          </div>
        </form>
      )}

      {/* ── Réseaux Sociaux ─────────────────── */}
      {activeTab === "social" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveTab("social", [
              "facebook_url",
              "instagram_url",
              "linkedin_url",
              "twitter_url",
              "youtube_url",
            ]);
          }}
          className="max-w-3xl space-y-6"
        >
          <AdminCard>
            <h3 className="mb-4 text-base font-bold text-slate-900">
              Liens réseaux sociaux
            </h3>
            <p className="mb-5 text-sm text-slate-500">
              Ajoutez les URL de vos profils. Les champs vides masquent l&apos;icône correspondante.
            </p>
            <div className="space-y-4">
              {SOCIAL_FIELDS.map((f) => (
                <Field key={f.key} label={f.label}>
                  <div className="flex items-center gap-3">
                    <span className={cn("text-lg font-bold", f.color)}>
                      {f.label[0]}
                    </span>
                    <input
                      type="url"
                      value={form[f.key]}
                      onChange={(e) => set(f.key, e.target.value)}
                      placeholder={f.placeholder}
                      className={`${inputCls} flex-1`}
                    />
                  </div>
                </Field>
              ))}
            </div>
          </AdminCard>

          <div className="flex items-center gap-4">
            <CharcoalButton
              type="submit"
              disabled={savingTab === "social"}
            >
              {savingTab === "social" ? (
                <LoadIcon className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {savingTab === "social"
                ? "Enregistrement..."
                : "Enregistrer les modifications"}
            </CharcoalButton>
            {successTab === "social" && (
              <span className="flex items-center gap-1.5 text-sm text-green-600">
                <Check className="h-4 w-4" />
                Enregistré
              </span>
            )}
          </div>
        </form>
      )}

      {/* ── SEO & Métadonnées ────────────────── */}
      {activeTab === "seo" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveTab("seo", ["site_description", "site_keywords"]);
          }}
          className="max-w-3xl space-y-6"
        >
          <AdminCard>
            <h3 className="mb-4 text-base font-bold text-slate-900">
              SEO & Métadonnées
            </h3>
            <p className="mb-5 text-sm text-slate-500">
              Ces informations apparaissent dans les résultats de recherche et les réseaux sociaux.
            </p>
            <div className="space-y-4">
              <Field label="Description du site (meta description)">
                <textarea
                  rows={4}
                  value={form.site_description}
                  onChange={(e) => set("site_description", e.target.value)}
                  placeholder="IKEWTECH - Votre boutique en ligne de composants électroniques, robotique et impression 3D au Maroc..."
                  className={`${inputCls} resize-none`}
                />
                <p className="mt-1 text-xs text-slate-400">
                  Recommandé : 150-160 caractères. Actuellement :{" "}
                  {form.site_description.length}
                </p>
              </Field>
              <Field label="Mots-clés (séparés par des virgules)">
                <textarea
                  rows={3}
                  value={form.site_keywords}
                  onChange={(e) => set("site_keywords", e.target.value)}
                  placeholder="électronique, Arduino, ESP32, robotique, impression 3D, Maroc, makers..."
                  className={`${inputCls} resize-none`}
                />
              </Field>
            </div>
          </AdminCard>

          <div className="flex items-center gap-4">
            <CharcoalButton
              type="submit"
              disabled={savingTab === "seo"}
            >
              {savingTab === "seo" ? (
                <LoadIcon className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {savingTab === "seo"
                ? "Enregistrement..."
                : "Enregistrer les modifications"}
            </CharcoalButton>
            {successTab === "seo" && (
              <span className="flex items-center gap-1.5 text-sm text-green-600">
                <Check className="h-4 w-4" />
                Enregistré
              </span>
            )}
          </div>
        </form>
      )}

      {/* ── Page À Propos ────────────────────── */}
      {activeTab === "about" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveAboutTab();
          }}
          className="max-w-3xl space-y-6"
        >
          <AdminCard>
            <h3 className="mb-4 text-base font-bold text-slate-900">
              Contenu À propos
            </h3>
            <div className="space-y-4">
              <Field label="Titre">
                <input
                  type="text"
                  value={form.about_title}
                  onChange={(e) => set("about_title", e.target.value)}
                  placeholder="À propos d'IKEWTECH"
                  className={inputCls}
                />
              </Field>
              <Field label="Sous-titre">
                <input
                  type="text"
                  value={form.about_subtitle}
                  onChange={(e) => set("about_subtitle", e.target.value)}
                  placeholder="Votre partenaire en électronique, robotique et impression 3D au Maroc."
                  className={inputCls}
                />
              </Field>
              <Field label="Description (un paragraphe par ligne)">
                <textarea
                  rows={7}
                  value={form.about_content}
                  onChange={(e) => set("about_content", e.target.value)}
                  placeholder="Décrivez votre activité, votre mission et vos valeurs..."
                  className={`${inputCls} resize-none`}
                />
              </Field>
            </div>
          </AdminCard>

          <AdminCard>
            <h3 className="mb-4 text-base font-bold text-slate-900">
              Vision
            </h3>
            <Field label="Texte de vision (affiché section héro /À propos)">
              <textarea
                rows={4}
                value={form.about_vision}
                onChange={(e) => set("about_vision", e.target.value)}
                placeholder="Notre vision est de devenir le leader de l'électronique maker au Maroc..."
                className={`${inputCls} resize-none`}
              />
            </Field>
          </AdminCard>

          <AdminCard>
            <h3 className="mb-4 text-base font-bold text-slate-900">
              Galerie photos (2 à 4 images)
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {form.about_images.map((url, i) => (
                <div
                  key={`${url}-${i}`}
                  className="overflow-hidden rounded-xl border border-slate-200"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`Photo ${i + 1}`}
                    className="h-28 w-full object-cover"
                  />
                  <div className="flex items-center justify-between gap-1 bg-white px-1.5 py-1">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => moveAboutImage(i, -1)}
                        disabled={i === 0}
                        aria-label="Monter la photo"
                        className="grid h-7 w-7 place-items-center rounded text-slate-400 hover:text-primary disabled:opacity-30"
                      >
                        <ChevronUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveAboutImage(i, 1)}
                        disabled={i === form.about_images.length - 1}
                        aria-label="Descendre la photo"
                        className="grid h-7 w-7 place-items-center rounded text-slate-400 hover:text-primary disabled:opacity-30"
                      >
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAboutImage(i)}
                      aria-label="Retirer la photo"
                      className="grid h-7 w-7 place-items-center rounded text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              <label className="grid min-h-[8.5rem] cursor-pointer place-items-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center text-xs font-semibold text-slate-400 transition-colors hover:border-primary hover:text-primary">
                {uploadingGallery ? (
                  <span className="flex flex-col items-center gap-1.5">
                    <LoadIcon className="h-5 w-5 animate-spin" />
                    Téléversement...
                  </span>
                ) : (
                  <span className="flex flex-col items-center gap-1.5">
                    <Upload className="h-5 w-5" />
                    Ajouter des photos
                  </span>
                )}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleAboutGalleryUpload}
                  className="hidden"
                />
              </label>
            </div>
          </AdminCard>

          <AdminCard>
            <h3 className="mb-4 text-base font-bold text-slate-900">
              Chiffres clés
            </h3>
            <p className="mb-4 text-sm text-slate-500">
              Encadré de la section héro sur la page À propos.
            </p>
            <div className="space-y-2">
              {form.about_stats.map((stat, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={stat.value}
                    onChange={(e) => updateStat(i, { value: e.target.value })}
                    placeholder="ex: 10k+"
                    className={`${inputCls} w-32`}
                  />
                  <input
                    type="text"
                    value={stat.label}
                    onChange={(e) => updateStat(i, { label: e.target.value })}
                    placeholder="ex: Commandes livrées"
                    className={cn(inputCls, "flex-1")}
                  />
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => moveStat(i, -1)}
                      disabled={i === 0}
                      aria-label="Monter"
                      className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-400 hover:border-primary hover:text-primary disabled:opacity-30"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveStat(i, 1)}
                      disabled={i === form.about_stats.length - 1}
                      aria-label="Descendre"
                      className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-400 hover:border-primary hover:text-primary disabled:opacity-30"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeStat(i)}
                      aria-label="Supprimer la stat"
                      className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-400 hover:border-red-400 hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={addStat}
                className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-400 transition-colors hover:border-primary hover:text-primary"
              >
                <Plus className="h-4 w-4" />
                Ajouter une stat
              </button>
            </div>
          </AdminCard>

          <div className="flex items-center gap-4">
            <CharcoalButton
              type="submit"
              disabled={savingTab === "about"}
            >
              {savingTab === "about" ? (
                <LoadIcon className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {savingTab === "about"
                ? "Enregistrement..."
                : "Enregistrer les modifications"}
            </CharcoalButton>
            {successTab === "about" && (
              <span className="flex items-center gap-1.5 text-sm text-green-600">
                <Check className="h-4 w-4" />
                Enregistré
              </span>
            )}
          </div>
        </form>
      )}

      {/* ── Mot de passe ─────────────────────── */}
      {activeTab === "password" && <PasswordForm />}
    </div>
  );
}
