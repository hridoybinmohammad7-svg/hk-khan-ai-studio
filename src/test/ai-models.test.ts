import { describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES, validateEditRequest } from "@/lib/ai-models";

const ok = {
  model: "openai/gpt-image-2.5-sunburst",
  prompt: "Make the sky purple",
  imageType: "image/png",
  imageSize: 1024,
};

describe("validateEditRequest", () => {
  it("accepts a listed model, a supported photo and a description", () => {
    expect(validateEditRequest(ok)).toBeNull();
    expect(validateEditRequest({ ...ok, model: "google/gemini-3-pro-image" })).toBeNull();
  });
  it("rejects a model that is not on the list", () => {
    expect(validateEditRequest({ ...ok, model: "not-a-listed-model" })).toMatch(/model/i);
  });
  it("rejects a missing photo", () => {
    expect(validateEditRequest({ ...ok, imageType: undefined, imageSize: undefined })).toMatch(
      /photo/i,
    );
  });
  it("rejects unsupported file types", () => {
    expect(validateEditRequest({ ...ok, imageType: "application/pdf" })).toMatch(/PNG/);
  });
  it("rejects photos over 8 MB", () => {
    expect(validateEditRequest({ ...ok, imageSize: MAX_IMAGE_BYTES + 1 })).toMatch(/8 MB/);
    expect(validateEditRequest({ ...ok, imageSize: MAX_IMAGE_BYTES })).toBeNull();
  });
  it("rejects an empty description", () => {
    expect(validateEditRequest({ ...ok, prompt: "  " })).toMatch(/Describe/);
  });
});
