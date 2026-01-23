"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface SettingsContextType {
    showClipboardNotifications: boolean;
    setShowClipboardNotifications: (show: boolean) => void;
    ticketToTextMode: boolean;
    setTicketToTextMode: (enabled: boolean) => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
    const [showClipboardNotifications, setShowClipboardNotifications] = useState(true);
    const [ticketToTextMode, setTicketToTextMode] = useState(false);

    // Initialize from localStorage
    useEffect(() => {
        const storedClipboard = localStorage.getItem("matrix_clipboard_notifications");
        if (storedClipboard !== null) {
            setShowClipboardNotifications(storedClipboard === "true");
        }

        const storedTextMode = localStorage.getItem("matrix_ticket_to_text");
        if (storedTextMode !== null) {
            setTicketToTextMode(storedTextMode === "true");
        }
    }, []);

    // Persist updates
    const updateClipboardSetting = (value: boolean) => {
        setShowClipboardNotifications(value);
        localStorage.setItem("matrix_clipboard_notifications", String(value));
    };

    const updateTextModeSetting = (value: boolean) => {
        setTicketToTextMode(value);
        localStorage.setItem("matrix_ticket_to_text", String(value));
    };

    return (
        <SettingsContext.Provider
            value={{
                showClipboardNotifications,
                setShowClipboardNotifications: updateClipboardSetting,
                ticketToTextMode,
                setTicketToTextMode: updateTextModeSetting,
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
