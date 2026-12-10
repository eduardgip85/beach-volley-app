import { BarChart3, CalendarDays, Compass, History, Lightbulb, Mail, MapPin, Plus, Trophy, User, Users, Volleyball } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";

const steps = [
  { key: "welcome", icon: Volleyball, path: null },
  { key: "events", icon: Compass, path: "/events" },
  { key: "create", icon: Plus, path: "/events/create" },
  { key: "map", icon: MapPin, path: "/map" },
  { key: "calendar", icon: CalendarDays, path: "/calendar" },
  { key: "community", icon: Users, path: "/friends" },
  { key: "ranking", icon: Trophy, path: "/ranking" },
  { key: "profileCard", icon: User, path: "/profile" },
  { key: "profileStats", icon: BarChart3, path: "/profile" },
  { key: "profileActivity", icon: History, path: "/profile" },
  { key: "profileHistory", icon: Trophy, path: "/profile" },
  { key: "profileInvitations", icon: Mail, path: "/profile" },
  { key: "ideas", icon: Lightbulb, path: "/feature-requests" },
] as const;

function TourSpotlight({ target }: { target: string }) {
  const [rect, setRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  useEffect(() => {
    let element: HTMLElement | null = null;
    let frame = 0;
    const resize = new ResizeObserver(schedule);

    function measure() {
      const detail = document.querySelector<HTMLElement>(`[data-tour-detail="${target}"]`);
      const next = (detail?.getClientRects().length ? detail : null)
        ?? document.querySelector<HTMLElement>(`[data-tour-target="${target}"]`);
      if (next !== element) {
        resize.disconnect();
        element = next;
        if (element) {
          resize.observe(element);
          const bounds = element.getBoundingClientRect();
          if (bounds.top < 72 || bounds.top > window.innerHeight * 0.6) {
            element.scrollIntoView({ block: "start" });
          }
        }
      }

      const bounds = element?.getBoundingClientRect();
      const top = Math.max(0, (bounds?.top ?? 0) - 4);
      const left = Math.max(0, (bounds?.left ?? 0) - 4);
      const bottom = Math.min(window.innerHeight, (bounds?.bottom ?? 0) + 4);
      const right = Math.min(window.innerWidth, (bounds?.right ?? 0) + 4);
      setRect(bounds && bottom > top && right > left
        ? { top, left, width: right - left, height: bottom - top }
        : null);
    }

    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }

    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
    };
  }, [target]);

  if (!rect) return null;
  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-[1550] rounded-xl border-2 border-blue-500 shadow-[0_0_0_150vmax_rgba(9,39,51,0.42)]"
      style={rect}
    />,
    document.body
  );
}

export function WelcomeTour({ profileId }: { profileId: string }) {
  const { t } = useTranslation();
  const storageKey = `sandset:welcome-tour:v1:${profileId}`;
  const [finished, setFinished] = useState(() => {
    try {
      return localStorage.getItem(storageKey) === "seen";
    } catch {
      return false;
    }
  });
  const [index, setIndex] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname + location.search + location.hash;
  const startPath = useRef(currentPath);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { key, icon: Icon } = steps[index];
  const isLast = index === steps.length - 1;

  useEffect(() => {
    titleRef.current?.focus();
  }, [finished, index]);

  function goToStep(nextIndex: number) {
    setIndex(nextIndex);
    const nextPath = steps[nextIndex].path ?? startPath.current;
    if (nextPath !== currentPath) void navigate(nextPath, { replace: index !== 0 || nextIndex === 0 });
  }

  function dismiss() {
    try {
      localStorage.setItem(storageKey, "seen");
    } catch {
      // The tour can still be dismissed when browser storage is unavailable.
    }
    setFinished(true);
    if (index > 0 && currentPath !== startPath.current) {
      void navigate(startPath.current, { replace: true });
    }
  }

  if (finished) return null;

  return (
    <>
    {key !== "welcome" && <TourSpotlight key={key} target={key} />}
    <section
      aria-labelledby="welcome-tour-title"
      className="fixed inset-x-2 bottom-[calc(4.25rem+var(--safe-area-bottom))] z-[1700] ml-auto max-h-[45dvh] max-w-sm overflow-y-auto rounded-2xl border border-blue-100 bg-white shadow-xl sm:right-5 lg:bottom-5"
    >
      <div className="sandset-dark-surface rounded-t-2xl px-3 py-2 text-white sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-court text-blue-950">
            <Icon size={19} aria-hidden="true" />
          </span>
          <button type="button" onClick={dismiss} className="min-h-11 rounded-xl px-3 text-sm font-bold text-white hover:bg-white/10">
            {t("welcomeTour.skip")}
          </button>
        </div>
        <p className="mt-1 text-xs font-semibold text-blue-200">
          {t("welcomeTour.progress", { current: index + 1, total: steps.length })}
        </p>
        <h2 ref={titleRef} tabIndex={-1} id="welcome-tour-title" className="text-base font-black outline-none sm:text-xl">
          {t(`welcomeTour.steps.${key}.title`)}
        </h2>
      </div>

      <div className="px-3 py-2 sm:px-5">
        <p id="welcome-tour-body" className="text-sm leading-5 text-slate-700">
          {t(`welcomeTour.steps.${key}.body`)}
        </p>
        <div className="mt-2 flex gap-1" aria-hidden="true">
          {steps.map((step, position) => (
            <span key={step.key} className={`h-1.5 flex-1 rounded-full ${position <= index ? "bg-blue-600" : "bg-blue-100"}`} />
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <button type="button" disabled={index === 0} onClick={() => goToStep(index - 1)} className="min-h-11 rounded-xl border border-slate-200 px-2 text-sm font-bold disabled:opacity-40">
            {t("welcomeTour.back")}
          </button>
          <button type="button" onClick={isLast ? dismiss : () => goToStep(index + 1)} className="min-h-11 rounded-xl bg-blue-700 px-2 text-sm font-bold text-white hover:bg-blue-800">
            {t(isLast ? "welcomeTour.finish" : "welcomeTour.next")}
          </button>
        </div>
      </div>
    </section>
    </>
  );
}
