// Define module class
class SwiperModule {
    /* Module metadata */
    serviceName = "serviceName"; // Service name
    serviceFavicon = ""; // Path to favicon
    moduleVersion = 1; // Module version number
    moduleDescription= ""; // Description of the module
    moduleAuthor = "uzo"; // Author of the module
    preSelectors = []; // Selectors ran before extract is used

    /* Extract function */
    extract(inputUrl, playwright, parser) {

    }
}

export { SwiperModule }