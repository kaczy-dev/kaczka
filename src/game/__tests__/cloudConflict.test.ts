import { beforeEach, describe, expect, it, vi } from "vitest";
import { supabase } from "@/integrations/supabase/client";
import { getCloudProgress, saveCloudProgress } from "@/lib/progress.functions";
import { getSyncState, initialCloudSync, markSignedOut } from "../cloudSync";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getUser: vi.fn() },
  },
}));
vi.mock("@/lib/progress.functions", () => ({
  getCloudProgress: vi.fn(),
  saveCloudProgress: vi.fn(),
}));

describe("synchronizacja przy równoczesnym zapisie", () => {
  beforeEach(() => {
    markSignedOut();
    vi.resetAllMocks();
    vi.mocked(supabase.auth.getUser).mockResolvedValue({
      data: {
        user: {
          id: "player",
          aud: "authenticated",
          app_metadata: {},
          user_metadata: {},
          created_at: "",
        },
      },
      error: null,
    });
  });

  it("odczytuje nowszy postęp po konflikcie i zapisuje z aktualną wersją", async () => {
    const first = "2026-12-07T04:00:00+00:00";
    const second = "2026-12-07T04:00:01+00:00";
    vi.mocked(getCloudProgress)
      .mockResolvedValueOnce({ updated_at: first, progress: { statsAch: ["a"] } })
      .mockResolvedValueOnce({ updated_at: second, progress: { statsAch: ["a", "b"] } });
    vi.mocked(saveCloudProgress)
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({ ok: true });

    await initialCloudSync();

    expect(saveCloudProgress).toHaveBeenNthCalledWith(2, {
      data: {
        userId: "player",
        expectedUpdatedAt: second,
        progress: expect.objectContaining({ statsAch: ["a", "b"] }),
      },
    });
    expect(getSyncState().status).toBe("synced");
  });

  it("porzuca odczyt, jeśli użytkownik wyloguje się podczas pobierania", async () => {
    vi.mocked(getCloudProgress).mockImplementationOnce(async () => {
      markSignedOut();
      return null;
    });

    await initialCloudSync();

    expect(saveCloudProgress).not.toHaveBeenCalled();
    expect(getSyncState().status).toBe("signed-out");
  });

  it("odrzuca odpowiedź starego konta, gdy trwa synchronizacja nowego konta", async () => {
    let finishFirstRead!: (progress: Awaited<ReturnType<typeof getCloudProgress>>) => void;
    const firstRead = new Promise<Awaited<ReturnType<typeof getCloudProgress>>>((resolve) => {
      finishFirstRead = resolve;
    });
    let startFirstRead!: () => void;
    const firstStarted = new Promise<void>((resolve) => {
      startFirstRead = resolve;
    });
    vi.mocked(getCloudProgress)
      .mockImplementationOnce(() => {
        startFirstRead();
        return firstRead;
      })
      .mockResolvedValueOnce(null);
    vi.mocked(saveCloudProgress).mockResolvedValue({ ok: true });

    const outgoing = initialCloudSync("player");
    await firstStarted;
    vi.mocked(supabase.auth.getUser).mockResolvedValueOnce({
      data: {
        user: {
          id: "other",
          email: "other@example.test",
          aud: "authenticated",
          app_metadata: {},
          user_metadata: {},
          created_at: "",
        },
      },
      error: null,
    });
    await initialCloudSync("other");
    finishFirstRead({
      updated_at: "2026-12-07T04:00:00+00:00",
      progress: { statsAch: ["old-account"] },
    });
    await outgoing;

    expect(saveCloudProgress).toHaveBeenCalledTimes(1);
    expect(saveCloudProgress).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "other",
        progress: expect.objectContaining({ statsAch: [] }),
      }),
    });
    expect(getSyncState()).toMatchObject({ status: "synced", email: "other@example.test" });
  });
});
