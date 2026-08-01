import '../../src/app/globals.css'
import './SwiperCard.css'

const SwiperCard = ({title, subtext, headerEnd, children, style, className}) => {
    return (
        <div id='swiper-card' style={style} className={ `${className} transition-all swiper-card flex gap-2 flex-col `}>
            <div className='mb-4 flex flex-row justify-between items-start'>
                <div>
                    <p id='title'>{title}</p>
                    <p id='subtext'>{subtext}</p>
                </div>
                {headerEnd}
            </div>
            {children}
        </div>
    );
}

export default SwiperCard;