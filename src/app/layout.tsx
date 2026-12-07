import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kwanmind — Vẽ ý nghĩ, nhẹ như mây",
  description: "Sơ đồ tư duy dễ thương: chức năng gọn, giao diện yên tĩnh.",
  applicationName: "Kwanmind",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg" },
  appleWebApp: { capable: true, title: "Kwanmind", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

// Runs before first paint so the saved theme never flashes.
const themeInit = `(function(){try{var p=localStorage.getItem('kwanmind.theme')||'auto';var d=p==='dark'||p==='contrast'||(p==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;if(p==='light'||p==='dark'||p==='contrast'){r.dataset.theme=p;}else{r.removeAttribute('data-theme');}document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute('content',d?'#0a0a0a':'#ffffff');});}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <meta name="kwanmind-cicd-probe" content="probe-1" />
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
