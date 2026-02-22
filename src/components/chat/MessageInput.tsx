"use client";

import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { SendHorizontal } from "lucide-react";

interface MessageInputProps {
    conversationId: Id<"conversations">;
}

export function MessageInput({ conversationId }: MessageInputProps) {
    const [body, setBody] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const sendMessage = useMutation(api.messages.send);
    const setTyping = useMutation(api.typing.set);
    const clearTyping = useMutation(api.typing.clear);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const handleTyping = useCallback(() => {
        setTyping({ conversationId });

        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        typingTimeoutRef.current = setTimeout(() => {
            clearTyping({ conversationId });
        }, 2000);
    }, [conversationId, setTyping, clearTyping]);

    const handleSend = async () => {
        if (!body.trim() || isSending) return;

        setIsSending(true);
        setError(null);

        try {
            await sendMessage({
                conversationId,
                body: body.trim(),
            });
            setBody("");

            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }

            // Reset textarea height
            if (textareaRef.current) {
                textareaRef.current.style.height = "auto";
            }
        } catch {
            setError("Failed to send message. Click to retry.");
        } finally {
            setIsSending(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setBody(e.target.value);
        handleTyping();

        // Auto-resize textarea
        const textarea = e.target;
        textarea.style.height = "auto";
        textarea.style.height = Math.min(textarea.scrollHeight, 120) + "px";
    };

    return (
        <div className="border-t border-border/50 px-4 py-3">
            {error && (
                <button
                    onClick={handleSend}
                    className="mb-2 w-full cursor-pointer rounded-lg bg-destructive/10 px-3 py-1.5 text-xs text-destructive transition-colors hover:bg-destructive/20"
                >
                    {error}
                </button>
            )}
            <div className="mx-auto flex max-w-3xl items-end gap-2">
                <div className="relative flex-1">
                    <textarea
                        ref={textareaRef}
                        value={body}
                        onChange={handleInput}
                        onKeyDown={handleKeyDown}
                        placeholder="Type a message..."
                        rows={1}
                        className="w-full resize-none rounded-2xl border border-border/50 bg-accent/30 px-4 py-2.5 text-sm outline-none placeholder:text-muted-foreground/60 focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/25"
                        style={{ maxHeight: 120 }}
                    />
                </div>
                <Button
                    onClick={handleSend}
                    disabled={!body.trim() || isSending}
                    size="icon"
                    className="h-10 w-10 shrink-0 cursor-pointer rounded-full bg-gradient-to-r from-orange-500 to-rose-600 text-white shadow-lg shadow-orange-500/25 transition-all hover:shadow-xl hover:shadow-orange-500/30 hover:brightness-110 disabled:opacity-50 disabled:shadow-none"
                >
                    {isSending ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    ) : (
                        <SendHorizontal className="h-4 w-4" />
                    )}
                </Button>
            </div>
        </div>
    );
}
