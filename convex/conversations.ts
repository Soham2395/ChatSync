import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getOrCreate = mutation({
    args: { participantId: v.id("users") },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");

        const currentUser = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
            .unique();

        if (!currentUser) throw new Error("User not found");

        // Check if 1:1 conversation already exists
        const allConversations = await ctx.db.query("conversations").collect();
        const existingConversation = allConversations.find(
            (conv) =>
                !conv.isGroup &&
                conv.participantIds.length === 2 &&
                conv.participantIds.includes(currentUser._id) &&
                conv.participantIds.includes(args.participantId)
        );

        if (existingConversation) {
            return existingConversation._id;
        }

        // Create new conversation
        const conversationId = await ctx.db.insert("conversations", {
            isGroup: false,
            participantIds: [currentUser._id, args.participantId],
            lastMessageTime: Date.now(),
        });

        // Create conversation members
        await ctx.db.insert("conversationMembers", {
            conversationId,
            userId: currentUser._id,
            lastReadTime: Date.now(),
        });

        await ctx.db.insert("conversationMembers", {
            conversationId,
            userId: args.participantId,
            lastReadTime: 0,
        });

        return conversationId;
    },
});

export const list = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return [];

        const currentUser = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
            .unique();

        if (!currentUser) return [];

        // Get all conversation memberships for this user
        const memberships = await ctx.db
            .query("conversationMembers")
            .withIndex("by_user", (q) => q.eq("userId", currentUser._id))
            .collect();

        const conversations = await Promise.all(
            memberships.map(async (membership) => {
                const conversation = await ctx.db.get(membership.conversationId);
                if (!conversation) return null;

                // Get last message
                const messages = await ctx.db
                    .query("messages")
                    .withIndex("by_conversation", (q) =>
                        q.eq("conversationId", conversation._id)
                    )
                    .order("desc")
                    .take(1);

                const lastMessage = messages[0] || null;

                // Get unread count
                const allMessages = await ctx.db
                    .query("messages")
                    .withIndex("by_conversation", (q) =>
                        q.eq("conversationId", conversation._id)
                    )
                    .collect();

                const unreadCount = allMessages.filter(
                    (msg) =>
                        msg._creationTime > membership.lastReadTime &&
                        msg.senderId !== currentUser._id
                ).length;

                // Get other participants
                const otherParticipants = await Promise.all(
                    conversation.participantIds
                        .filter((id) => id !== currentUser._id)
                        .map((id) => ctx.db.get(id))
                );

                // Get last message sender name
                let lastMessageSenderName = "";
                if (lastMessage) {
                    const sender = await ctx.db.get(lastMessage.senderId);
                    lastMessageSenderName = sender?.name ?? "Unknown";
                }

                return {
                    ...conversation,
                    lastMessage: lastMessage
                        ? {
                            body: lastMessage.isDeleted
                                ? "This message was deleted"
                                : lastMessage.body,
                            time: lastMessage._creationTime,
                            senderName: lastMessageSenderName,
                            senderId: lastMessage.senderId,
                        }
                        : null,
                    unreadCount,
                    otherParticipants: otherParticipants.filter(Boolean),
                };
            })
        );

        return conversations
            .filter(Boolean)
            .sort(
                (a, b) =>
                    (b!.lastMessage?.time ?? b!._creationTime) -
                    (a!.lastMessage?.time ?? a!._creationTime)
            );
    },
});

export const get = query({
    args: { id: v.id("conversations") },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return null;

        const currentUser = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
            .unique();

        if (!currentUser) return null;

        const conversation = await ctx.db.get(args.id);
        if (!conversation) return null;

        const otherParticipants = await Promise.all(
            conversation.participantIds
                .filter((id) => id !== currentUser._id)
                .map((id) => ctx.db.get(id))
        );

        const allParticipants = await Promise.all(
            conversation.participantIds.map((id) => ctx.db.get(id))
        );

        return {
            ...conversation,
            otherParticipants: otherParticipants.filter(Boolean),
            allParticipants: allParticipants.filter(Boolean),
        };
    },
});

export const markRead = mutation({
    args: { conversationId: v.id("conversations") },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return;

        const currentUser = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
            .unique();

        if (!currentUser) return;

        const membership = await ctx.db
            .query("conversationMembers")
            .withIndex("by_user_conversation", (q) =>
                q.eq("userId", currentUser._id).eq("conversationId", args.conversationId)
            )
            .unique();

        if (membership) {
            await ctx.db.patch(membership._id, {
                lastReadTime: Date.now(),
            });
        }
    },
});

export const createGroup = mutation({
    args: {
        name: v.string(),
        participantIds: v.array(v.id("users")),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");

        const currentUser = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
            .unique();

        if (!currentUser) throw new Error("User not found");

        const allParticipants = [currentUser._id, ...args.participantIds];

        const conversationId = await ctx.db.insert("conversations", {
            isGroup: true,
            name: args.name,
            participantIds: allParticipants,
            lastMessageTime: Date.now(),
        });

        // Create membership for all participants
        for (const userId of allParticipants) {
            await ctx.db.insert("conversationMembers", {
                conversationId,
                userId,
                lastReadTime: userId === currentUser._id ? Date.now() : 0,
            });
        }

        return conversationId;
    },
});
