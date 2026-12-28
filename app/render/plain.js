// Import this before anything that makes a canvas.
// A browser may send 2D drawing to the graphics chip even when that chip is only imitated. On the Android emulator
// that crashed the whole device a few seconds into a battle. There, the processor draws every 2D canvas directly.
import { forced, imitated } from '../render3d/chip.js';

const gl = document.createElement('canvas').getContext('webgl');
export const plain = (!gl || imitated(gl)) && !forced();
gl?.getExtension('WEBGL_lose_context')?.loseContext();

if (plain) {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, options) {
    return get.call(this, type, type == '2d' ? { ...options, willReadFrequently: true } : options);
  };
}
