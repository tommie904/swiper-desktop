'use client'

import { Button, ButtonGroup, Label, Link, Separator } from "@heroui/react";
import './about.css'
import '../globals.css'
import SwiperCard from "../../../components/swiper-card/SwiperCard";
import SwiperData from "../data.json"

const AboutPage = () => {
    return (
        <div className="page-body justify-center self-center flex flex-col gap-4 h-screen">
            <title>About</title>
            <meta
                name="description"
                content="Learn more about swiper" />
            <SwiperCard className={'w-full'} title={'About'} subtext={'Learn more about swiper'}>
                <div className="flex flex-col gap-4">
                    <Link variant="ghost" href={SwiperData.githubUrl} target="_blank" rel="noopener noreferrer" className="swiper-style">Source code (Github)</Link>
                    <Separator></Separator>
                    <div className="flex flex-col gap-1">
                        <Label>Made by Uzo</Label>
                        <Label isDisabled>Server version: {SwiperData.backendVersion}</Label>
                        <Label isDisabled>UI version: {SwiperData.frontendVersion}</Label>
                    </div>
                </div>
            </SwiperCard>
        </div>
    );
}

export default AboutPage;