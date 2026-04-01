'use client'

import { Button, ButtonGroup, Label, Separator } from "@heroui/react";
import './about.css'
import '../globals.css'
import SwiperCard from "../../../components/swiper-card/SwiperCard";

const AboutPage = () => {
    return (
        <div className="page-body justify-center self-center flex flex-col gap-4 h-screen">
            <SwiperCard title={'About'} subtext={'Learn more about swiper'}>
                <div className="flex flex-col gap-4">
                    <Button variant="ghost" className="swpr-div-style">Github (source)</Button>
                    <Separator></Separator>
                    <div className="flex flex-col gap-1">
                        <Label>Made by Uzo</Label>
                        <Label isDisabled>Version VERSION_NO</Label>
                    </div>
                </div>
            </SwiperCard>
        </div>
    );
}

export default AboutPage;