import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { login } from "@/lib/api/generated";
import { MOCK_PASSWORD } from "@/mocks/fixtures";
import { createTestServer } from "@/mocks/server";

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "1" }),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/alerts/1",
}));

import AlertDetailPage from "@/app/(app)/alerts/[id]/page";

const { server, db } = createTestServer();
beforeAll(async () => {
  server.listen({ onUnhandledFrame: "error" });
  // Make alert 1 contain text that would be dangerous if it were rendered as HTML.
  db.alerts[0].body_text = "<script>window.__pwned = true</script><b>bold?</b>";
  db.alerts[0].links = ["http://evil.example/login"];
  await login({ body: { username: "analyst1", password: MOCK_PASSWORD } });
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AlertDetailPage />
    </QueryClientProvider>,
  );
}

describe("alert detail screen", () => {
  it("shows email content as plain text and links as text, never clickable", async () => {
    const { container } = renderPage();
    expect(await screen.findByText(/<script>window.__pwned/)).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("b")).toBeNull();
    expect(screen.getByText("http://evil.example/login").closest("a")).toBeNull();
    expect((window as unknown as { __pwned?: boolean }).__pwned).toBeUndefined();
  });

  it("keeps both decision buttons disabled until the note is long enough, then confirms", async () => {
    const user = userEvent.setup();
    renderPage();
    const confirm = await screen.findByRole("button", { name: "Confirm threat" });
    const release = screen.getByRole("button", { name: "Release to receiver" });
    expect(confirm).toBeDisabled();
    expect(release).toBeDisabled();
    await user.type(screen.getByLabelText(/Note/), "too short");
    expect(confirm).toBeDisabled();
    await user.type(screen.getByLabelText(/Note/), " now long enough");
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    await waitFor(() => expect(screen.getByText(/Confirmed as a threat by analyst1/)).toBeInTheDocument());
    expect(screen.queryByRole("button", { name: "Confirm threat" })).toBeNull();
  });
});
