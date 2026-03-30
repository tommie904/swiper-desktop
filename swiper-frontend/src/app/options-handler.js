const settingsName = 'swiper-user-settings'

const defaultSettings = {
    height: 1080,
    preferredCodec: 'libx264',
    videoUnmuted: true,
    embedMetadata: true,
    titleFormat: 'normal',
    videoExtension: 'mp4',
    audioCodec: 'opus',
    audioExtension: 'mp3',
    audioOnly: false,
    audioQuality: 0,
    disablePostProcessing: false,
    autoDownload: true
}

export async function verifyExistance() {
    if (typeof window === 'undefined') return;
    if (!localStorage.getItem(settingsName)) {
        localStorage.setItem(settingsName,
            JSON.stringify(defaultSettings)
        )
    }
}

export async function modifySettings(key, value) {
    // Verify 
    await verifyExistance()

    // Modify
    var settingsObject = localStorage.getItem(settingsName)
    if(settingsObject){
        var settings = JSON.parse(settingsObject)
        var clone = settings
        clone[key] = value
        localStorage.setItem(settingsName, 
            JSON.stringify(clone)
        )
    }
}

export function getSettingsValue(key) {
    if (typeof window === 'undefined') return defaultSettings[key];
    // Verify 
    verifyExistance()

    // Modify
    var settingsObject = localStorage.getItem(settingsName)
    settingsObject = JSON.parse(settingsObject)
    console.log(settingsObject)
    if(settingsObject){
        return settingsObject[key]
    }
    return defaultSettings[key];
}

export async function getSettingsObject() {
    // Verify 
    await verifyExistance()

    // Modify
    var settingsObject = localStorage.getItem(settingsName)
    if(settingsObject){
        //alert(JSON.stringify(settingsObject))
        return JSON.parse(settingsObject)
    }
}