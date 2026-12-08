import { useMutation } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Download, ImagePlus, Loader2, Sparkles, TriangleAlert } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import {
  AI_MODELS,
  MAX_PROMPT_LENGTH,
  PROVIDER_LABELS,
  resolveModel,
  validateEditRequest,
  type AiProvider,
} from "@/lib/ai-models";
import { editImageFn } from "@/lib/image-edit.functions";

export const Route = createFileRoute("/editor")({
  validateSearch: (search: Record<string, unknown>): { model?: string } => {
    const model = search["model"];
    return typeof model === "string" ? { model } : {};
  },
  head: () => ({
    meta: [
      { title: "AI photo editor — HK Khan Studio" },
      {
        name: "description",
        content: "Upload a photo, describe the change and let your chosen AI model edit it.",
      },
      { property: "og:title", content: "AI photo editor — HK Khan Studio" },
      {
        property: "og:description",
        content: "Upload a photo, describe the change and let your chosen AI model edit it.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Editor,
});

const PROVIDERS: AiProvider[] = ["openai", "google"];

function Editor() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const model = resolveModel(search.model);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const runEdit = useServerFn(editImageFn);
  const edit = useMutation({ mutationFn: (data: FormData) => runEdit({ data }) });

  const result = edit.data;
  const errorMessage =
    formError ??
    (edit.isError ? "We couldn't reach the server. Check your connection and try again." : null) ??
    (result && !result.ok ? result.error : null);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = validateEditRequest({
      model: model.id,
      prompt,
      imageType: file?.type,
      imageSize: file?.size,
    });
    setFormError(problem);
    if (problem || !file) return;
    const data = new FormData();
    data.set("model", model.id);
    data.set("prompt", prompt);
    data.set("image", file);
    edit.mutate(data);
  }

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-10">
      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
        AI photo editor
      </h1>
      <p className="mt-2 text-muted-foreground">
        Editing with <span className="font-medium text-foreground">{model.name}</span> ·{" "}
        <Link to="/" className="text-accent-foreground underline underline-offset-4">
          compare models
        </Link>
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <form onSubmit={onSubmit} className="space-y-5 rounded-2xl border border-border bg-card p-5">
          <div>
            <label htmlFor="model" className="text-sm font-medium">
              AI model
            </label>
            <select
              id="model"
              value={model.id}
              disabled={edit.isPending}
              onChange={(e) => {
                edit.reset();
                void navigate({ to: ".", search: { model: e.target.value }, replace: true });
              }}
              className="mt-2 w-full rounded-xl border border-input bg-background px-3 py-3 text-sm"
            >
              {PROVIDERS.map((provider) => (
                <optgroup key={provider} label={PROVIDER_LABELS[provider]}>
                  {AI_MODELS.filter((m) => m.provider === provider).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="photo" className="text-sm font-medium">
              Photo
            </label>
            <label
              htmlFor="photo"
              className="mt-2 flex cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-input bg-background p-4 text-center text-sm text-muted-foreground transition-colors hover:border-primary/60"
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Your original photo"
                  className="max-h-64 w-auto rounded-lg object-contain"
                />
              ) : (
                <>
                  <ImagePlus className="size-7" aria-hidden />
                  <span>Tap to add a PNG, JPG or WebP (up to 8 MB)</span>
                </>
              )}
              {file && <span className="max-w-full truncate text-xs">{file.name} · tap to replace</span>}
            </label>
            <input
              id="photo"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={edit.isPending}
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setFormError(null);
                edit.reset();
              }}
            />
          </div>

          <div>
            <label htmlFor="prompt" className="text-sm font-medium">
              What should change?
            </label>
            <textarea
              id="prompt"
              rows={4}
              maxLength={MAX_PROMPT_LENGTH}
              value={prompt}
              disabled={edit.isPending}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Replace the background with a soft purple studio backdrop"
              className="mt-2 w-full rounded-xl border border-input bg-background px-3 py-3 text-sm placeholder:text-muted-foreground"
            />
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/50 bg-destructive/10 p-3 text-sm"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
              <p className="min-w-0">{errorMessage}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={edit.isPending}
            className="bg-brand inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold text-primary-foreground shadow-glow transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {edit.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Editing…
              </>
            ) : (
              <>
                <Sparkles className="size-4" aria-hidden />
                Apply edit
              </>
            )}
          </button>
        </form>

        <section
          aria-label="Result"
          aria-live="polite"
          className="flex min-h-72 flex-col rounded-2xl border border-border bg-card p-5"
        >
          <h2 className="font-display text-lg font-semibold">Result</h2>
          {edit.isPending ? (
            <div role="status" className="mt-4 flex flex-1 flex-col items-center justify-center gap-3 text-center">
              <div className="h-48 w-full animate-pulse rounded-xl bg-secondary" />
              <p className="text-sm text-muted-foreground">
                {model.name} is editing your photo. This can take up to a minute.
              </p>
            </div>
          ) : result?.ok ? (
            <div className="mt-4 space-y-4">
              <img
                src={result.imageUrl}
                alt="Your edited photo"
                className="w-full rounded-xl object-contain"
              />
              <a
                href={result.imageUrl}
                download="hk-khan-studio-edit.png"
                className="inline-flex items-center gap-2 rounded-xl border border-input px-4 py-2.5 text-sm font-medium transition-colors hover:bg-secondary"
              >
                <Download className="size-4" aria-hidden />
                Download
              </a>
            </div>
          ) : (
            <p className="mt-4 flex flex-1 items-center justify-center text-center text-sm text-muted-foreground">
              Your edited photo appears here once the AI model finishes.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
