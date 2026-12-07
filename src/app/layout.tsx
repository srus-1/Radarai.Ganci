import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { OrderProvider } from '@/context/OrderContext';
import { ProductProvider } from '@/context/ProductContext';
import { SidebarProvider } from '@/context/SidebarContext';
import { WorkspaceToolsProvider } from '@/context/WorkspaceToolsContext';
import Sidebar from '@/components/layout/Sidebar';
import FloatingCalculator from '@/components/layout/FloatingCalculator';
import SetupNoticeBanner from '@/components/shared/SetupNoticeBanner';
import { ToastProvider } from '@/components/shared/ToastProvider';
import OrderFormModal from '@/components/order/OrderFormModal';
import OrderDesignDrawer from '@/components/order/OrderDesignDrawer';
import LightboxModal from '@/components/shared/LightboxModal';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Radarai.Ganci | Manajemen Produksi & Pesanan Workshop',
  description:
    'Aplikasi manajemen antrean sablon, katalog produk, gantungan kunci, pelunasan piutang, dan pengeluaran bahan baku.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const THEME_INIT_SCRIPT = `try{if(localStorage.getItem('radarai_theme')==='dark'){document.documentElement.classList.add('dark');}}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        suppressHydrationWarning
        className="antialiased bg-[var(--bg)] text-[var(--text)] min-h-screen flex font-sans"
      >
        <ToastProvider>
          <OrderProvider>
            <ProductProvider>
              <WorkspaceToolsProvider>
                <SidebarProvider>
                  <a
                    href="#page-main-heading"
                    className="visually-hidden fixed top-2 left-2 z-50 rounded-[12px] bg-[var(--surface-elevated)] border border-[var(--focus-ring)] px-3 py-2 text-[13px] font-semibold text-[var(--accent-ink)] popover-shadow"
                  >
                    Lewati ke konten utama
                  </a>

                  <Sidebar />

                  <div className="flex-1 flex flex-col min-w-0 min-h-screen bg-[var(--canvas)] pt-14 md:pt-0">
                    <SetupNoticeBanner />

                    <main className="flex-1 w-full min-w-0 max-w-[1440px] mx-auto px-4 pt-4 pb-24 sm:px-6 lg:px-8 sm:pt-5 md:pb-10">
                      {children}
                    </main>
                  </div>

                  <FloatingCalculator />
                  <OrderFormModal />
                  <OrderDesignDrawer />
                  <LightboxModal />
                </SidebarProvider>
              </WorkspaceToolsProvider>
            </ProductProvider>
          </OrderProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
