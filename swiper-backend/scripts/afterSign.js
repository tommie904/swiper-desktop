const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

// No paid Apple Developer account, so notarization isn't possible; ad-hoc signing at least
// softens Gatekeeper's hard "damaged" block down to the bypassable "unidentified developer" warning
module.exports = async function afterSign(context) {
    if (context.electronPlatformName !== 'darwin') return

    const appName = `${context.packager.appInfo.productFilename}.app`
    const appPath = path.join(context.appOutDir, appName)

    // Signing in place loses the race against iCloud/Spotlight re-tagging files with FinderInfo
    // mid-sign when the project lives in a synced folder; signing a copy outside it sidesteps that
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'swiper-sign-'))
    const tmpAppPath = path.join(tmpDir, appName)
    try {
        execFileSync('ditto', [appPath, tmpAppPath], { stdio: 'inherit' })
        execFileSync('xattr', ['-cr', tmpAppPath], { stdio: 'inherit' })
        execFileSync('codesign', ['--force', '--deep', '--sign', '-', tmpAppPath], { stdio: 'inherit' })
        fs.rmSync(appPath, { recursive: true, force: true })
        execFileSync('ditto', [tmpAppPath, appPath], { stdio: 'inherit' })
    } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true })
    }
}
