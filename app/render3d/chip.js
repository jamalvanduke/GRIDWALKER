// Without a graphics chip the processor draws every 3D frame, which can take seconds and freeze the app.
// Tests set this key to run the 3D anyway.
const forced = () => { try { return localStorage.getItem('gridwalkers-3d') == '1'; } catch { return false; } };

/** Gives the renderer back and throws when the device has no graphics chip. */
export function needChip(renderer) {
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
  if (!info || !/swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) || forced()) return;
  renderer.dispose(); renderer.forceContextLoss(); throw new Error('software renderer');
}
