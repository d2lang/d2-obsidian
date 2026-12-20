import { chromium } from "playwright-core";
import { testVaultImports } from "./vault-imports.mjs";
import { testViewer } from "./viewer.mjs";

testVaultImports(chromium, true);
testViewer(chromium, true);
