import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const set = mutation({
    args: { conversationId: v.id("conversations") },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return;

        const currentUser = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
            .unique();

        if (!currentUser) return;

        const existing = await ctx.db
            .query("typingIndicators")
            .withIndex("by_user_conversation", (q) =>
                q.eq("userId", currentUser._id).eq("conversationId", args.conversationId)
            )
            .unique();

        const expiresAt = Date.now() + 3000; // 3 seconds TTL

        if (existing) {
            await ctx.db.patch(existing._id, { expiresAt });
        } else {
            await ctx.db.insert("typingIndicators", {
                conversationId: args.conversationId,
                userId: currentUser._id,
                expiresAt,
            });
        }
    },
});

export const clear = mutation({
    args: { conversationId: v.id("conversations") },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return;

        const currentUser = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
            .unique();

        if (!currentUser) return;

        const existing = await ctx.db
            .query("typingIndicators")
            .withIndex("by_user_conversation", (q) =>
                q.eq("userId", currentUser._id).eq("conversationId", args.conversationId)
            )
            .unique();

        if (existing) {
            await ctx.db.delete(existing._id);
        }
    },
});

export const get = query({
    args: { conversationId: v.id("conversations") },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return [];

        const currentUser = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
            .unique();

        if (!currentUser) return [];

        const indicators = await ctx.db
            .query("typingIndicators")
            .withIndex("by_conversation", (q) =>
                q.eq("conversationId", args.conversationId)
            )
            .collect();

        const now = Date.now();
        const activeIndicators = indicators.filter(
            (i) => i.userId !== currentUser._id && i.expiresAt > now
        );

        return await Promise.all(
            activeIndicators.map(async (indicator) => {
                const user = await ctx.db.get(indicator.userId);
                return {
                    userId: indicator.userId,
                    name: user?.name ?? "Someone",
                };
            })
        );
    },
});
