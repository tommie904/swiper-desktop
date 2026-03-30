// Newgrounds

import { SwiperFile } from "../objects/file_object";
import { SwiperModule } from "../objects/module_object";

// Module object
let NewgroundsModule = new SwiperModule()

// Modify
NewgroundsModule.serviceName = "newgrounds" // Service name
NewgroundsModule.serviceFavicon = ""; // Path to favicon
NewgroundsModule.moduleVersion = 1; // Module version number
NewgroundsModule.moduleDescription = ""; // Description of the module
NewgroundsModule.moduleAuthor = "uzo"; // Author of the module
NewgroundsModule.preSelectors = []; // Selectors ran before extract is used

// Misc functions

/* Extract function */
NewgroundsModule.extract = function (inputUrl, playwright, parser) {

}

// Return module object
export default NewgroundsModule