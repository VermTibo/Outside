import { assessSky, skyLabels, otherLabels } from './sky-classification';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import type { RawImage, ZeroShotImageClassificationPipeline } from '@huggingface/transformers';

// Keep the native ONNX runtime in Node, outside Metro's client and server bundles.
const nodeRequire = createRequire(join(process.cwd(), 'package.json'));
let model: Promise<ZeroShotImageClassificationPipeline> | undefined;

export async function validateSkyImage(base64: string): Promise<boolean> {
  const transformers = nodeRequire('@huggingface/transformers') as typeof import('@huggingface/transformers');
  transformers.env.cacheDir = join(process.cwd(), '.cache', 'sky-model');
  if (!model) {
    model = transformers.pipeline('zero-shot-image-classification', 'Xenova/clip-vit-base-patch32', { dtype: 'q8', device: 'cpu' })
      .catch((error: unknown) => { model = undefined; throw error; });
  }
  const classifier = await model;
  const image: RawImage = await transformers.RawImage.fromBlob(new Blob([new Uint8Array(Buffer.from(base64, 'base64'))]));
  // CLIP's default centre crop drops the top of tall phone photos. Fit the
  // entire image into its square input, then check the upper sky region if needed.
  const fullFrame = await image.clone().resize(224, 224);
  const results = await classifier(fullFrame, [...skyLabels, ...otherLabels]);
  if (assessSky(results)) return true;
  // Require some sky evidence before trying a different framing; do not turn
  // confident indoor/object classifications into sky based on a small patch.
  const skyScore = results.filter(result => skyLabels.includes(result.label)).reduce((sum, result) => sum + result.score, 0);
  if (skyScore < 0.3) return false;
  const upperFrame: RawImage = await image.clone().crop([0, 0, image.width - 1, Math.floor(image.height * 0.7) - 1]);
  const upperResults = await classifier(await upperFrame.resize(224, 224), [...skyLabels, ...otherLabels]);
  return assessSky(upperResults);
}
