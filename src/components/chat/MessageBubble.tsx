"use client";

import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Trash2, SmilePlus, MoreVertical } from "lucide-react";
import { formatMessageTime } from "@/lib/formatTime";
import { useState } from "react";

const REACTION_EMOJIS = ["👍", "❤️", "😂", "😮", "😢"];

interface MessageData {
    _id: Id<"messages">;
    _creationTime: number;
    body: string;
    senderId: Id<"users">;
    senderName: string;
    senderImage: string;
    isDeleted: boolean;
    reactions?: { emoji: string; userId: Id<"users"> }[];
    conversationId: Id<"conversations">;
}

interface MessageBubbleProps {
    message: MessageData;
    isOwn: boolean;
    showAvatar: boolean;
    conversationId: Id<"conversations">;
}

export function MessageBubble({
    message,
    isOwn,
    showAvatar,
}: MessageBubbleProps) {
    const deleteMessage = useMutation(api.messages.remove);
    const react = useMutation(api.messages.react);
    const [showActions, setShowActions] = useState(false);

    const handleDelete = async () => {
        await deleteMessage({ messageId: message._id });
    };

    const handleReact = async (emoji: string) => {
        await react({ messageId: message._id, emoji });
    };

    // Group reactions by emoji
    const reactionGroups = (message.reactions ?? []).reduce(
        (acc, r) => {
            if (!acc[r.emoji]) acc[r.emoji] = [];
            acc[r.emoji].push(r.userId);
            return acc;
        },
        {} as Record<string, Id<"users">[]>
    );

    return (
        <div
            className={`group flex gap-2 py-0.5 ${isOwn ? "flex-row-reverse" : ""}`}
            onMouseEnter={() => setShowActions(true)}
            onMouseLeave={() => setShowActions(false)}
        >
            {/* Avatar */}
            <div className="w-8 shrink-0">
                {showAvatar && !isOwn && (
                    <Avatar className="h-8 w-8">
                        <AvatarImage src={message.senderImage} />
                        <AvatarFallback className="text-xs">
                            {message.senderName.charAt(0).toUpperCase()}
                        </AvatarFallback>
                    </Avatar>
                )}
            </div>

            {/* Message content */}
            <div className={`max-w-[70%] ${isOwn ? "items-end" : "items-start"}`}>
                {showAvatar && !isOwn && (
                    <p className="mb-0.5 ml-1 text-xs text-muted-foreground">
                        {message.senderName}
                    </p>
                )}

                <div className="flex items-end gap-1">
                    {isOwn && showActions && !message.isDeleted && (
                        <div className="mb-1 flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                            <Popover>
                                <PopoverTrigger asChild>
                                    <button className="cursor-pointer rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground">
                                        <SmilePlus className="h-3.5 w-3.5" />
                                    </button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-1" side="top">
                                    <div className="flex gap-1">
                                        {REACTION_EMOJIS.map((emoji) => (
                                            <button
                                                key={emoji}
                                                onClick={() => handleReact(emoji)}
                                                className="cursor-pointer rounded-md p-1.5 text-lg hover:bg-accent transition-transform hover:scale-125"
                                            >
                                                {emoji}
                                            </button>
                                        ))}
                                    </div>
                                </PopoverContent>
                            </Popover>

                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <button className="cursor-pointer rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground">
                                        <MoreVertical className="h-3.5 w-3.5" />
                                    </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem
                                        onClick={handleDelete}
                                        className="cursor-pointer text-destructive focus:text-destructive"
                                    >
                                        <Trash2 className="mr-2 h-3.5 w-3.5" />
                                        Delete message
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    )}

                    {!isOwn && showActions && !message.isDeleted && (
                        <div className="order-1 mb-1 flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                            <Popover>
                                <PopoverTrigger asChild>
                                    <button className="cursor-pointer rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground">
                                        <SmilePlus className="h-3.5 w-3.5" />
                                    </button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-1" side="top">
                                    <div className="flex gap-1">
                                        {REACTION_EMOJIS.map((emoji) => (
                                            <button
                                                key={emoji}
                                                onClick={() => handleReact(emoji)}
                                                className="cursor-pointer rounded-md p-1.5 text-lg hover:bg-accent transition-transform hover:scale-125"
                                            >
                                                {emoji}
                                            </button>
                                        ))}
                                    </div>
                                </PopoverContent>
                            </Popover>
                        </div>
                    )}

                    <div
                        className={`rounded-2xl px-3.5 py-2 ${message.isDeleted
                            ? "bg-muted/50 italic text-muted-foreground"
                            : isOwn
                                ? "bg-gradient-to-r from-orange-500 to-rose-600 text-white"
                                : "bg-accent"
                            } ${isOwn ? "rounded-br-md" : "rounded-bl-md"}`}
                    >
                        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                            {message.isDeleted ? "This message was deleted" : message.body}
                        </p>
                    </div>
                </div>

                {/* Reactions */}
                {Object.keys(reactionGroups).length > 0 && (
                    <div className={`mt-1 flex flex-wrap gap-1 ${isOwn ? "justify-end" : ""}`}>
                        {Object.entries(reactionGroups).map(([emoji, userIds]) => (
                            <button
                                key={emoji}
                                onClick={() => handleReact(emoji)}
                                className="flex cursor-pointer items-center gap-0.5 rounded-full border border-border/50 bg-accent/50 px-1.5 py-0.5 text-xs transition-colors hover:bg-accent"
                            >
                                <span>{emoji}</span>
                                <span className="text-muted-foreground">{userIds.length}</span>
                            </button>
                        ))}
                    </div>
                )}

                {/* Timestamp */}
                <p
                    className={`mt-0.5 text-[10px] text-muted-foreground/60 ${isOwn ? "mr-1 text-right" : "ml-1"
                        }`}
                >
                    {formatMessageTime(message._creationTime)}
                </p>
            </div>
        </div>
    );
}
