import { Inter, IBM_Plex_Mono, Fira_Mono } from "next/font/google";
import "./globals.css";
import { Suspense } from 'react';
import SwiperNavbar from "../../components/navbar/Navbar";
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import ClientInit from './client-init';

const inter = Inter({ subsets: ["latin"] });
const fira_mono = Fira_Mono({ weight: "400", subsets: ["latin"] });

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body className={fira_mono.className}>
        <ClientInit />
        <SwiperNavbar />
        <Suspense>
          <NuqsAdapter>{children}</NuqsAdapter>
        </Suspense>
      </body>
    </html>
  );
}
