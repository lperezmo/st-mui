import { useEffect, useRef } from "react";

/** The app has settled once it has not run for this long. */
export const SETTLED_MS = 400;
/** Without Streamlit's run state: once nothing has changed for this long. */
export const FALLBACK_MS = 3000;
/** Times a value may be sent before the loop stops on the value to keep. */
const REPEATS = 3;
/** The same when the loop does not come back to the value to keep. */
const REPEATS_ANYWHERE = 6;
const REMEMBERED = 60;

/**
 * Stops the endless rerun of an app that feeds a component's output back into
 * its input one run late: each change is sent to Python, which reruns the app,
 * which passes the value from before, and so on.
 *
 * In a loop, every change arrives in the run that the last one started. If
 * the app has settled in between, something else made the change: a click, a
 * timer. So only values that repeat without the app settling are a loop, and
 * a click starts the count again, for apps that are never idle.
 */
export function createLoopGuard<T>(
  equal: (left: T, right: T) => boolean,
  onStop: () => void,
  now: () => number = () => performance.now(),
) {
  // The values since the app last settled, and how often each was sent.
  let seen: { value: T; times: number }[] = [];
  let keep: T;
  let stopped = false;
  let settled = true;
  // A value was sent and the run it starts has not begun.
  let awaiting = false;
  let lastEvent = -Infinity;
  // When the last run ended, null during one, undefined when not known.
  let idleSince: number | null | undefined;

  const find = (value: T) => seen.find((entry) => equal(entry.value, value));
  const checkSettled = () => {
    if (idleSince === null) return;
    const [from, wait] =
      idleSince === undefined
        ? [lastEvent, FALLBACK_MS]
        : [Math.max(idleSince, lastEvent), SETTLED_MS];
    if (now() - from >= wait) settled = true;
  };
  /** Starts counting again, to stop on `value`. */
  const restart = (held: T, value: T) => {
    if (settled) seen = [];
    if (!find(held)) seen.push({ value: held, times: 0 });
    for (const entry of seen) entry.times = 0;
    keep = value;
    stopped = false;
    settled = false;
  };

  return {
    /** Streamlit started or finished running the app. */
    running(isRunning: boolean) {
      if (isRunning) {
        // The wait for a run we asked for is the connection, not a rest.
        if (!awaiting) checkSettled();
        awaiting = false;
        idleSince = null;
      } else {
        idleSince = now();
      }
    },
    /** The user clicked, or pressed Enter, anywhere on the page. */
    clicked() {
      if (stopped) settled = true;
      for (const entry of seen) entry.times = 0;
    },
    /** The user changed `held` to `value` in the component itself. */
    picked(held: T, value: T) {
      checkSettled();
      restart(held, value);
      lastEvent = now();
      awaiting = true;
    },
    /** Whether to take over `next` from the app and send it to Python. */
    allow(held: T, next: T): boolean {
      checkSettled();
      // A value that was not part of the loop is a new change by the app.
      if (settled || !find(next)) restart(held, next);
      lastEvent = now();
      if (stopped) return false;
      let entry = find(next);
      if (!entry) {
        entry = { value: next, times: 0 };
        seen = [...seen, entry].slice(-REMEMBERED);
      }
      if (entry.times >= (equal(held, keep) ? REPEATS : REPEATS_ANYWHERE)) {
        stopped = true;
        onStop();
        return false;
      }
      entry.times += 1;
      awaiting = true;
      return true;
    },
  };
}

/** One guard per value. `equal` must not change between renders. */
export function useLoopGuard<T>(
  name: string,
  equal: (left: T, right: T) => boolean,
) {
  const ref = useRef<ReturnType<typeof createLoopGuard<T>> | null>(null);
  ref.current ??= createLoopGuard<T>(equal, () =>
    console.warn(
      `st-mui: ${name} kept switching between the same values, which can ` +
        "rerun the app without end, so the last change from the app was " +
        "ignored. This happens when the component's return value is passed " +
        "back to it one run late.",
    ),
  );
  const guard = ref.current;
  useEffect(() => {
    // A click also comes from a keyboard or a screen reader, not from typing.
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Enter" && !event.repeat) guard.clicked();
    };
    document.addEventListener("click", guard.clicked, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("click", guard.clicked, true);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [guard]);
  useEffect(() => {
    // Streamlit 1.51 to 1.69 at least mark the app element this way.
    const attribute = "data-test-script-state";
    const app = document.querySelector(`[${attribute}]`);
    if (!app) return;
    const update = () =>
      guard.running(app.getAttribute(attribute) !== "notRunning");
    update();
    const observer = new MutationObserver(update);
    observer.observe(app, { attributes: true, attributeFilter: [attribute] });
    return () => observer.disconnect();
  }, [guard]);
  return guard;
}
