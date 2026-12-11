import { useEffect, useState, type SyntheticEvent } from "react";
import { LoaderCircle, Sparkles, Square } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@infinite-canvas/plugin-sdk/ui/button";
import { Textarea } from "@infinite-canvas/plugin-sdk/ui/textarea";
import type { CanvasNodeContentProps } from "@infinite-canvas/plugin-sdk";
import { canvasApply, nodeGenerate, nodeStop } from "@infinite-canvas/plugin-sdk/builtin";
import { getPluginErrorMessage } from "@infinite-canvas/shared/plugins";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
import { workbenchMessageOptions } from "@workbench/components/ui/sonner";
import { isNodeGenerationStopped } from "@workbench/lib/canvas/confirm-node-stop";
import { getPromptEnhancementInput } from "../canvas-node-generation";

const stopPropagation = (event: SyntheticEvent) => event.stopPropagation();

export function PromptEnhancementContent({ ctx }: CanvasNodeContentProps) {
    const { node, theme, isGenerating } = ctx;
    const saved = node.metadata?.composerContent ?? node.metadata?.prompt ?? "";
    const [input, setInput] = useState(saved);
    useEffect(() => setInput(saved), [saved]);

    const report = (error: unknown) => {
        if (ctx.scope.signal.aborted || isNodeGenerationStopped(error)) return;
        toast.error(error instanceof ModelExecutionError ? error.message : getPluginErrorMessage(error), workbenchMessageOptions.error);
    };
    const updateInput = (composerContent: string) => {
        setInput(composerContent);
        void ctx.commands.execute(canvasApply, { ops: [{ type: "update_node", id: node.id, metadata: { composerContent } }] }, { scope: ctx.scope }).catch(report);
    };
    const ready = Boolean(input.trim() || getPromptEnhancementInput(node.id, ctx.getNodes(), ctx.getConnections(), "render", ctx.scope).prompt);
    const output = node.metadata?.content ?? "";
    const fieldStyle = { color: theme.node.text, borderColor: theme.node.stroke, background: theme.node.panel };

    return <div className="flex size-full min-h-0 flex-col gap-2 p-3" style={{ color: theme.node.text }}>
        <label className="flex min-h-0 flex-1 flex-col gap-1 text-xs">
            <span className="font-medium">输入提示词</span>
            <Textarea value={input} onChange={(event) => updateInput(event.target.value)} disabled={isGenerating}
                placeholder="输入提示词，或连接上游文本" data-canvas-shortcuts-ignore data-canvas-no-zoom
                className="thin-scrollbar min-h-0 flex-1 resize-none overflow-auto text-sm" style={fieldStyle}
                onPointerDown={stopPropagation} onMouseDown={stopPropagation} onWheel={stopPropagation} />
        </label>
        <div className="flex min-h-8 shrink-0 items-center justify-between gap-2">
            {node.metadata?.status === "error" ? <p role="alert" className="line-clamp-2 text-xs text-destructive" title={node.metadata.errorDetails}>{node.metadata.errorDetails || "提示词增强失败"}</p> : <span role="status" className="text-xs" style={{ color: theme.node.muted }}>{isGenerating ? "正在增强…" : ""}</span>}
            <Button type="button" size="sm" variant="ghost" className="shrink-0" disabled={!isGenerating && !ready}
                onPointerDown={stopPropagation} onMouseDown={stopPropagation} onClick={() => {
                    const options = { scope: ctx.scope };
                    if (isGenerating) void ctx.commands.execute(nodeStop, { nodeId: node.id }, options).catch(report);
                    else void ctx.commands.execute(nodeGenerate, { nodeId: node.id, mode: "text", prompt: input }, options).catch(report);
                }}>
                {isGenerating ? <><LoaderCircle aria-hidden className="animate-spin" /><Square aria-hidden />停止</> : <><Sparkles aria-hidden />增强提示词</>}
            </Button>
        </div>
        <label className="flex min-h-0 flex-1 flex-col gap-1 text-xs">
            <span className="font-medium">增强结果</span>
            <Textarea value={output} readOnly placeholder="增强结果会从右侧输出" data-canvas-shortcuts-ignore data-canvas-no-zoom
                className="thin-scrollbar min-h-0 flex-1 resize-none overflow-auto text-sm" style={fieldStyle}
                onPointerDown={stopPropagation} onMouseDown={stopPropagation} onWheel={stopPropagation} />
        </label>
    </div>;
}
