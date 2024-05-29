'use client'

import { Button, ButtonGroup } from "@nextui-org/react";
import './about.css'
import '../globals.css'
import SwiperCard from "../../../components/swiper-card/SwiperCard";

const AboutPage = () => {
    return (
        <main className="page-body">
            <SwiperCard title={'About'} subtext={'Learn more about swiper'}>
            <ButtonGroup>
                    <Button>YO</Button>
                    <Button>YO</Button>
                </ButtonGroup>
            </SwiperCard>
        </main>
    );
}

export default AboutPage;