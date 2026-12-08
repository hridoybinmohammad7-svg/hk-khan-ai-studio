import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { ArrowRight, Check, ShieldCheck, TriangleAlert, Zap } from "lucide-react";
import { useState } from "react";

import {
  AI_MODELS,
  DEFAULT_MODEL_ID,
  PROVIDER_LABELS,
  resolveModel,
  type AiModelId,
  type AiProvider,
} from "@/lib/ai-models";
import { getAiStatus } from "@/lib/image-edit.functions";

const statusQuery = queryOptions({ queryKey: ["ai-status"], queryFn: () => getAiStatus() });

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Choose an AI model — HK Khan Studio" },
      {
        name: "description",
        content: "Pick the OpenAI or Google Gemini image model that edits your photos in HK Khan Studio.",
      },
      { property: "og:title", content: "Choose an AI model — HK Khan Studio" },
      {
        property: "og:description",
        content: "Pick the OpenAI or Google Gemini image model that edits your photos in HK Khan Studio.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(statusQuery),
  component: ModelSelection,
  errorComponent: ({ error }: ErrorComponentProps) => (
    <p role="alert" className="mx-auto max-w-5xl px-4 py-16 text-destructive">
      {error instanceof Error ? error.message : "This page didn't load."}
    </p>
  ),
  notFoundComponent: () => <p className="mx-auto max-w-5xl px-4 py-16">Page not found.</p>,
});

const PROVIDERS: AiProvider[] = ["openai", "google"];

function ModelSelection() {
  const { data: status } = useSuspenseQuery(statusQuery);
  const [selectedId, setSelectedId] = useState<AiModelId>(DEFAULT_MODEL_ID);
  const selected = resolveModel(selectedId);

  return (
    <main className="mx-auto max-w-5xl px-4 pb-32 pt-10 sm:pt-16">
      <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent-foreground">
        AI model
      </p>
      <h1 className="mt-3 max-w-2xl font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
        Choose the model that <span className="text-brand">edits your photos</span>
      </h1>
      <p className="mt-4 max-w-xl text-muted-foreground">
        Every edit is made by the model you pick here — nothing is simulated. You can switch
        models at any time.
      </p>

      <div
        className={`mt-6 flex items-start gap-3 rounded-xl border p-4 text-sm ${
          status.ready ? "border-border bg-card" : "border-destructive/50 bg-destructive/10"
        }`}
      >
        {status.ready ? (
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-accent-foreground" aria-hidden />
        ) : (
          <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
        )}
        <p className="min-w-0">
          {status.ready
            ? "Secure connection ready. The access key stays on the server and is never sent to your browser."
            : "The AI connection is not set up on the server yet, so edits will not run."}
        </p>
      </div>

      {PROVIDERS.map((provider) => (
        <section key={provider} className="mt-10" aria-labelledby={`provider-${provider}`}>
          <h2 id={`provider-${provider}`} className="font-display text-xl font-semibold">
            {PROVIDER_LABELS[provider]}
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {AI_MODELS.filter((m) => m.provider === provider).map((model) => {
              const active = model.id === selectedId;
              return (
                <button
                  key={model.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedId(model.id)}
                  className={`group relative rounded-2xl border p-5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                    active
                      ? "border-primary bg-card shadow-glow"
                      : "border-border bg-card/60 hover:border-primary/50"
                  }`}
                >
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-semibold">{model.name}</h3>
                      <p className="mt-1 text-sm text-accent-foreground">{model.tagline}</p>
                    </div>
                    <span
                      className={`grid size-6 shrink-0 place-items-center rounded-full border ${
                        active ? "bg-brand border-transparent text-primary-foreground" : "border-border"
                      }`}
                    >
                      {active && <Check className="size-4" aria-hidden />}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">{model.bestFor}</p>
                  <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs text-secondary-foreground">
                    <Zap className="size-3" aria-hidden />
                    {model.speed}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <p className="min-w-0 text-sm">
            <span className="block text-xs text-muted-foreground">Selected</span>
            <span className="block truncate font-medium">{selected.name}</span>
          </p>
          <Link
            to="/editor"
            search={{ model: selected.id }}
            className="bg-brand inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition-opacity hover:opacity-90"
          >
            Continue
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </main>
  );
}
