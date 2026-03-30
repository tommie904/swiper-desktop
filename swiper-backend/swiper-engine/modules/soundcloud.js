// Soundcloud

import { SwiperFile } from "../objects/file_object";
import { SwiperModule } from "../objects/module_object";

// Module object
let SoundcloudModule = new SwiperModule()

// Modify
SoundcloudModule.serviceName = "soundcloud" // Service name
SoundcloudModule.serviceFavicon = ""; // Path to favicon
SoundcloudModule.moduleVersion = 1; // Module version number
SoundcloudModule.moduleDescription = ""; // Description of the module
SoundcloudModule.moduleAuthor = "uzo"; // Author of the module
SoundcloudModule.preSelectors = []; // Selectors ran before extract is used

// Misc functions

/* Extract function */
SoundcloudModule.extract = function (inputUrl, playwright, parser) {

}

// Return module object
export default SoundcloudModule