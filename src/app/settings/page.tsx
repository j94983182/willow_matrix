"use client";

import { useSettings } from "@/contexts/settings-context";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export default function SettingsPage() {
  const { showClipboardNotifications, setShowClipboardNotifications } = useSettings();

  return (
    <div className="space-y-8 max-w-2xl">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your application preferences and configuration.</p>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between space-x-2 border p-4 rounded-xl bg-card">
          <div className="space-y-0.5">
            <Label htmlFor="clipboard-notifications" className="text-base font-semibold">
              Clipboard Notifications
            </Label>
            <p className="text-sm text-muted-foreground">
              Show a popup confirmation when copying or pasting text.
            </p>
          </div>
          <Switch
            id="clipboard-notifications"
            checked={showClipboardNotifications}
            onCheckedChange={setShowClipboardNotifications}
            className="data-[state=checked]:bg-emerald-500"
          />
        </div>
      </div>
    </div>
  );
}
