import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const send = mutation({
    args: {
        conversationId: v.id("conversations"),
        body: v.string(),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");

        const currentUser = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
            .unique();

        if (!currentUser) throw new Error("User not found");

        const messageId = await ctx.db.insert("messages", {
            conversationId: args.conversationId,
            senderId: currentUser._id,
            body: args.body,
            isDeleted: false,
            reactions: [],
        });

        // Update conversation last message time
        await ctx.db.patch(args.conversationId, {
            lastMessageTime: Date.now(),
        });

        // Clear typing indicator
        const typingIndicator = await ctx.db
            .query("typingIndicators")
            .withIndex("by_user_conversation", (q) =>
                q.eq("userId", currentUser._id).eq("conversationId", args.conversationId)
            )
            .unique();

        if (typingIndicator) {
            await ctx.db.delete(typingIndicator._id);
        }

        // Update sender's read time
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

        return messageId;
    },
});

export const list = query({
    args: { conversationId: v.id("conversations") },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return [];

        const messages = await ctx.db
            .query("messages")
            .withIndex("by_conversation", (q) =>
                q.eq("conversationId", args.conversationId)
            )
            .collect();

        return await Promise.all(
            messages.map(async (message) => {
                const sender = await ctx.db.get(message.senderId);
                return {
                    ...message,
                    senderName: sender?.name ?? "Unknown",
                    senderImage: sender?.imageUrl ?? "",
                };
            })
        );
    },
});

export const remove = mutation({
    args: { messageId: v.id("messages") },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");

        const currentUser = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
            .unique();

        if (!currentUser) throw new Error("User not found");

        const message = await ctx.db.get(args.messageId);
        if (!message) throw new Error("Message not found");

        if (message.senderId !== currentUser._id) {
            throw new Error("Cannot delete another user's message");
        }

        await ctx.db.patch(args.messageId, {
            isDeleted: true,
        });
    },
});

export const react = mutation({
    args: {
        messageId: v.id("messages"),
        emoji: v.string(),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");

        const currentUser = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
            .unique();

        if (!currentUser) throw new Error("User not found");

        const message = await ctx.db.get(args.messageId);
        if (!message) throw new Error("Message not found");

        const reactions = message.reactions ?? [];
        const existingIndex = reactions.findIndex(
            (r) => r.emoji === args.emoji && r.userId === currentUser._id
        );

        if (existingIndex !== -1) {
            // Remove reaction
            reactions.splice(existingIndex, 1);
        } else {
            // Add reaction
            reactions.push({ emoji: args.emoji, userId: currentUser._id });
        }

        await ctx.db.patch(args.messageId, { reactions });
    },
});
