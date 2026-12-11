import { useState } from "react";
import { useTranslation } from "react-i18next";
import { blockPlayer } from "./moderation.service";

export function PlayerBlockButton({ playerId, onBlocked }: {
    playerId: string;
    onBlocked?: (playerId: string) => void;
}) {
    const { t } = useTranslation();
    const [status, setStatus] = useState<"idle" | "working" | "blocked" | "error">("idle");

    async function handleBlock() {
        if (!window.confirm(t("moderation.confirmBlock"))) return;
        setStatus("working");
        try {
            await blockPlayer(playerId);
            setStatus("blocked");
            onBlocked?.(playerId);
        } catch {
            setStatus("error");
        }
    }

    return (
        <div>
            <button type="button" onClick={handleBlock} disabled={status === "working" || status === "blocked"}
                className="min-h-11 rounded-xl px-2 text-sm font-bold text-rose-800 hover:bg-rose-50 disabled:opacity-60">
                {t(status === "blocked" ? "moderation.blocked" : "moderation.block")}
            </button>
            {status === "error" && <p role="alert" className="text-sm text-rose-800">{t("moderation.error")}</p>}
        </div>
    );
}
