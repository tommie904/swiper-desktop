import { platform } from 'process';
import path from 'path';

// workaround for __dirname, cant define it normally in this module
const __dirname = path.resolve();

// Is object empty ?
function isEmpty(obj) {
    return Object.keys(obj).length === 0;
}

// Get the correct yt dlp binary path
export function getYtDlpBinary() {
    switch(platform) {
        case 'darwin':
            return path.join(__dirname, "swiper-backend", "../lib/yt-dlp/yt-dlp_macos")
        case 'win32':
            return path.join(__dirname, "swiper-backend","../lib/yt-dlp/yt-dlp.exe")
        case 'linux':
            return path.join(__dirname, "swiper-backend","../lib/yt-dlp/yt-dlp_linux")
        default:
            return null
    }
}