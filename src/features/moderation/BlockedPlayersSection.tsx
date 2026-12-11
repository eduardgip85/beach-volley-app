import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getBlockedPlayers, unblockPlayer } from "./moderation.service";

export function BlockedPlayersSection() {
    const { t } = useTranslation();
    const [players, setPlayers] = useState<Awaited<ReturnType<typeof getBlockedPlayers>> | null>(null);
    const [pending, setPending] = useState<string | null>(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        let active = true;
        void getBlockedPlayers()
            .then((result) => { if (active) setPlayers(result); })
            .catch(() => { if (active) setError(true); });
        return () => { active = false; };
    }, []);

    async function unblock(id: string) {
        setPending(id);
        setError(false);
        try {
            await unblockPlayer(id);
            setPlayers((current) => current?.filter((player) => player.id !== id) ?? null);
        } catch {
            setError(true);
        } finally {
            setPending(null);
        }
    }

    return (
        <div className="space-y-2">
            {error && <p role="alert" className="text-sm text-rose-800">{t("moderation.error")}</p>}
            {!players && !error && <p role="status">{t("common.loading")}</p>}
            {players?.length === 0 && <p className="text-sm text-slate-600">{t("moderation.noBlocked")}</p>}
            {players?.map((player) => (
                <div key={player.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-2">
                    <span className="break-all text-sm font-semibold">{player.name || t("moderation.unknownPlayer")}</span>
                    <button type="button" disabled={pending !== null} onClick={() => void unblock(player.id)}
                        className="min-h-11 rounded-xl bg-white px-3 text-sm font-bold text-blue-800 disabled:opacity-50">
                        {t("moderation.unblock")}
                    </button>
                </div>
            ))}
        </div>
    );
}
