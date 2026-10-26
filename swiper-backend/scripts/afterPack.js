const fs = require('node:fs')
const path = require('node:path')
const { Arch } = require('electron-builder')
const { binaryArchs } = require('./binary-arch')

// every file the platform's extraResources put under lib/ (yt-dlp, ffmpeg, ffprobe)
function bundledBinaries(packager) {
    return (packager.platformSpecificBuildOptions.extraResources ?? [])
        .filter((resource) => resource.to?.startsWith('lib/'))
        .flatMap((resource) => (resource.filter ?? []).map((name) => path.join(resource.to, name)))
}

// chmod here since appimage/dmg are read-only once installed. also fail the build on a missing
// or wrong-arch binary (ffmpeg-static / ffprobe only install the build machine's arch)
module.exports = async function afterPack(context) {
    const { packager, electronPlatformName: platform, appOutDir } = context
    const arch = Arch[context.arch]
    const resourcesDir = platform === 'darwin'
        ? path.join(appOutDir, `${packager.appInfo.productFilename}.app`, 'Contents', 'Resources')
        : path.join(appOutDir, 'resources')
    const wanted = arch === 'universal' ? ['x64', 'arm64'] : [arch]

    const problems = []
    for (const relative of bundledBinaries(packager)) {
        const filePath = path.join(resourcesDir, relative)
        if (!fs.existsSync(filePath)) {
            problems.push(`${relative} is missing`)
            continue
        }
        if (platform !== 'win32') fs.chmodSync(filePath, 0o755)

        const archs = binaryArchs(filePath)
        if (!wanted.every((a) => archs.includes(a))) {
            problems.push(`${relative} is ${archs.join('+') || 'an unknown format'}, expected ${wanted.join('+')}`)
        }
    }

    if (problems.length) {
        throw new Error(`bundled binaries don't match ${platform}-${arch}:\n  ${problems.join('\n  ')}\n` +
            'build each arch on a machine of that arch, after npm install there')
    }
}
