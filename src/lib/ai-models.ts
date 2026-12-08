// Client-safe catalog of the image models the studio offers, plus the request rules
// shared by the browser form and the server validator.

export type AiProvider = "openai" | "google";

export type AiModelId =
  | "openai/gpt-image-2.5-sunburst"
  | "openai/gpt-image-2.5-flare"
  | "google/gemini-3-pro-image"
  | "google/gemini-3.1-flash-lite-image";

export interface AiModel {
  id: AiModelId;
  provider: AiProvider;
  name: string;
  tagline: string;
  bestFor: string;
  speed: "Fast" | "Standard";
}

export const PROVIDER_LABELS: Record<AiProvider, string> = {
  openai: "OpenAI",
  google: "Google Gemini",
};

export const AI_MODELS: readonly AiModel[] = [
  {
    id: "openai/gpt-image-2.5-sunburst",
    provider: "openai",
    name: "GPT Image 2.5 Sunburst",
    tagline: "Highest-quality edits",
    bestFor: "Retouching, product shots and detailed changes",
    speed: "Standard",
  },
  {
    id: "openai/gpt-image-2.5-flare",
    provider: "openai",
    name: "GPT Image 2.5 Flare",
    tagline: "Quick edits",
    bestFor: "Drafts and fast back-and-forth",
    speed: "Fast",
  },
  {
    id: "google/gemini-3-pro-image",
    provider: "google",
    name: "Gemini 3 Pro Image",
    tagline: "Rich, natural-looking edits",
    bestFor: "Scene changes, lighting and style",
    speed: "Standard",
  },
  {
    id: "google/gemini-3.1-flash-lite-image",
    provider: "google",
    name: "Gemini 3.1 Flash Lite Image",
    tagline: "Light and economical",
    bestFor: "Simple edits at low cost",
    speed: "Fast",
  },
];

export const DEFAULT_MODEL_ID: AiModelId = "openai/gpt-image-2.5-sunburst";

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const MIN_PROMPT_LENGTH = 3;
export const MAX_PROMPT_LENGTH = 1000;

export function findModel(id: string | undefined): AiModel | undefined {
  return AI_MODELS.find((m) => m.id === id);
}

export function resolveModel(id: string | undefined): AiModel {
  const model = findModel(id) ?? findModel(DEFAULT_MODEL_ID);
  if (!model) throw new Error("Default model is missing from the catalog");
  return model;
}

export interface EditRequestShape {
  model: string;
  prompt: string;
  imageType: string | undefined;
  imageSize: number | undefined;
}

/** Returns a message the user can act on, or null when the request may be sent. */
export function validateEditRequest(req: EditRequestShape): string | null {
  if (!findModel(req.model)) return "Choose one of the available AI models.";
  if (req.imageType === undefined || req.imageSize === undefined) {
    return "Add a photo to edit.";
  }
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(req.imageType)) {
    return "Use a PNG, JPG or WebP photo.";
  }
  if (req.imageSize === 0) return "That photo is empty. Try another one.";
  if (req.imageSize > MAX_IMAGE_BYTES) return "That photo is larger than 8 MB.";
  const prompt = req.prompt.trim();
  if (prompt.length < MIN_PROMPT_LENGTH) return "Describe the edit you want.";
  if (prompt.length > MAX_PROMPT_LENGTH) return "Keep the description under 1,000 characters.";
  return null;
}
