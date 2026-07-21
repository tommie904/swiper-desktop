"use client"

import { Inter, IBM_Plex_Mono, Fira_Mono } from "next/font/google";
import "./globals.css";
import { Suspense } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import SwiperNavbar from "../../components/navbar/Navbar";
import Titlebar from "../../components/titlebar/Titlebar";
import Footer from "../../components/footer/Footer";
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import ClientInit from '../../utils/client-init';
import SwiperData from "../app/programdata.json"
import SwiperModal from "../../components/modal/Modal";
import useLocaleStore from "../../stores/localeStore";
import { getMessagesForLocale } from "../../utils/i18n";
import SwiperToastProvider from "../../components/toast/SwiperToastProvider";
import SplashScreen from "../../components/splash-screen/SplashScreen";

const inter = Inter({ subsets: ["latin"] });
const fira_mono = Fira_Mono({ weight: "400", subsets: ["latin"] });

export default function RootLayout({ children }) {
  const locale = useLocaleStore((s) => s.locale)
  const messages = getMessagesForLocale(locale)

  return (
    <html lang={locale} className="dark tracking-wider ">
      <body className={`${fira_mono.className} `}>
        <NextIntlClientProvider locale={locale} messages={messages}>
          {/* splash screen */}
          <SplashScreen />

          {/* Global modal */}
          <SwiperModal />

          {/* renders queued toasts */}
          <SwiperToastProvider />

          <main id='swiper-main' className="swiper-main flex flex-col">
            <ClientInit />
            <Titlebar title={`${SwiperData.programName} ${SwiperData.frontendVersion}`} />
            <SwiperNavbar />
            <NuqsAdapter>
              <div id='swiper-children'>
                {children}
              </div>
            </NuqsAdapter>

            <Footer />
          </main>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
