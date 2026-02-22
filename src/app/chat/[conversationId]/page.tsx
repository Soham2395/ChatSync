"use client";

import { useParams } from "next/navigation";
import { Sidebar } from "@/components/chat/Sidebar";
import { ChatView } from "@/components/chat/ChatView";
import { useMobileView } from "../layout";
import { Id } from "../../../../convex/_generated/dataModel";

export default function ConversationPage() {
    const params = useParams();
    const conversationId = params.conversationId as string;
    const { showSidebar } = useMobileView();

    return (
        <>
            <div
                className={`${showSidebar ? "flex" : "hidden"} md:flex`}
            >
                <Sidebar />
            </div>
            <div
                className={`flex-1 ${showSidebar ? "hidden md:flex" : "flex"}`}
            >
                <ChatView
                    conversationId={conversationId as Id<"conversations">}
                />
            </div>
        </>
    );
}
