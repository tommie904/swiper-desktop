// Smart module used for middleware fallback functionality (calls to yt-dlp method if this fails)

import { SwiperFile } from "../objects/file_object";
import { SwiperModule } from "../objects/module_object";

// Module object
let defaultModule = new SwiperModule()

// Modify
defaultModule.serviceName = "default" // Service name
defaultModule.serviceFavicon = ""; // Path to favicon
defaultModule.moduleVersion = 1; // Module version number
defaultModule.moduleDescription = ""; // Description of the module
defaultModule.moduleAuthor = "uzo"; // Author of the module
defaultModule.preSelectors = []; // Selectors ran before extract is used

// Misc functions

/* Extract function */
defaultModule.extract = function (inputUrl, playwright, parser) {

}

// Return module object
export default defaultModule