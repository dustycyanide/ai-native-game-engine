import { mkdir } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { RandomSeed } from "../engine";
import type { ArenaDebugSnapshot } from "../engine/gameplay";

export type BrowserScreenshotOptions = {
  scene?: string;
  seed?: RandomSeed;
  frames?: number;
  outputPath?: string;
  repoRoot?: string;
};

export type BrowserScreenshotReport = {
  kind: "game-forge.browser-screenshot";
  status: "captured" | "skipped" | "failed";
  scene: string;
  outputPath?: string;
  url?: string;
  requestedSeed: RandomSeed;
  framesStepped: number;
  snapshot?: ArenaDebugSnapshot;
  reason?: string;
};

export async function captureBrowserScreenshot(
  options: BrowserScreenshotOptions = {}
): Promise<BrowserScreenshotReport> {
  const repoRoot = options.repoRoot ?? process.cwd();
  const scene = options.scene ?? "arena_01";
  const requestedSeed = options.seed ?? 123;
  const frames = normalizeFrameCount(options.frames ?? 120);
  const outputPath = path.resolve(
    repoRoot,
    options.outputPath ?? "artifacts/screenshots/arena_01.png"
  );
  const server = await startViteServer(repoRoot);

  try {
    const browserModule = await import("playwright");
    const browser = await browserModule.chromium.launch({
      args: ["--no-sandbox"]
    });

    try {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 720 },
        deviceScaleFactor: 1
      });
      const url = buildBrowserRuntimeUrl(server.url, {
        scene,
        seed: requestedSeed
      });

      await page.goto(url, { waitUntil: "networkidle" });
      await page.waitForFunction(() => window.__FORGE_DEVTOOLS__ !== undefined);
      const snapshot = await page.evaluate((stepFrames) => {
        const devtools = window.__FORGE_DEVTOOLS__;

        if (devtools === undefined) {
          throw new Error("Game Forge devtools bridge was not installed.");
        }

        devtools.pause();
        return stepFrames > 0 ? devtools.step(stepFrames) : devtools.snapshot();
      }, frames);
      await mkdir(path.dirname(outputPath), { recursive: true });
      await page.screenshot({ path: outputPath, fullPage: false });

      return {
        kind: "game-forge.browser-screenshot",
        status: "captured",
        scene,
        outputPath,
        url,
        requestedSeed,
        framesStepped: frames,
        snapshot
      };
    } finally {
      await browser.close();
    }
  } catch (error) {
    return {
      kind: "game-forge.browser-screenshot",
      status: isBrowserLaunchError(error) ? "skipped" : "failed",
      scene,
      outputPath,
      url: buildBrowserRuntimeUrl(server.url, {
        scene,
        seed: requestedSeed
      }),
      requestedSeed,
      framesStepped: frames,
      reason: error instanceof Error ? error.message : String(error)
    };
  } finally {
    await server.close();
  }
}

export function buildBrowserRuntimeUrl(
  baseUrl: string,
  options: { scene: string; seed: RandomSeed }
): string {
  const url = new URL(baseUrl);

  url.searchParams.set("harness", "1");
  url.searchParams.set("scene", options.scene);
  url.searchParams.set("seed", String(options.seed));

  return url.toString();
}

async function startViteServer(
  repoRoot: string
): Promise<{ url: string; close: () => Promise<void> }> {
  const vite = await import("vite");
  const server = await vite.createServer({
    root: repoRoot,
    logLevel: "silent",
    server: {
      host: "127.0.0.1",
      port: 0,
      strictPort: false
    }
  });

  await server.listen();

  const url =
    server.resolvedUrls?.local.find((localUrl) =>
      localUrl.startsWith("http://127.0.0.1:")
    ) ??
    server.resolvedUrls?.local[0] ??
    pathToFileURL(path.join(repoRoot, "index.html")).toString();

  return {
    url,
    close: () => server.close()
  };
}

function normalizeFrameCount(frames: number): number {
  if (!Number.isInteger(frames) || frames < 0) {
    throw new Error("frames must be a non-negative integer.");
  }

  return frames;
}

function isBrowserLaunchError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);

  return (
    message.includes("Executable doesn't exist") ||
    message.includes("browserType.launch") ||
    message.includes("Host system is missing dependencies") ||
    message.includes("playwright install")
  );
}
