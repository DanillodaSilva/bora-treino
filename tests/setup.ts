import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'

if (typeof Element !== 'undefined') Element.prototype.setPointerCapture ??= () => {}
