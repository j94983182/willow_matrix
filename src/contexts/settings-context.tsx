"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface SettingsContextType {
    showClipboardNotifications: boolean;
    setShowClipboardNotifications: (show: boolean) => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
    const [showClipboardNotifications, setShowClipboardNotifications] = useState(true);

    // Initialize from localStorage
    useEffect(() => {
        const stored = localStorage.getItem("matrix_clipboard_notifications");
        if (stored !== null) {
            setShowClipboardNotifications(stored === "true");
        }
    }, []);

    // Persist updates
    const updateSetting = (value: boolean) => {
        setShowClipboardNotifications(value);
        localStorage.setItem("matrix_clipboard_notifications", String(value));
    };

    return (
        <SettingsContext.Provider
            value={{
                showClipboardNotifications,
                setShowClipboardNotifications: updateSetting,
            }}
        >
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    const context = useContext(SettingsContext);
    if (context === undefined) {
        throw new Error("useSettings must be used within a SettingsProvider");
    }
    return context;
}
