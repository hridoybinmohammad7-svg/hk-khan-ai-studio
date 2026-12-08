// Server-only: the single place that talks to the AI providers. The credential lives in a
// server secret that the SDK reads at call time; nothing here is reachable from the browser.
import { GatewayError, editImage, generateImage } from "@lovable.dev/ai-gateway";
import type { AiModelId } from "./ai-models";

export type EditResult = { ok: true; imageUrl: string } | { ok: false; error: string };

function toDataUrl(b64: string, mime = "image/png"): string {
  return `data:${mime};base64,${b64}`;
}

function firstImage(data: readonly { b64_json?: string | null; url?: string | null }[]) {
  const item = data[0];
  if (item?.b64_json) return toDataUrl(item.b64_json);
  if (item?.url) return item.url;
  return undefined;
}

function explain(error: unknown): string {
  if (!(error instanceof GatewayError)) {
    return "Something went wrong while editing. Please try again.";
  }
  switch (error.code) {
    case "configuration_error":
    case "authentication_error":
      return "The AI connection is not set up on the server yet.";
    case "payment_required":
      return "The workspace is out of AI credits. Add credits, then try again.";
    case "permission_denied":
      return "This AI model is not allowed for this workspace. Pick another model.";
    case "rate_limited":
      return "The AI service is busy. Wait a moment, then try again.";
    case "request_rejected":
      return "The AI model rejected this request. Try a different photo or description.";
    default:
      return "The AI service did not return a result. Nothing was edited — please try again.";
  }
}

export async function runImageEdit(input: {
  model: AiModelId;
  prompt: string;
  image: File;
}): Promise<EditResult> {
  try {
    let imageUrl: string | undefined;
    switch (input.model) {
      case "openai/gpt-image-2.5-sunburst": {
        const res = await editImage({
          model: "openai/gpt-image-2.5-sunburst",
          image: input.image,
          prompt: input.prompt,
        });
        imageUrl = firstImage(res.data ?? []);
        break;
      }
      case "openai/gpt-image-2.5-flare": {
        const res = await editImage({
          model: "openai/gpt-image-2.5-flare",
          image: input.image,
          prompt: input.prompt,
        });
        imageUrl = firstImage(res.data ?? []);
        break;
      }
      case "google/gemini-3-pro-image":
      case "google/gemini-3.1-flash-lite-image": {
        const data = Buffer.from(await input.image.arrayBuffer()).toString("base64");
        const contents: [
          { role: "user"; parts: ({ inlineData: { mimeType: string; data: string } } | { text: string })[] },
        ] = [
          {
            role: "user",
            parts: [{ inlineData: { mimeType: input.image.type, data } }, { text: input.prompt }],
          },
        ];
        const res =
          input.model === "google/gemini-3-pro-image"
            ? await generateImage({ model: "google/gemini-3-pro-image", contents })
            : await generateImage({ model: "google/gemini-3.1-flash-lite-image", contents });
        imageUrl = firstImage(res.data);
        break;
      }
    }
    if (!imageUrl) {
      // Never invent a result: an empty answer is reported as a failure.
      return { ok: false, error: "The AI model returned no image. Try rewording the edit." };
    }
    return { ok: true, imageUrl };
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("image edit failed", JSON.stringify(error.toJSON()));
    } else {
      console.error("image edit failed", error);
    }
    return { ok: false, error: explain(error) };
  }
}
