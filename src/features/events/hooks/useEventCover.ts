import { useEffect, useState } from "react";
import { useAuth } from "../../auth/context/AuthContext";
import { getSignedEventCover, getUploadedCoverPath } from "../services/eventCover.service";

export function useEventCover(reference: string | null | undefined, fallback: string) {
    const path = getUploadedCoverPath(reference);
    const { session } = useAuth();
    const userId = session?.user.id;
    const [image, setImage] = useState<{ path: string; userId?: string; url: string } | null>(null);

    useEffect(() => {
        if (!path) return;
        let active = true;
        void getSignedEventCover(path).then((url) => {
            if (active && url) setImage({ path, userId, url });
        }).catch(() => undefined);
        return () => { active = false; };
    }, [path, userId]);

    return path && image?.path === path && image.userId === userId ? image.url : fallback;
}
