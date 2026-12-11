// Serve the dotLottie renderer from the dev server instead of the public CDN,
// so tests and stories run offline and don't depend on a third party.
import wasmUrl from '@lottiefiles/dotlottie-web/dotlottie-player.wasm?url';

import { setWasmUrl } from '../src/lottie';

setWasmUrl(wasmUrl);
