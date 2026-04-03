"use client"

import { Inter, IBM_Plex_Mono, Fira_Mono } from "next/font/google";
import "./globals.css";
import { Suspense } from 'react';
import SwiperNavbar from "../../components/navbar/Navbar";
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import ClientInit from '../../utils/client-init';
import { Button, Description, Label, Link, Modal, Tooltip } from "@heroui/react";
import SwiperData from "../app/data.json"
import useModalStore from "../../stores/modalStore";
import SwiperModal from "../../components/modal/Modal";

const inter = Inter({ subsets: ["latin"] });
const fira_mono = Fira_Mono({ weight: "400", subsets: ["latin"] });

export default function RootLayout({ children }) {
  const {toggleModal} = useModalStore()
  return (
    <html lang="en" className="dark tracking-wider ">
      <body className={`${fira_mono.className} `}>
        {/* Global modal */}
        <SwiperModal/>

        <main className="flex flex-col">
          <ClientInit />
          <SwiperNavbar />
          <NuqsAdapter>{children}</NuqsAdapter>

          {/* footer information */}
          <footer className="absolute w-full z-50 px-8 py-4 flex justify-between items-center bottom-0">
            <Tooltip>
              <Tooltip.Trigger>
                <Link href={SwiperData.portfolioUrl} target="_blank" rel="noopener noreferrer" className={"no-underline hover:underline"}>Made by Uzo</Link>
              </Tooltip.Trigger>
              <Tooltip.Content>Visit my portfolio</Tooltip.Content>
            </Tooltip>
            <div className='flex flex-row gap-4 items-center'>
              <Tooltip>
                <Tooltip.Trigger>
                  <Link onPress={()=>{
                    toggleModal("Here's a snippet demo / placeholder for the privacy notes.")
                  }} className={"no-underline hover:underline"}>Privacy</Link>
                </Tooltip.Trigger>
                <Tooltip.Content>
                  <p>Open a window to view privacy terms</p>
                </Tooltip.Content>
              </Tooltip>

              {/* version and "copyright" year lol */}
              <Label className='opacity-35'>Version {SwiperData.frontendVersion}</Label>
              <Label className='opacity-35'>{new Date().getFullYear()}</Label>
            </div>
          </footer>
        </main>
      </body>
    </html>
  );
}
