import type { CreateMode } from "@workbench/services/create/logs";
import type { ImagePromptEnhancement } from "@infinite-canvas/shared/model-execution";

export type PendingCreateDraft = {
    type: CreateMode;
    files: File[];
    enhancement?: ImagePromptEnhancement & { model: string };
};

let pending: PendingCreateDraft | undefined;

export function stageCreateDraft(draft: PendingCreateDraft) {
    pending = draft;
}

export function takeCreateDraft() {
    const current = pending;
    pending = undefined;
    return current;
}
