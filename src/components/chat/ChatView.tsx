"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, ChevronDown, Users } from "lucide-react";
import { MessageBubble } from "./MessageBubble";
import { MessageInput } from "./MessageInput";
import { TypingIndicator } from "./TypingIndicator";
import { useMobileView } from "@/app/chat/layout";

interface ChatViewProps {
    conversationId: Id<"conversations">;
}

export function ChatView({ conversationId }: ChatViewProps) {
    const conversation = useQuery(api.conversations.get, { id: conversationId });
    const messages = useQuery(api.messages.list, { conversationId });
    const currentUser = useQuery(api.users.currentUser);
    const markRead = useMutation(api.conversations.markRead);
    const { setShowSidebar } = useMobileView();
    const router = useRouter();

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const [isNearBottom, setIsNearBottom] = useState(true);
    const [showNewMessageButton, setShowNewMessageButton] = useState(false);
    const [newMessageCount, setNewMessageCount] = useState(0);
    const lastMessageCountRef = useRef(0);

    // Mark as read when opening conversation
    useEffect(() => {
        markRead({ conversationId });
    }, [conversationId, markRead]);

    // Mark as read when new messages arrive and we're near bottom
    useEffect(() => {
        if (messages && isNearBottom) {
            markRead({ conversationId });
        }
    }, [messages?.length, isNearBottom, conversationId, markRead]);

    // Smart auto-scroll
    useEffect(() => {
        if (!messages) return;

        const messageCount = messages.length;
        const prevCount = lastMessageCountRef.current;

        if (messageCount > prevCount && prevCount > 0) {
            // New message arrived
            if (isNearBottom) {
                messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
            } else {
                setShowNewMessageButton(true);
                setNewMessageCount((c) => c + (messageCount - prevCount));
            }
        } else if (prevCount === 0 && messageCount > 0) {
            // Initial load
            messagesEndRef.current?.scrollIntoView();
        }

        lastMessageCountRef.current = messageCount;
    }, [messages?.length, isNearBottom]);

    const handleScroll = useCallback(() => {
        const el = scrollAreaRef.current;
        if (!el) return;

        const threshold = 100;
        const nearBottom =
            el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
        setIsNearBottom(nearBottom);

        if (nearBottom) {
            setShowNewMessageButton(false);
            setNewMessageCount(0);
            markRead({ conversationId });
        }
    }, [conversationId, markRead]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        setShowNewMessageButton(false);
        setNewMessageCount(0);
    };

    const handleBack = () => {
        setShowSidebar(true);
        router.push("/chat");
    };

    if (conversation === undefined) {
        return <ChatSkeleton />;
    }

    if (!conversation) {
        return (
            <div className="flex flex-1 flex-col items-center justify-center">
                <p className="text-muted-foreground">Conversation not found</p>
            </div>
        );
    }

    const otherUser = conversation.otherParticipants?.[0];

    return (
        <div className="flex flex-1 flex-col bg-background">
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-border/50 px-4 py-3">
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 md:hidden cursor-pointer"
                    onClick={handleBack}
                >
                    <ArrowLeft className="h-4 w-4" />
                </Button>

                {conversation.isGroup ? (
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-orange-500/20 to-rose-600/20">
                        <Users className="h-5 w-5 text-orange-400" />
                    </div>
                ) : (
                    <div className="relative">
                        <Avatar className="h-9 w-9">
                            <AvatarImage src={otherUser?.imageUrl} />
                            <AvatarFallback>
                                {otherUser?.name?.charAt(0)?.toUpperCase() ?? "?"}
                            </AvatarFallback>
                        </Avatar>
                        {otherUser?.isOnline && (
                            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-500" />
                        )}
                    </div>
                )}

                <div className="min-w-0 flex-1">
                    <h2 className="truncate text-sm font-semibold">
                        {conversation.isGroup
                            ? conversation.name
                            : otherUser?.name ?? "Unknown"}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        {conversation.isGroup
                            ? `${conversation.allParticipants?.length ?? 0} members`
                            : otherUser?.isOnline
                                ? "Online"
                                : "Offline"}
                    </p>
                </div>
            </div>

            {/* Messages */}
            <div
                ref={scrollAreaRef}
                onScroll={handleScroll}
                className="relative flex-1 overflow-y-auto px-4 py-4"
            >
                {messages === undefined ? (
                    <MessagesSkeleton />
                ) : messages.length === 0 ? (
                    <EmptyMessagesState />
                ) : (
                    <div className="mx-auto max-w-3xl space-y-1">
                        {messages.map((message: any, index: number) => {
                            const prevMessage = index > 0 ? messages[index - 1] : null;
                            const showAvatar =
                                !prevMessage || prevMessage.senderId !== message.senderId;

                            return (
                                <MessageBubble
                                    key={message._id}
                                    message={message}
                                    isOwn={message.senderId === currentUser?._id}
                                    showAvatar={showAvatar}
                                    conversationId={conversationId}
                                />
                            );
                        })}
                        <div ref={messagesEndRef} />
                    </div>
                )}

                {/* New messages button */}
                {showNewMessageButton && (
                    <button
                        onClick={scrollToBottom}
                        className="fixed bottom-24 right-8 z-10 flex cursor-pointer items-center gap-2 rounded-full bg-orange-500 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-orange-500/25 transition-all hover:bg-orange-600"
                    >
                        <ChevronDown className="h-4 w-4" />
                        {newMessageCount > 0
                            ? `${newMessageCount} new message${newMessageCount > 1 ? "s" : ""}`
                            : "New messages"}
                    </button>
                )}
            </div>

            {/* Typing indicator */}
            <TypingIndicator conversationId={conversationId} />

            {/* Message input */}
            <MessageInput conversationId={conversationId} />
        </div>
    );
}

function EmptyMessagesState() {
    return (
        <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500/10 to-rose-600/10">
                <svg
                    className="h-6 w-6 text-orange-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                    />
                </svg>
            </div>
            <p className="text-sm font-medium">No messages yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
                Send a message to start the conversation
            </p>
        </div>
    );
}

function ChatSkeleton() {
    return (
        <div className="flex flex-1 flex-col bg-background">
            <div className="flex items-center gap-3 border-b border-border/50 px-4 py-3">
                <Skeleton className="h-9 w-9 rounded-full" />
                <div className="space-y-1.5">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-16" />
                </div>
            </div>
            <div className="flex-1 p-4">
                <MessagesSkeleton />
            </div>
        </div>
    );
}

function MessagesSkeleton() {
    return (
        <div className="mx-auto max-w-3xl space-y-4">
            {[...Array(5)].map((_, i) => (
                <div
                    key={i}
                    className={`flex gap-2 ${i % 2 === 0 ? "" : "flex-row-reverse"}`}
                >
                    <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                    <Skeleton
                        className={`h-12 rounded-2xl ${i % 2 === 0 ? "w-48" : "w-36"}`}
                    />
                </div>
            ))}
        </div>
    );
}
