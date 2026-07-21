// Types that define file preparation statuses
const DELIVERY_TYPE = {
    segmented: 'segmented',
    fragmented: 'fragmented',
    normal: 'normal'
}

// Define file class
class SwiperFile {
    // File metadata
    id = null;
    fileName = "serviceName"; // File name
    mediaTitle = ""; // Media title from online service
    mediaAuthor = 1; // Author of media
    mediaDescription = ""; // Description of media from online service
    mediaType = ""; // Media type from online service
    mediaDeliveryType = DELIVERY_TYPE.normal; // Original state of source
    directPath = ""; // Direct path the file
    resolution = {
        width: 0,
        height: 0
    }

    // Construct
    constructor(fileName, mediaTitle, mediaAuthor, mediaDescription, directPath, width, height) {
        this.fileName = fileName
        this.mediaTitle = mediaTitle
        this.mediaAuthor = mediaAuthor
        this.mediaDescription = mediaDescription
        this.directPath = directPath
        this.resolution.width = width
        this.resolution.height = height
    }
}

export { SwiperFile }