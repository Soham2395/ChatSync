"use client";

import { SignedIn, SignedOut } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useState, createContext, useContext } from "react";
import { useStoreUserEffect, useOnlineStatus } from "@/hooks/useUserHooks";

type MobileViewContextType = {
    showSidebar: boolean;
    setShowSidebar: (show: boolean) => void;
};

export const MobileViewContext = createContext<MobileViewContextType>({
    showSidebar: true,
    setShowSidebar: () => { },
});

export function useMobileView() {
    return useContext(MobileViewContext);
}

export default function ChatLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <>
            <SignedIn>
                <ChatShell>{children}</ChatShell>
            </SignedIn>

            <SignedOut>
                <RedirectToHome />
            </SignedOut>
        </>
    );
}

function RedirectToHome() {
    const router = useRouter();
    useEffect(() => {
        router.push("/");
    }, [router]);
    return null;
}

function ChatShell({ children }: { children: React.ReactNode }) {
    useStoreUserEffect();
    useOnlineStatus();
    const [showSidebar, setShowSidebar] = useState(true);

    return (
        <MobileViewContext.Provider value={{ showSidebar, setShowSidebar }}>
            <div className="flex h-screen bg-background">{children}</div>
        </MobileViewContext.Provider>
    );
}
