import { FilesetResolver, GestureRecognizer } from '@mediapipe/tasks-vision'
import simdLoader from '@mediapipe/tasks-vision/vision_wasm_internal.js?url'
import simdBinary from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url'
import scalarLoader from '@mediapipe/tasks-vision/vision_wasm_nosimd_internal.js?url'
import scalarBinary from '@mediapipe/tasks-vision/vision_wasm_nosimd_internal.wasm?url'

export async function createRecognizer(modelAssetPath) {
  const simd = await FilesetResolver.isSimdSupported()
  return GestureRecognizer.createFromOptions({
    wasmLoaderPath: simd ? simdLoader : scalarLoader,
    wasmBinaryPath: simd ? simdBinary : scalarBinary,
  }, {
    baseOptions: { modelAssetPath },
    runningMode: 'VIDEO',
    numHands: 1,
  })
}
