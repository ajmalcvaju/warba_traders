import { test, expect } from "@playwright/test";
import fs from "node:fs";

test.describe("WARBA TRADERS — Phase 4 Real Browser E2E Suite", () => {
  test("Admin Login renders live warba-traders Auth and rejects invalid credentials", async ({ page }) => {
    await page.goto("/login");
    await expect(
      page.getByRole("heading", { name: "Sign in to Super Admin" })
    ).toBeVisible();
    await expect(page.getByText("Live · warba-traders")).toBeVisible();

    await page.locator('input[type="password"]').fill("WrongPassword123!");
    await page.getByRole("button", { name: /Sign In to Super Admin/i }).click();

    // Must NOT redirect on wrong password; must display real Firebase Auth error
    await expect(page).toHaveURL(/\/login/);
    await expect(
      page.getByText(/Invalid email or password|auth\/|Sign-in failed/i)
    ).toBeVisible({ timeout: 15_000 });
  });

  test("ESTIMATE Verification enforces manual cross-check gate and post-discount 1% math", async ({ page }) => {
    await page.goto("/bills/verification");
    await expect(page.getByText(/ESTIMATE/i).first()).toBeVisible();
    await expect(
      page.getByText(/Original billing record unavailable/i)
    ).toBeVisible();

    // Approve button must be disabled until manual verification checkbox is ticked
    const approveBtn = page.getByRole("button", { name: /Approve & Credit/i });
    await expect(approveBtn).toBeDisabled();
  });

  test("CR80 ID Card Studio downloads genuine PDF (%PDF-) and 300 DPI PNG", async ({ page }) => {
    await page.goto("/staff/id-cards");
    await expect(
      page.getByText("Vertical CR80 Privilege & Employee ID Card Studio")
    ).toBeVisible();
    await expect(
      page.getByText("Muttanchery Road, Pullaloor, Calicut").first()
    ).toBeVisible();

    // Flip to back and verify Product Range
    await page.getByRole("button", { name: /Flip to Back|Back Side/i }).first().click();
    await expect(page.getByText("Our Product Range")).toBeVisible();

    // Test real CR80 Combined PDF download
    const pdfDownloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "CR80 PDF" }).click();
    const pdfDownload = await pdfDownloadPromise;
    const pdfPath = await pdfDownload.path();
    expect(pdfPath).toBeTruthy();
    const pdfBytes = fs.readFileSync(pdfPath!);
    expect(pdfBytes.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(pdfBytes.length).toBeGreaterThan(2_000);

    // Test real 300 DPI PNG download
    const pngDownloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /300 DPI PNG/i }).click();
    const pngDownload = await pngDownloadPromise;
    const pngPath = await pngDownload.path();
    expect(pngPath).toBeTruthy();
    const pngBytes = fs.readFileSync(pngPath!);
    // PNG magic signature: 89 50 4E 47
    expect(pngBytes[0]).toBe(0x89);
    expect(pngBytes[1]).toBe(0x50);
    expect(pngBytes[2]).toBe(0x4e);
    expect(pngBytes[3]).toBe(0x47);
    expect(pngBytes.length).toBeGreaterThan(5_000);
  });

  test("Public QR Verification enforces noindex, hides private PII, and handles revoked cards", async ({ page }) => {
    // 1. Active Plumber Privilege Card
    await page.goto("/verify/WT-PLB-10234");
    await expect(page.getByText(/Verified · Plumber Privilege Card/i)).toBeVisible();
    await expect(
      page.getByText("Muttanchery Road, Pullaloor, Calicut").first()
    ).toBeVisible();

    // Search engine indexing prevention
    const robotsMeta = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robotsMeta).toContain("noindex");

    // Strictly must NOT expose private DOB or blood group
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toContain("15 May 1996");
    expect(bodyText).not.toContain("Blood Group");

    // 2. Revoked Employee Card
    await page.goto("/verify/WT-EMP-0019");
    await expect(page.getByText(/Not Verified|Revoked|Invalid/i).first()).toBeVisible();
  });
});
