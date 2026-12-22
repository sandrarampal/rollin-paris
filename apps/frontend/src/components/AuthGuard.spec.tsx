/** @jest-environment jsdom */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import AuthGuard from "./AuthGuard";

const replace = jest.fn();
const router = { replace };
let pathname = "/";
let auth = { isAuthenticated: false, isLoading: true, sessionExpired: false };

jest.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => router,
}));
jest.mock("@/hook/useAuth", () => ({
  __esModule: true,
  default: () => auth,
}));

const SLOW_MESSAGE = "Le serveur se réveille";

describe("AuthGuard", () => {
  let container: HTMLDivElement;
  let root: Root;

  const render = (path: string, state: Partial<typeof auth>) => {
    pathname = path;
    auth = { ...auth, ...state };
    act(() => root.render(<AuthGuard>Contenu de la page</AuthGuard>));
  };
  const status = () => container.querySelector('[role="status"]');

  beforeEach(() => {
    (
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true;
    jest.useFakeTimers();
    replace.mockClear();
    auth = { isAuthenticated: false, isLoading: true, sessionExpired: false };
    container = document.createElement("div");
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    jest.useRealTimers();
  });

  it.each(["/dashboard", "/", "/login", "/signup"])(
    "shows the loading screen instead of %s while the session is loading",
    (path) => {
      render(path, { isLoading: true });

      expect(status()?.textContent).toBe("Chargement…");
      expect(container.textContent).not.toContain("Contenu de la page");
      expect(replace).not.toHaveBeenCalled();
    },
  );

  it("explains the delay in the same live region after a few seconds", () => {
    render("/dashboard", { isLoading: true });
    const region = status();

    act(() => jest.advanceTimersByTime(3999));
    expect(region?.textContent).not.toContain(SLOW_MESSAGE);

    act(() => jest.advanceTimersByTime(1));
    expect(status()).toBe(region);
    expect(region?.textContent).toContain(SLOW_MESSAGE);
    expect(region?.textContent).toContain("jusqu’à une minute");
    expect(container.textContent).not.toContain("Contenu de la page");
  });

  it.each([
    ["/dashboard", false, "/login?redirect=%2F"],
    ["/login", true, "/dashboard"],
  ])(
    "renders nothing on %s while redirecting (authenticated: %s)",
    (path, isAuthenticated, target) => {
      render(path, { isLoading: true });
      render(path, { isLoading: false, isAuthenticated });

      expect(container.innerHTML).toBe("");
      expect(replace).toHaveBeenCalledWith(expect.stringContaining(target));
    },
  );

  it.each([
    ["/dashboard", true],
    ["/login", false],
  ])(
    "shows %s once the session is known (authenticated: %s)",
    (path, isAuthenticated) => {
      render(path, { isLoading: true });
      render(path, { isLoading: false, isAuthenticated });

      expect(container.textContent).toBe("Contenu de la page");
      expect(replace).not.toHaveBeenCalled();
    },
  );
});
