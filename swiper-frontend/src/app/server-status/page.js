'use client'

import './server-status.css'
import '../globals.css'
import SwiperCard from '../../../components/swiper-card/SwiperCard';

const ServerStatusPage = () => {
    return (
        <div className="page-body justify-center self-center flex flex-col gap-4 h-screen">
            <SwiperCard title={'Service Status'} subtext={'Check the status of online services'}>

            </SwiperCard>
        </div>
    );
}

export default ServerStatusPage;