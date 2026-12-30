import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { configureApi } from "@/lib/api/config";

configureApi();
afterEach(() => cleanup());
