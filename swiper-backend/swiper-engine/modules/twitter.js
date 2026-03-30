// Twitter

import { SwiperFile } from "../objects/file_object";
import { SwiperModule } from "../objects/module_object";

// Module object
let TwitterModule = new SwiperModule()

// Modify
TwitterModule.serviceName = "twitter / x" // Service name
TwitterModule.serviceFavicon = ""; // Path to favicon
TwitterModule.moduleVersion = 1; // Module version number
TwitterModule.moduleDescription = ""; // Description of the module
TwitterModule.moduleAuthor = "uzo"; // Author of the module
TwitterModule.preSelectors = []; // Selectors ran before extract is used

// Misc functions

/* Extract function */
TwitterModule.extract = function (inputUrl, playwright, parser) {

}

// Return module object
export default TwitterModule