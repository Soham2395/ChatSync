"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";

interface TypingIndicatorProps {
    conversationId: Id<"conversations">;
}

export function TypingIndicator({ conversationId }: TypingIndicatorProps) {
    const typingUsers = useQuery(api.typing.get, { conversationId });

    if (!typingUsers || typingUsers.length === 0) return null;

    const names = typingUsers.map((u: any) => u.name);
    let text: string;

    if (names.length === 1) {
        text = `${names[0]} is typing`;
    } else if (names.length === 2) {
        text = `${names[0]} and ${names[1]} are typing`;
    } else {
        text = "Several people are typing";
    }

    return (
        <div className="px-4 py-1.5">
            <div className="mx-auto flex max-w-3xl items-center gap-2">
                <div className="flex gap-0.5">
                    <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:0ms]" />
                    <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:150ms]" />
                    <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:300ms]" />
                </div>
                <span className="text-xs text-muted-foreground">{text}</span>
            </div>
        </div>
    );
}
