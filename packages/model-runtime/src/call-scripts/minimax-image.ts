import type { CallScript } from "@infinite-canvas/shared/models";
import { createCallScriptSource } from "./template.js";

export const minimaxImageScript: CallScript = {
    id: "minimax-h3-image",
    name: "MiniMax H3 协议生图",
    description: "生图：POST /v1/images/generations\n参考图编辑：POST /v1/images/edits",
    logo: "/icons/hailuo.svg",
    capability: "image",
    source: createCallScriptSource("image", String.raw`const { model, prompt, images, options, utils } = params;
const fields = {
    model,
    prompt,
    n: options.count,
    response_format: "url",
};
if (options.size) {
    fields.size = options.size;
}
if (options.disablePromptEnhancement) {
    if (images.length) {
        throw new Error("SCRIPT_IMAGE_TEXT_ONLY");
    }
    if (!fields.size) {
        throw new Error("SCRIPT_IMAGE_SIZE_REQUIRED");
    }
}
if (!images.length && (options.disablePromptEnhancement || options.enhancedAspectRatio)) {
    fields.disable_prompt_enhanced = true;
    if (!fields.size) {
        fields.aspect_ratio = options.enhancedAspectRatio;
    }
}

let result;
if (images.length) {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) {
        form.set(key, String(value));
    }
    for (const image of images) {
        const file = await utils.toBlob(image);
        form.append("image[]", file, "reference." + (file.type.split("/")[1] || "png"));
    }
    result = await utils.http.post("/images/edits", form);
} else {
    result = await utils.http.post("/images/generations", fields);
}
if (result.error) {
    throw new Error("image request failed");
}
return result.data;`),
};

export const minimaxPromptEnhancementSource = createCallScriptSource("image", String.raw`const { model, prompt, images, options, utils } = params;
const body = { model, prompt };
if (images.length) {
    body.images = await Promise.all(images.map(async (image) => ({
        image_url: /^https?:/i.test(image) ? image : await utils.toDataUrl(image),
    })));
    if (options.size) {
        body.size = options.size;
    }
}
const result = await utils.http.post("/h3_image_context_ir", body);
if (typeof result.revised_prompt !== "string" || !result.revised_prompt.trim()) {
    throw new Error("MODEL_RESULT_MISSING");
}
return {
    prompt: result.revised_prompt,
    aspectRatio: typeof result.aspect_ratio === "string" ? result.aspect_ratio : undefined,
};`);
