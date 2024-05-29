'use client'

import './server-status.css'
import '../globals.css'
import { Tabs, Tab } from '@nextui-org/react';
import SwiperCard from '../../../components/swiper-card/SwiperCard';

const ServerStatusPage = () => {
    return (
        <SwiperCard title={'Service Status'} subtext={'Check the status of online services'}>

        </SwiperCard>
    );
}

export default ServerStatusPage;