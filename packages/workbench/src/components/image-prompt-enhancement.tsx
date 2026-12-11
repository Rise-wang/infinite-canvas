import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@infinite-canvas/plugin-sdk/ui/button";
import { Textarea } from "@infinite-canvas/plugin-sdk/ui/textarea";
import type { ImagePromptEnhancement } from "@infinite-canvas/shared/model-execution";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
import { CanvasDialog } from "./canvas/canvas-dialog";

export function ImagePromptEnhancementButton({ disabled, enhance, onApply }: {
    disabled: boolean;
    enhance: (signal: AbortSignal) => Promise<ImagePromptEnhancement>;
    onApply: (result: ImagePromptEnhancement) => void | Promise<void>;
}) {
    const request = useRef<AbortController | null>(null);
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState<ImagePromptEnhancement | null>(null);
    const [error, setError] = useState("");
    const [applying, setApplying] = useState(false);
    useEffect(() => () => request.current?.abort(), []);

    const close = () => {
        request.current?.abort();
        request.current = null;
        setOpen(false);
    };
    const start = async () => {
        if (request.current) return;
        const controller = new AbortController();
        request.current = controller;
        setDraft(null);
        setError("");
        setOpen(true);
        try {
            const result = await enhance(controller.signal);
            if (!controller.signal.aborted) setDraft(result);
        } catch (error) {
            if (!controller.signal.aborted) setError(error instanceof ModelExecutionError ? error.message : "未能增强提示词，请检查模型配置后重试。");
        }
    };
    const apply = async () => {
        if (!draft?.prompt.trim()) return;
        setApplying(true);
        setError("");
        try {
            await onApply(draft);
            close();
        } catch {
            setError("暂时无法应用提示词，请重试。");
        } finally {
            setApplying(false);
        }
    };

    return <>
        <Button type="button" variant="ghost" size="sm" className="shrink-0" disabled={disabled} onClick={() => void start()}>
            <Sparkles aria-hidden className="size-4" />增强提示词
        </Button>
        <CanvasDialog title="增强提示词" open={open} width={640} onClose={() => { if (!applying) close(); }}>
            {draft ? <Textarea autoFocus aria-label="增强后的提示词" className="thin-scrollbar mt-4 h-[42dvh] min-h-48 text-sm leading-6" value={draft.prompt} disabled={applying}
                onChange={(event) => setDraft({ ...draft, prompt: event.target.value })} />
                : <div className="flex min-h-36 items-center justify-center gap-2 px-4 text-sm">
                    {error ? <p role="alert">{error}</p> : <div role="status" className="flex items-center gap-2"><LoaderCircle aria-hidden className="size-4 animate-spin" />正在增强提示词…</div>}
                </div>}
            {draft && error ? <p role="alert" className="mt-2 text-sm text-destructive">{error}</p> : null}
            <div className="mt-4 flex justify-end gap-2">
                <Button type="button" variant="ghost" data-cancel disabled={applying} onClick={close}>取消</Button>
                <Button type="button" disabled={applying || !draft?.prompt.trim()} onClick={() => void apply()}>应用提示词</Button>
            </div>
        </CanvasDialog>
    </>;
}
