/**
 * Shared renderer utilities for creating v2 component renderers with React.
 *
 * With isolate_styles=False, the component renders directly in the DOM (no
 * Shadow DOM). Emotion styles inject into document.head and MUI popovers
 * portal to document.body — both work correctly in this mode.
 */
import type {
  FrontendRenderer,
  FrontendRendererArgs,
} from "@streamlit/component-v2-lib";
import { StrictMode, type FC } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ThemeProvider } from "@mui/material/styles";
import ScopedCssBaseline from "@mui/material/ScopedCssBaseline";
import { CacheProvider } from "@emotion/react";
import createCache, { type EmotionCache } from "@emotion/cache";
import { SetValue } from "./setValue";
import { getStreamlitMuiTheme } from "./theme";

const reactRoots: WeakMap<FrontendRendererArgs["parentElement"], Root> =
  new WeakMap();

const emotionCaches: WeakMap<
  FrontendRendererArgs["parentElement"],
  EmotionCache
> = new WeakMap();

/**
 * Creates a FrontendRenderer that wraps a React component with MUI ThemeProvider.
 * Handles root management, Emotion cache scoping, theme injection, and cleanup.
 */
export function createMuiRenderer<
  TState extends Record<string, unknown>,
  TData extends Record<string, unknown>,
>(
  Component: FC<{
    data: TData;
    setStateValue: FrontendRendererArgs<TState, TData>["setStateValue"];
    setTriggerValue: FrontendRendererArgs<TState, TData>["setTriggerValue"];
  }>,
  options?: { emotionKey?: string },
): FrontendRenderer<TState, TData> {
  // Namespaced per component so independent Vite bundles don't share the
  // same Emotion prefix ("st-mui") and collide in document.head.
  const emotionKey =
    (options?.emotionKey ?? "st-mui")
      .toLowerCase()
      .replace(/[^a-z-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "st-mui";
  return (args) => {
    const { data, parentElement, setStateValue, setTriggerValue } = args;

    const rootElement = parentElement.querySelector(".react-root");
    if (!rootElement) {
      throw new Error(
        "React root element (.react-root) not found: ensure the Python " +
          'component html template contains <div class="react-root"></div>',
      );
    }
    if (data === null || data === undefined) {
      throw new Error("st-mui component received empty data payload");
    }

    let reactRoot = reactRoots.get(parentElement);
    if (!reactRoot) {
      reactRoot = createRoot(rootElement);
      reactRoots.set(parentElement, reactRoot);
    }

    // Emotion cache scoped per container with a component-namespaced key so
    // MUI class names don't collide with Streamlit's own styles or with
    // other st-mui bundles on the same page.
    let emotionCache = emotionCaches.get(parentElement);
    if (!emotionCache) {
      emotionCache = createCache({
        key: emotionKey,
        prepend: true,
      });
      emotionCaches.set(parentElement, emotionCache);
    }

    // Streamlit declares its --st-* custom properties on the element
    // container, not on :root, so the theme must be read from inside the app
    // subtree. getRootNode().host covers the shadow-root case if isolation
    // is ever enabled; otherwise use the container itself.
    const rootNode = parentElement.getRootNode?.() as ShadowRoot | null;
    const themeHost =
      (rootNode && (rootNode as ShadowRoot).host) ??
      (parentElement as unknown as Element);
    const theme = getStreamlitMuiTheme(themeHost);

    reactRoot.render(
      <StrictMode>
        <CacheProvider value={emotionCache}>
          <ThemeProvider theme={theme}>
            <ScopedCssBaseline enableColorScheme>
              <SetValue data={data} setStateValue={setStateValue}>
                {(shownData, sendStateValue) => (
                  <Component
                    data={shownData}
                    setStateValue={sendStateValue}
                    setTriggerValue={setTriggerValue}
                  />
                )}
              </SetValue>
            </ScopedCssBaseline>
          </ThemeProvider>
        </CacheProvider>
      </StrictMode>,
    );

    return () => {
      const root = reactRoots.get(parentElement);
      if (root) {
        root.unmount();
        reactRoots.delete(parentElement);
      }
      // Drop the cache reference so a future mount creates a fresh one. The
      // injected <style> tags are intentionally left in document.head: other
      // mounted instances share the same key/prefix and still need them.
      emotionCaches.delete(parentElement);
    };
  };
}
