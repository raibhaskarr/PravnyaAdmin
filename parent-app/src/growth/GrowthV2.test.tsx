import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../api/client";
import { goalWithEvidence } from "../test/fixtures";
import { GrowthV2 } from "./GrowthV2";

vi.mock("../api/client", async (orig) => (await import("../test/apiMock")).mockedClient(orig));
const mockApi = vi.mocked(api);

describe("<GrowthV2 />", () => {
  beforeEach(() => {
    mockApi.listGoals.mockResolvedValue([goalWithEvidence([{ outcome: "CORRECT", logDate: "2026-12-01T00:00:00.000Z" }], { title: "Ask for help" })]);
    mockApi.getGrowthNarrative.mockResolvedValue({ paragraph: "Sam is asking for help with less support. This is starting to show up at home.", highlightedGoalIds: [], generatedAt: "2026-12-10T00:00:00Z", model: "claude-haiku-4-5", inputHash: "hash" });
  });

  test("shows the generated narrative", async () => {
    render(<GrowthV2 token="tok" kidId="kid-1" kidName="Sam" onBack={vi.fn()} />);
    expect(await screen.findByText(/Sam is asking for help with less support/)).toBeInTheDocument();
    expect(screen.getByText("AI-assisted · last 30 days")).toBeInTheDocument();
    expect(mockApi.getGrowthNarrative).toHaveBeenCalledWith("tok", "kid-1");
  });

  test("keeps the deterministic fallback when the narrative fails", async () => {
    mockApi.getGrowthNarrative.mockRejectedValue(new Error("AI unavailable"));
    render(<GrowthV2 token="tok" kidId="kid-1" kidName="Sam" onBack={vi.fn()} />);
    expect(await screen.findByText('Sam is just starting to show up on "Ask for help" — 1 moment logged.')).toBeInTheDocument();
    expect(screen.getByText("Based on logged moments")).toBeInTheDocument();
  });
});
