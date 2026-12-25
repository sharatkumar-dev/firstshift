import { getServerConfig } from "../env";
import { LiveSarvamAdapter } from "./live";
import { MockSarvamAdapter } from "./mock";
import type { SarvamAdapter } from "./types";

let liveInstance: LiveSarvamAdapter | null = null;
let mockInstance: MockSarvamAdapter | null = null;

export function getSarvamAdapter(): SarvamAdapter {
  const cfg = getServerConfig();
  if (cfg.sarvamMode === "live") {
    if (!liveInstance) liveInstance = new LiveSarvamAdapter();
    return liveInstance;
  }
  if (!mockInstance) mockInstance = new MockSarvamAdapter();
  return mockInstance;
}
