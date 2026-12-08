'use client'

import { permissionRegistry } from './registry'

// read one permission's current state without prompting
export function getPermissionState(id) {
    const entry = permissionRegistry.find((p) => p.id === id)
    return entry ? entry.check() : 'unsupported'
}
