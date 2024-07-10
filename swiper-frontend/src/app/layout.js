'use client'
import { Inter } from "next/font/google";
import "./globals.css";
import { Navbar, NavbarItem, NextUIProvider } from "@nextui-org/react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { useState, useEffect, useRef } from 'react'
import SwiperNavbar from "../../components/navbar/Navbar";
import { modifySettings, verifyExistance } from "./options-handler";
import { QueryParamProvider } from 'use-query-params';

const inter = Inter({ subsets: ["latin"] });

export default function RootLayout({ children }) {
  // Verify existance of settings
  useEffect(() => {
    try {
      verifyExistance()
    } catch (ex) {
      console.warn(ex)
    }
  }, []);

  return (
    <html lang="en">
      <NextUIProvider>
        <NextThemesProvider attribute="class" defaultTheme="dark">
          <QueryParamProvider>
            <body className={inter.className}>
              <SwiperNavbar></SwiperNavbar>
              {children}
            </body>
          </QueryParamProvider>
        </NextThemesProvider>
      </NextUIProvider>
    </html>
  );
}
