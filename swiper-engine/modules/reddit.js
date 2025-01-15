// Reddit

import { SwiperFile } from "../objects/file_object";
import { SwiperModule } from "../objects/module_object";

// Module object
let RedditModule = new SwiperModule()

// Modify
RedditModule.serviceName = "reddit" // Service name
RedditModule.serviceFavicon = ""; // Path to favicon
RedditModule.moduleVersion = 1; // Module version number
RedditModule.moduleDescription = ""; // Description of the module
RedditModule.moduleAuthor = "uzo"; // Author of the module
RedditModule.preSelectors = []; // Selectors ran before extract is used

// Misc functions

/* Extract function */
RedditModule.extract = function (inputUrl, playwright, parser) {

}

// Return module object
export default RedditModule