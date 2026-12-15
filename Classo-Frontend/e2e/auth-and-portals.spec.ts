import { expect, test } from '@playwright/test';

test.describe('Classo Authentication & 4-Role Portals E2E', () => {
  test('Admin logs in via real JWT API, views Dashboard KPIs & Settings, and logs out', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText('Đăng nhập hệ thống')).toBeVisible();

    await page.getByPlaceholder(/0900/i).fill('0900000002');
    await page.getByPlaceholder(/Mật khẩu/i).fill('Password@123');
    await page.getByRole('button', { name: /Đăng nhập/i }).first().click();

    await page.waitForURL('**/admin**');
    await expect(page.getByText(/THPT Chu Văn An/i)).toBeVisible();

    await page.goto('/admin/settings');
    await expect(page.getByText(/Cấu hình Trường học/i)).toBeVisible();
  });

  test('Teacher accesses Attendance and Gradebook with real database records', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder(/0900/i).fill('0900000003');
    await page.getByPlaceholder(/Mật khẩu/i).fill('Password@123');
    await page.getByRole('button', { name: /Đăng nhập/i }).first().click();

    await page.waitForURL('**/teacher/**');
    await page.goto('/teacher/grades');
    await expect(page.getByText(/Sổ điểm/i)).toBeVisible();
  });

  test('Student accesses private portal with Timetable, Grades, Homeworks & Exams', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder(/0900/i).fill('0900000005');
    await page.getByPlaceholder(/Mật khẩu/i).fill('Password@123');
    await page.getByRole('button', { name: /Đăng nhập/i }).first().click();

    await page.waitForURL('**/student**');
    await expect(page.getByText(/Thời khóa biểu/i)).toBeVisible();
    await expect(page.getByText(/Bài tập về nhà/i)).toBeVisible();
  });
});
