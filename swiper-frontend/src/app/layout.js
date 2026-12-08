"use client"

import { Fira_Mono } from "next/font/google";
import "./globals.css";
import { NextIntlClientProvider } from 'next-intl';
import SwiperNavbar from "../../components/navbar/Navbar";
import Titlebar from "../../components/titlebar/Titlebar";
// footer hidden for now, made by + version live on the about page
// import Footer from "../../components/footer/Footer";
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import ClientInit from '../../utils/client-init';
import SwiperData from "../app/programdata.json"
import SwiperModal from "../../components/modal/Modal";
import useLocaleStore from "../../stores/localeStore";
import { getMessagesForLocale } from "../../utils/i18n";
import SwiperToastProvider from "../../components/toast/SwiperToastProvider";
import SplashScreen from "../../components/splash-screen/SplashScreen";
import { RouterProvider } from "@heroui/react";
import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";

const fira_mono = Fira_Mono({ weight: "400", subsets: ["latin"] });
const NAV_ROUTES = Object.values(SwiperData.navEndpoints);

export default function RootLayout({ children }) {
  const locale = useLocaleStore((s) => s.locale)
  const messages = getMessagesForLocale(locale)
  // client-side nav for heroui links/tabs, otherwise every tab click is a full reload
  const router = useRouter()
  const navigate = useCallback((href, options) => router.push(href, options), [router])

  useEffect(() => {
    for (const route of NAV_ROUTES) router.prefetch(route)
  }, [router])

  return (
    <html lang={locale} className="dark tracking-wider ">
      <body className={`${fira_mono.className} `}>
        <NextIntlClientProvider locale={locale} messages={messages} timeZone="UTC">
        <RouterProvider navigate={navigate}>
          <SplashScreen/>

          {/* Global modal */}
          <SwiperModal/>

          {/* renders queued toasts */}
          <SwiperToastProvider/>

          <main className="flex flex-col">
            <ClientInit />
            <Titlebar title={`${SwiperData.programName} ${process.env.NEXT_PUBLIC_APP_VERSION}`} />
            <SwiperNavbar />
            <div id="swiper-children">
              <NuqsAdapter>{children}</NuqsAdapter>
            </div>

            {/* <Footer /> */}
          </main>
        </RouterProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
