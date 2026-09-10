import './SwiperCard.css'

const SwiperCard = ({ title, subtext, headerEnd, children, style, className }) => {
    return (
        <div style={style} className={`${className ?? ''} swiper-card-root swiper-card flex gap-2 flex-col`}>
            <div className='mb-4 flex flex-row justify-between items-start'>
                <div>
                    <p className='swiper-card-title'>{title}</p>
                    <p className='swiper-card-subtext'>{subtext}</p>
                </div>
                {headerEnd}
            </div>
            {children}
        </div>
    );
}

export default SwiperCard;
