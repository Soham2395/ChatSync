"use client";

import { Sidebar } from "@/components/chat/Sidebar";
import { useMobileView } from "./layout";
import { MessageCircle } from "lucide-react";

export default function ChatPage() {
    const { showSidebar } = useMobileView();

    return (
        <>
            <Sidebar />
            {/* Default empty state — visible on desktop, or on mobile when sidebar is hidden */}
            <div
                className={`flex-1 flex-col items-center justify-center bg-background ${showSidebar ? "hidden md:flex" : "flex"
                    }`}
            >
                <div className="flex flex-col items-center gap-4 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500/10 to-rose-600/10">
                        <MessageCircle className="h-8 w-8 text-orange-500" />
                    </div>
                    <div>
                        <h2 className="text-xl font-semibold">Welcome to ChatSync</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Select a conversation or search for a user to start chatting
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
