"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useRouter, useParams } from "next/navigation";
import { useState } from "react";
import { UserButton } from "@clerk/nextjs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
} from "@/components/ui/dialog";
import {
    Search,
    Plus,
    Users,
    MessageCircle,
    Hash,
} from "lucide-react";
import { formatSidebarTime } from "@/lib/formatTime";
import { useMobileView } from "@/app/chat/layout";
import { Id } from "../../../convex/_generated/dataModel";

export function Sidebar() {
    const conversations = useQuery(api.conversations.list);
    const users = useQuery(api.users.list);
    const currentUser = useQuery(api.users.currentUser);
    const [searchQuery, setSearchQuery] = useState("");
    const searchResults = useQuery(
        api.users.search,
        searchQuery.trim() ? { query: searchQuery } : "skip"
    );
    const createOrOpen = useMutation(api.conversations.getOrCreate);
    const router = useRouter();
    const params = useParams();
    const activeConversationId = params?.conversationId as string | undefined;
    const { setShowSidebar } = useMobileView();

    const [groupDialogOpen, setGroupDialogOpen] = useState(false);
    const [groupName, setGroupName] = useState("");
    const [selectedMembers, setSelectedMembers] = useState<Id<"users">[]>([]);
    const createGroup = useMutation(api.conversations.createGroup);

    const handleUserClick = async (userId: Id<"users">) => {
        const conversationId = await createOrOpen({ participantId: userId });
        setSearchQuery("");
        setShowSidebar(false);
        router.push(`/chat/${conversationId}`);
    };

    const handleConversationClick = (conversationId: string) => {
        setShowSidebar(false);
        router.push(`/chat/${conversationId}`);
    };

    const handleCreateGroup = async () => {
        if (!groupName.trim() || selectedMembers.length === 0) return;
        const conversationId = await createGroup({
            name: groupName,
            participantIds: selectedMembers,
        });
        setGroupDialogOpen(false);
        setGroupName("");
        setSelectedMembers([]);
        setShowSidebar(false);
        router.push(`/chat/${conversationId}`);
    };

    const toggleMember = (userId: Id<"users">) => {
        setSelectedMembers((prev) =>
            prev.includes(userId)
                ? prev.filter((id) => id !== userId)
                : [...prev, userId]
        );
    };

    const displayUsers = searchQuery.trim() ? searchResults : null;
    const isSearching = searchQuery.trim().length > 0;

    return (
        <div className="flex h-full w-full flex-col border-r border-border/50 bg-card/30 md:w-80 lg:w-96">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border/50 px-4 py-3">
                <div className="flex items-center gap-3">
                    <UserButton afterSignOutUrl="/" />
                    <div>
                        <h1 className="text-lg font-semibold">ChatSync</h1>
                        {currentUser && (
                            <p className="text-xs text-muted-foreground">{currentUser.name}</p>
                        )}
                    </div>
                </div>
                <Dialog open={groupDialogOpen} onOpenChange={setGroupDialogOpen}>
                    <DialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 cursor-pointer">
                            <Plus className="h-4 w-4" />
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Create Group Chat</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <Input
                                placeholder="Group name..."
                                value={groupName}
                                onChange={(e) => setGroupName(e.target.value)}
                            />
                            <div>
                                <p className="mb-2 text-sm font-medium">Select members:</p>
                                <ScrollArea className="h-48">
                                    <div className="space-y-1">
                                        {users?.map((user: any) => (
                                            <button
                                                key={user._id}
                                                onClick={() => toggleMember(user._id)}
                                                className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors ${selectedMembers.includes(user._id)
                                                    ? "bg-orange-500/20 text-orange-400"
                                                    : "hover:bg-accent"
                                                    }`}
                                            >
                                                <Avatar className="h-8 w-8">
                                                    <AvatarImage src={user.imageUrl} />
                                                    <AvatarFallback className="text-xs">
                                                        {user.name.charAt(0).toUpperCase()}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <span className="text-sm">{user.name}</span>
                                                {selectedMembers.includes(user._id) && (
                                                    <span className="ml-auto text-xs">✓</span>
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                </ScrollArea>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button
                                onClick={handleCreateGroup}
                                disabled={!groupName.trim() || selectedMembers.length === 0}
                                className="cursor-pointer bg-gradient-to-r from-orange-500 to-rose-600"
                            >
                                Create Group ({selectedMembers.length} members)
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            {/* Search */}
            <div className="px-3 py-2">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="Search users..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9 bg-accent/50 border-border/50"
                    />
                </div>
            </div>

            {/* Content */}
            <ScrollArea className="flex-1">
                {isSearching ? (
                    <div className="px-2 py-1">
                        <p className="px-3 py-2 text-xs font-medium uppercase text-muted-foreground">
                            Search Results
                        </p>
                        {displayUsers === undefined ? (
                            <SearchSkeleton />
                        ) : displayUsers && displayUsers.length > 0 ? (
                            displayUsers.map((user: any) => (
                                <button
                                    key={user._id}
                                    onClick={() => handleUserClick(user._id)}
                                    className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all hover:bg-accent"
                                >
                                    <div className="relative">
                                        <Avatar className="h-10 w-10">
                                            <AvatarImage src={user.imageUrl} />
                                            <AvatarFallback>
                                                {user.name.charAt(0).toUpperCase()}
                                            </AvatarFallback>
                                        </Avatar>
                                        {user.isOnline && (
                                            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card bg-emerald-500" />
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium">{user.name}</p>
                                        <p className="truncate text-xs text-muted-foreground">
                                            {user.email}
                                        </p>
                                    </div>
                                </button>
                            ))
                        ) : (
                            <EmptySearchState />
                        )}
                    </div>
                ) : (
                    <div className="px-2 py-1">
                        {conversations === undefined ? (
                            <ConversationsSkeleton />
                        ) : conversations.length > 0 ? (
                            conversations.map((conversation: any) => {
                                if (!conversation) return null;
                                const isActive = activeConversationId === conversation._id;
                                const otherUser = conversation.otherParticipants?.[0];

                                return (
                                    <button
                                        key={conversation._id}
                                        onClick={() => handleConversationClick(conversation._id)}
                                        className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${isActive
                                            ? "bg-accent/80"
                                            : "hover:bg-accent/50"
                                            }`}
                                    >
                                        <div className="relative">
                                            {conversation.isGroup ? (
                                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-500/20 to-rose-600/20">
                                                    <Users className="h-5 w-5 text-orange-400" />
                                                </div>
                                            ) : (
                                                <Avatar className="h-10 w-10">
                                                    <AvatarImage src={otherUser?.imageUrl} />
                                                    <AvatarFallback>
                                                        {otherUser?.name?.charAt(0)?.toUpperCase() ?? "?"}
                                                    </AvatarFallback>
                                                </Avatar>
                                            )}
                                            {!conversation.isGroup && otherUser?.isOnline && (
                                                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card bg-emerald-500" />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between">
                                                <p className="truncate text-sm font-medium">
                                                    {conversation.isGroup
                                                        ? conversation.name
                                                        : otherUser?.name ?? "Unknown"}
                                                </p>
                                                {conversation.lastMessage && (
                                                    <span className="ml-2 shrink-0 text-[11px] text-muted-foreground">
                                                        {formatSidebarTime(conversation.lastMessage.time)}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {conversation.lastMessage
                                                        ? conversation.isGroup
                                                            ? `${conversation.lastMessage.senderName}: ${conversation.lastMessage.body}`
                                                            : conversation.lastMessage.body
                                                        : "No messages yet"}
                                                </p>
                                                {conversation.unreadCount > 0 && (
                                                    <Badge className="ml-2 h-5 min-w-5 shrink-0 justify-center rounded-full bg-orange-500 px-1.5 text-[10px] font-bold text-white hover:bg-orange-500">
                                                        {conversation.unreadCount > 99
                                                            ? "99+"
                                                            : conversation.unreadCount}
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    </button>
                                );
                            })
                        ) : (
                            <EmptyConversationsState />
                        )}
                    </div>
                )}
            </ScrollArea>
        </div>
    );
}

function EmptyConversationsState() {
    return (
        <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500/10 to-rose-600/10">
                <MessageCircle className="h-6 w-6 text-orange-500" />
            </div>
            <p className="text-sm font-medium">No conversations yet</p>
            <p className="mt-1 max-w-48 text-xs text-muted-foreground">
                Search for a user above to start your first conversation
            </p>
        </div>
    );
}

function EmptySearchState() {
    return (
        <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500/10 to-rose-600/10">
                <Search className="h-6 w-6 text-orange-500" />
            </div>
            <p className="text-sm font-medium">No users found</p>
            <p className="mt-1 max-w-48 text-xs text-muted-foreground">
                Try a different search term
            </p>
        </div>
    );
}

function ConversationsSkeleton() {
    return (
        <div className="space-y-1 px-1">
            {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 rounded-xl px-3 py-2.5">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-3.5 w-24" />
                        <Skeleton className="h-3 w-36" />
                    </div>
                </div>
            ))}
        </div>
    );
}

function SearchSkeleton() {
    return (
        <div className="space-y-1 px-1">
            {[...Array(3)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 rounded-xl px-3 py-2.5">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-3.5 w-20" />
                        <Skeleton className="h-3 w-32" />
                    </div>
                </div>
            ))}
        </div>
    );
}
