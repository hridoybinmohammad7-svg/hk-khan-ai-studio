import { createServerFn } from "@tanstack/react-start";
import { type AiModelId, validateEditRequest } from "./ai-models";
import { runImageEdit } from "./image-edit.server";

/** Tells the browser only whether the server holds an AI credential, never the value. */
export const getAiStatus = createServerFn({ method: "GET" }).handler(async () => ({
  ready: Boolean(process.env["LOVABLE_API_KEY"]),
}));

export const editImageFn = createServerFn({ method: "POST" })
  .inputValidator((d) => {
    if (!(d instanceof FormData)) throw new Error("Invalid request.");
    const model = d.get("model");
    const prompt = d.get("prompt");
    const image = d.get("image");
    const file = image instanceof File ? image : undefined;
    const problem = validateEditRequest({
      model: typeof model === "string" ? model : "",
      prompt: typeof prompt === "string" ? prompt : "",
      imageType: file?.type,
      imageSize: file?.size,
    });
    if (problem || !file) throw new Error(problem ?? "Add a photo to edit.");
    return { model: model as AiModelId, prompt: (prompt as string).trim(), image: file };
  })
  .handler(async ({ data }) => runImageEdit(data));
