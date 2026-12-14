"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";

const DAY = 86_400; // seconds; UTC days start on a multiple of this
const now = () => Math.floor(Date.now() / 1000);

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 1000);
  return () => clearInterval(timer);
}

/** Time left until voting closes at midnight UTC. Loads the new battle when it does. */
export function Countdown() {
  const router = useRouter();
  const seconds = useSyncExternalStore(subscribe, now, () => null);
  const day = seconds === null ? null : Math.floor(seconds / DAY);

  const shownDay = useRef<number | null>(null);

  useEffect(() => {
    if (shownDay.current !== null && day !== shownDay.current) router.refresh();
    shownDay.current = day;
  }, [day, router]);

  const left = seconds === null ? null : DAY - (seconds % DAY);
  const part = (value: number) => String(Math.floor(value)).padStart(2, "0");
  return (
    <span role="timer" className="tabular-nums">
      {left !== null && left <= 3600 ? "Final hour! " : "Voting closes in "}
      {left === null ? "--:--:--" : `${part(left / 3600)}:${part((left % 3600) / 60)}:${part(left % 60)}`}
    </span>
  );
}
