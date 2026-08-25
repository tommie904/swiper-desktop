import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import Data from "../../src/app/programdata.json";
import { animate } from "motion";
import { getSettingsValue } from "../../utils/options-handler";

const SPLASH_SESSION_KEY = "swiper-splash-shown";

const SplashScreen = () => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        if (getSettingsValue('skipSplashScreen')) return;
        if (sessionStorage.getItem(SPLASH_SESSION_KEY) === "1") return;
        setIsVisible(true);
    }, []);

    // easing
    const easeInOutExpo = [0.45, 0, 0.55, 1];
    const easeOutExpo = [0.16, 1, 0.3, 1];

    useEffect(() => {
    if (!isVisible) return;

    const bodyTween = animate(
        "#swiper-children",
        {
            scale: [0.985, 1],
            opacity: [0, 1],
            filter: ['grayscale(100%)', 'grayscale(0%)'],
        },
        {
            duration: 1.2,
            ease: easeInOutExpo,
            //repeat: 1,
            //repeatType: "reverse",
            delay: 0.72
        }
    );

    return () => bodyTween.stop();
}, [isVisible]);

    if (!isVisible) return null;

    return (
        <div id="splash-container" className="fixed top-0 left-0 z-[100] flex w-screen h-screen items-center justify-center select-none ">
            <motion.div
                animate={{
                    backdropFilter: "blur(8px)",
                    WebkitBackdropFilter: "blur(12px)"
                }}
                initial={{
                    backdropFilter: "blur(0px)",
                    WebkitBackdropFilter: "blur(0px)"
                }}
                transition={{
                    ease: easeOutExpo, duration:.4,
                    repeat: 1,
                    repeatType: "reverse", repeatDelay: .6
                }}
                className="absolute inset-0 bg-transparent"
            />

            <motion.div
                animate={{ opacity: 0.8, y: 0 }}
                initial={{ opacity: 0 }}
                transition={{ delay: .12, duration: .4, ease: easeOutExpo,
                    repeat: 1,
                    repeatType: "reverse", repeatDelay: .6 }}
                onAnimationComplete={() => {
                    sessionStorage.setItem(SPLASH_SESSION_KEY, "1");
                    setIsVisible(false);
                }}
                style={{ background: 'rgba(0,0,0,0.9)' }}
                className="absolute inset-0 flex flex-col items-center justify-center gap-2"
            >
                <motion.p animate={{ opacity: 0.8, y: 0, scale: 1, filter: 'blur(0px)'  }}
                    initial={{ opacity: 0, y:14, scale: 1.2, filter: 'blur(4px)'  }}
                    transition={{
                        delay: .28, ease: "circOut", duration: .6,
                        repeat: 1,
                        repeatType: "reverse" , repeatDelay: .28
                    }} className="font-black text-2xl">{Data.programName}</motion.p>
                <motion.p 
                animate={{ opacity: 0.4, y: 0, scale: 1, filter: 'blur(0px)'  }}
                    initial={{ opacity: 0, y: 12, scale: .75, filter: 'blur(4px)' }}
                    transition={{
                        delay: .16, ease: "circOut", duration: .6,
                        repeat: 1,
                        repeatType: "reverse", repeatDelay: .28
                    }} className="font-light text-sm opacity-25">Build {Data.frontendVersion}</motion.p>
            </motion.div>

        </div>
    );
};
export default React.memo(SplashScreen, () => true);
// export default SplashScreen;