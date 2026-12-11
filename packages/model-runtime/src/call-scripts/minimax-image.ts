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
