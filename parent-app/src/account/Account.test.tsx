import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { api, ApiError } from "../api/client";
import { AccountSection } from "./Account";

vi.mock("../api/client", async (orig) => (await import("../test/apiMock")).mockedClient(orig));
const mockApi = vi.mocked(api);

function renderAccount(overrides: Partial<Parameters<typeof AccountSection>[0]> = {}) {
  const onChanged = vi.fn();
  render(<AccountSection token="tok" name="Old Name" email="p@test.local" scheduledPurgeAt={null} onChanged={onChanged} {...overrides} />);
  return { onChanged, user: userEvent.setup() };
}

describe("<AccountSection /> name + password", () => {
  beforeEach(() => {
    mockApi.updateMyProfile.mockReset();
    mockApi.changeMyPassword.mockReset();
  });

  test("Edit name saves the trimmed value and refreshes", async () => {
    mockApi.updateMyProfile.mockResolvedValue({} as never);
    const { user, onChanged } = renderAccount();
    await user.click(screen.getByRole("button", { name: "Change name" }));
    const field = screen.getByLabelText("Your name");
    await user.clear(field);
    await user.type(field, "  New Name  ");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(mockApi.updateMyProfile).toHaveBeenCalledWith("tok", { name: "New Name" });
    expect(onChanged).toHaveBeenCalled();
  });

  test("Edit name: Cancel discards and shows the original row again", async () => {
    const { user } = renderAccount();
    await user.click(screen.getByRole("button", { name: "Change name" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText(/Signed in as Old Name/)).toBeInTheDocument();
    expect(mockApi.updateMyProfile).not.toHaveBeenCalled();
  });

  test("Change password: Save is disabled until both fields are filled and new >= 8 chars", async () => {
    const { user } = renderAccount();
    await user.click(screen.getByRole("button", { name: "Change password" }));
    const save = screen.getByRole("button", { name: "Change password" });
    expect(save).toBeDisabled();
    await user.type(screen.getByLabelText("Current password"), "old");
    await user.type(screen.getByLabelText(/New password/), "short");
    expect(save).toBeDisabled();
    await user.clear(screen.getByLabelText(/New password/));
    await user.type(screen.getByLabelText(/New password/), "long-enough-pw");
    expect(save).toBeEnabled();
  });

  test("Change password: happy path sends both fields", async () => {
    mockApi.changeMyPassword.mockResolvedValue({ token: "new", parent: { id: "p", email: "p@test.local", name: "Old Name" } } as never);
    const { user } = renderAccount();
    await user.click(screen.getByRole("button", { name: "Change password" }));
    await user.type(screen.getByLabelText("Current password"), "old-password");
    await user.type(screen.getByLabelText(/New password/), "brand-new-pw");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    expect(mockApi.changeMyPassword).toHaveBeenCalledWith("tok", { currentPassword: "old-password", newPassword: "brand-new-pw" });
    expect(await screen.findByText("Password changed.")).toBeInTheDocument();
  });

  test("Change password: a wrong current password surfaces the server's message", async () => {
    mockApi.changeMyPassword.mockRejectedValueOnce(new ApiError(400, "Your current password is incorrect"));
    const { user } = renderAccount();
    await user.click(screen.getByRole("button", { name: "Change password" }));
    await user.type(screen.getByLabelText("Current password"), "not-it");
    await user.type(screen.getByLabelText(/New password/), "brand-new-pw");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByText("Your current password is incorrect")).toBeInTheDocument();
  });
});
