// Instagram

import { SwiperFile } from "../objects/file_object";
import { SwiperModule } from "../objects/module_object";

// Module object
let InstagramModule = new SwiperModule()

// Modify
InstagramModule.serviceName = "instagram" // Service name
InstagramModule.serviceFavicon = ""; // Path to favicon
InstagramModule.moduleVersion = 1; // Module version number
InstagramModule.moduleDescription = ""; // Description of the module
InstagramModule.moduleAuthor = "uzo"; // Author of the module
InstagramModule.preSelectors = []; // Selectors ran before extract is used

// Misc functions

/* Extract function */
InstagramModule.extract = function (inputUrl, playwright, parser) {

}

// Return module object
export default InstagramModule