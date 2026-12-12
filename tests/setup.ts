import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { configure } from '@testing-library/react'

configure({ asyncUtilTimeout: 4000 })

if (typeof Element !== 'undefined') Element.prototype.setPointerCapture ??= () => {}
