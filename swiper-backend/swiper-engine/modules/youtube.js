// Youtube

import { SwiperFile } from "../objects/file_object";
import { SwiperModule } from "../objects/module_object";

// Module object
let YoutubeModule = new SwiperModule()

// Modify
YoutubeModule.serviceName = "youtube" // Service name
YoutubeModule.serviceFavicon = ""; // Path to favicon
YoutubeModule.moduleVersion = 1; // Module version number
YoutubeModule.moduleDescription = ""; // Description of the module
YoutubeModule.moduleAuthor = "uzo"; // Author of the module
YoutubeModule.preSelectors = []; // Selectors ran before extract is used

// Misc functions

/* Extract function */
YoutubeModule.extract = function (inputUrl, playwright, parser) {

}

// Return module object
export default YoutubeModule