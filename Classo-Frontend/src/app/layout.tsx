import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Classo - Nền tảng Quản lý Trường học Thông minh',
  description: 'Hệ thống quản lý trường học & Sổ liên lạc điện tử đa trường Classo',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
