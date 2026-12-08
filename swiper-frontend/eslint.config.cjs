const nextCoreWebVitals = require('eslint-config-next/core-web-vitals')

module.exports = [
    ...nextCoreWebVitals,
    {
        rules: {
            // catch dead imports/vars before they pile up (warn so it never blocks a build)
            'no-unused-vars': ['warn', { args: 'none', ignoreRestSiblings: true }],
        },
    },
]
