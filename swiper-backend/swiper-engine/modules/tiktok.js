// TikTok

import { SwiperFile } from "../objects/file_object";
import { SwiperModule } from "../objects/module_object";

// Module object
let TikTokModule = new SwiperModule()

// Modify
TikTokModule.serviceName = "tiktok" // Service name
TikTokModule.serviceFavicon = ""; // Path to favicon
TikTokModule.moduleVersion = 1; // Module version number
TikTokModule.moduleDescription = ""; // Description of the module
TikTokModule.moduleAuthor = "uzo"; // Author of the module
TikTokModule.preSelectors = []; // Selectors ran before extract is used

// Misc functions

/* Extract function */
TikTokModule.extract = function (inputUrl, playwright, parser) {

}

// Return module object
export default TikTokModule