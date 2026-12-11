import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { FirstUseCard } from "./FirstUseCard";

function renderCard(hasGoals: boolean) {
  const actions = {
    onOpenAac: vi.fn(),
    onMakeSchedule: vi.fn(),
    onOpenActivities: vi.fn(),
    onLogMoment: vi.fn(),
    onOpenGoals: vi.fn(),
    onDismiss: vi.fn()
  };
  render(<FirstUseCard kidName="Sam" hasGoals={hasGoals} {...actions} />);
  return { actions, user: userEvent.setup() };
}

describe("FirstUseCard", () => {
  test("offers independent AAC and visual schedule starts while goals are still pending", async () => {
    const { actions, user } = renderCard(false);

    expect(screen.getByRole("heading", { name: "Choose one thing to try with Sam" })).toBeInTheDocument();
    expect(screen.getByText(/Your therapist can add goals/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Set up a talking board/ }));
    await user.click(screen.getByRole("button", { name: /Make a visual schedule/ }));
    await user.click(screen.getByRole("button", { name: /Have an IEP/ }));

    expect(actions.onOpenAac).toHaveBeenCalledOnce();
    expect(actions.onMakeSchedule).toHaveBeenCalledOnce();
    expect(actions.onOpenGoals).toHaveBeenCalledOnce();
  });

  test("moves a parent with goals toward an activity and a home log", async () => {
    const { actions, user } = renderCard(true);

    expect(screen.getByRole("heading", { name: "Take the first home step with Sam" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "See activities to try" }));
    await user.click(screen.getByRole("button", { name: "Log a home moment" }));
    await user.click(screen.getByRole("button", { name: "Maybe later" }));

    expect(actions.onOpenActivities).toHaveBeenCalledOnce();
    expect(actions.onLogMoment).toHaveBeenCalledOnce();
    expect(actions.onDismiss).toHaveBeenCalledOnce();
    expect(screen.getByRole("heading", { name: "Take the first home step with Sam" })).toBeInTheDocument();
  });
});
