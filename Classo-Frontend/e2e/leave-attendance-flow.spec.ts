import { expect, test } from '@playwright/test';

test.describe('Critical E2E Flow: Parent Leave Request -> Teacher Approval -> Attendance Sync', () => {
  test('Parent submits leave request and Teacher reviews it in inbox', async ({ page }) => {
    const uniqueReason = `E2E Test xin nghỉ khám sức khỏe ${Date.now()}`;

    // 1. Phụ huynh đăng nhập và gửi đơn xin nghỉ
    await page.goto('/login');
    await page.getByPlaceholder(/0900/i).fill('0900000004');
    await page.getByPlaceholder(/Mật khẩu/i).fill('Password@123');
    await page.getByRole('button', { name: /Đăng nhập/i }).first().click();

    await page.waitForURL('**/parent**');
    await page.goto('/parent/leave-requests');

    const reasonInput = page.locator('textarea').first();
    await reasonInput.fill(uniqueReason);
    await page.getByRole('button', { name: /Gửi đơn/i }).click();

    await expect(page.getByText(uniqueReason)).toBeVisible();

    // 2. Giáo viên chủ nhiệm đăng nhập và thấy đơn trong hộp thư duyệt
    await page.goto('/login');
    await page.getByPlaceholder(/0900/i).fill('0900000003');
    await page.getByPlaceholder(/Mật khẩu/i).fill('Password@123');
    await page.getByRole('button', { name: /Đăng nhập/i }).first().click();

    await page.waitForURL('**/teacher/**');
    await page.goto('/teacher/leave-requests');
    await expect(page.getByText(uniqueReason)).toBeVisible();
  });
});
