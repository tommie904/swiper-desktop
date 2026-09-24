'use client'

import { permissionRegistry } from './registry'

// Read one permission's current state without prompting.
export function getPermissionState(id) {
    const entry = permissionRegistry.find((p) => p.id === id)
    return entry ? entry.check() : 'unsupported'
}

// Snapshot of every registered permission, for rendering the first-run screen.
export function getPermissionStates() {
    return permissionRegistry.map((p) => ({
        id: p.id,
        nameKey: p.nameKey,
        descriptionKey: p.descriptionKey,
        required: !!p.required,
        state: p.check(),
    }))
}

// Prompt for a single permission, returns its resolved state.
export async function requestPermission(id) {
    const entry = permissionRegistry.find((p) => p.id === id)
    if (!entry) return 'unsupported'
    return entry.request()
}

// Prompt for everything still in the 'prompt' state, in order.
export async function requestAllPermissions() {
    const results = {}
    for (const entry of permissionRegistry) {
        results[entry.id] = entry.check() === 'prompt' ? await entry.request() : entry.check()
    }
    return results
}

// True once no permission is unresolved and every required one is granted.
export function allPermissionsHandled() {
    return getPermissionStates().every(
        (p) => p.state !== 'prompt' && (!p.required || p.state === 'granted')
    )
}
