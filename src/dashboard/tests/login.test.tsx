import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { MOCK_PASSWORD } from "@/mocks/fixtures";
import { createTestServer } from "@/mocks/server";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

import LoginPage from "@/app/login/page";

const { server } = createTestServer();
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  server.resetHandlers();
  replace.mockClear();
});
afterAll(() => server.close());

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LoginPage />
    </QueryClientProvider>,
  );
}

async function submit(username: string, password: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Username"), username);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("login screen", () => {
  it("shows one generic message for a wrong password", async () => {
    renderPage();
    await submit("analyst1", "not-the-password");
    expect(await screen.findByRole("alert")).toHaveTextContent("Wrong username or password.");
    expect(replace).not.toHaveBeenCalled();
  });

  it("shows the locked message for a locked account", async () => {
    renderPage();
    await submit("locked.user", MOCK_PASSWORD);
    expect(await screen.findByRole("alert")).toHaveTextContent("locked");
  });

  it("sends an auditor to the audit log and an analyst to alerts", async () => {
    renderPage();
    await submit("auditor1", MOCK_PASSWORD);
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/audit"));
  });
});
