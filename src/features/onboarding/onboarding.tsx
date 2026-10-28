// First-run intro: 4 scroll-snap slides with dots, Skip and Get started.
"use client";

import { Award, Coffee, Leaf, Radar } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { completeOnboardingAction } from "./actions";

const SLIDES = [
  {
    icon: Coffee,
    title: "Build it like a barista",
    body: "Five steps, in real barista order: pick a base, pull your shots, pour the milk, add syrups, then layer foam and toppings.",
  },
  {
    icon: Radar,
    title: "See it as you pour",
    body: "Live price with VAT, calories, sugar and caffeine, plus a taste radar for boldness, sweetness, creaminess and spice.",
  },
  {
    icon: Award,
    title: "Level up as you sip",
    body: "Earn EXP and Coffee Beans with every order, spend Beans on the next one, and unlock badges like Keto King and The Mad Chemist.",
  },
  {
    icon: Leaf,
    title: "Autumn is on the menu",
    body: "Pumpkin Spice syrup, cinnamon and nutmeg are in season. Reach Level 3 for Maple Drizzle and Level 7 for Pumpkin Cream Foam.",
  },
];

/** Reads ?intro=1 (Replay intro) and remounts the carousel so it starts fresh. */
export function OnboardingGate({ needed }: { needed: boolean }) {
  const params = useSearchParams();
  const replay = params.get("intro") === "1";
  return <Onboarding key={replay ? "replay" : "first"} needed={needed} replay={replay} />;
}

function Onboarding({ needed, replay }: { needed: boolean; replay: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(needed || replay);
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) track.current?.focus();
  }, [open]);

  if (!open) return null;

  function goTo(i: number) {
    const el = track.current;
    if (!el) return;
    const next = Math.max(0, Math.min(SLIDES.length - 1, i));
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    setIndex(next);
  }

  function finish() {
    setOpen(false);
    if (needed) void completeOnboardingAction();
    if (replay) router.replace(pathname, { scroll: false });
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === "ArrowRight") goTo(index + 1);
    if (e.key === "ArrowLeft") goTo(index - 1);
    if (e.key === "Escape") finish();
  }

  const last = index === SLIDES.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to CoffeeMate"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-6"
    >
      <div className="glass flex w-full max-w-md flex-col overflow-hidden rounded-t-3xl border pb-[env(safe-area-inset-bottom)] sm:rounded-3xl">
        <div className="flex justify-end p-2">
          <Button variant="ghost" className="h-11" onClick={finish}>
            Skip
          </Button>
        </div>
        <div
          ref={track}
          tabIndex={0}
          onKeyDown={onKey}
          onScroll={(e) => {
            const el = e.currentTarget;
            setIndex(Math.round(el.scrollLeft / el.clientWidth));
          }}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto outline-none"
          aria-roledescription="carousel"
        >
          {SLIDES.map(({ icon: Icon, title, body }, i) => (
            <section
              key={title}
              className="flex w-full shrink-0 snap-center flex-col items-center gap-4 px-8 pt-2 pb-6 text-center"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${SLIDES.length}`}
              aria-hidden={i !== index}
            >
              <span className="flex size-20 items-center justify-center rounded-3xl bg-primary text-primary-foreground">
                <Icon className="size-10" aria-hidden />
              </span>
              <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
              <p className="text-muted-foreground">{body}</p>
            </section>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3 px-6 pb-6">
          <div className="flex gap-1.5" role="tablist" aria-label="Slides">
            {SLIDES.map((s, i) => (
              <button
                key={s.title}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Slide ${i + 1}`}
                onClick={() => goTo(i)}
                className="flex size-6 items-center justify-center"
              >
                <span
                  className={cn(
                    "h-2 rounded-full transition-all",
                    i === index ? "w-6 bg-brand" : "w-2 bg-muted-foreground/40",
                  )}
                />
              </button>
            ))}
          </div>
          <Button size="lg" className="h-12" onClick={() => (last ? finish() : goTo(index + 1))}>
            {last ? "Get started" : "Next"}
          </Button>
        </div>
      </div>
    </div>
  );
}
