"use client";

import { useEffect, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";

export function useStoreUserEffect() {
    const { user, isLoaded } = useUser();
    const storeUser = useMutation(api.users.store);
    const hasStored = useRef(false);

    useEffect(() => {
        if (!isLoaded || !user || hasStored.current) return;

        storeUser().then(() => {
            hasStored.current = true;
        });
    }, [isLoaded, user, storeUser]);
}

export function useOnlineStatus() {
    const setOnline = useMutation(api.users.setOnline);
    const setOffline = useMutation(api.users.setOffline);
    const { user, isLoaded } = useUser();

    useEffect(() => {
        if (!isLoaded || !user) return;

        // Set online when component mounts
        setOnline();

        const handleBeforeUnload = () => {
            // Use sendBeacon for reliable offline signal
            setOffline();
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === "hidden") {
                setOffline();
            } else {
                setOnline();
            }
        };

        window.addEventListener("beforeunload", handleBeforeUnload);
        document.addEventListener("visibilitychange", handleVisibilityChange);

        return () => {
            window.removeEventListener("beforeunload", handleBeforeUnload);
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            setOffline();
        };
    }, [isLoaded, user, setOnline, setOffline]);
}
