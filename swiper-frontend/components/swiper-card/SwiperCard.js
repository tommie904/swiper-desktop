import { Divider } from '@nextui-org/react';
import '../../src/app/globals.css'
import './SwiperCard.css'

const SwiperCard = ({title, subtext, children, style}) => {
    return (
        <div id='swiper-card' style={style} className="swiper-card flex gap-2 flex-col absolute justify-start top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className='mb-4'>
                <p id='title'>{title}</p>
                <p id='subtext'>{subtext}</p>
            </div>
            {children}
        </div>
    );
}

export default SwiperCard;