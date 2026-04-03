import '../../src/app/globals.css'
import './SwiperCard.css'

const SwiperCard = ({title, subtext, children, style, className}) => {
    return (
        <div id='swiper-card' style={style} className={ `${className} transition-all swiper-card flex gap-2 flex-col rounded-[.5rem] `}>
            <div className='mb-4'>
                <p id='title'>{title}</p>
                <p id='subtext'>{subtext}</p>
            </div>
            {children}
        </div>
    );
}

export default SwiperCard;