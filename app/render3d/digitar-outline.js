// The painted contour: the same skinned shape drawn once more, back faces only, pushed out by a fixed share of the screen.
// Fighters and Hexlings both use it; `pre` and `cut` let a creature keep its own sway and break-up.
import * as THREE from '../vendor/three/three.module.min.js';

export function outlineMaterial({ colour = '#03050c', width = .0062, uniforms = {}, head = '', pre = '', fragHead = '', cut = '' } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uEdge: { value: new THREE.Color(colour) }, uWidth: { value: width } }, side: THREE.BackSide,
    vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      uniform float uWidth; varying vec3 vB; ${head}
      void main() {
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        ${pre}
        #include <skinning_vertex>
        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.);
        vec3 n = normalize(normalMatrix * objectNormal);
        gl_Position.xy += n.xy / max(length(n.xy), .35) * uWidth * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.) * gl_Position.w;
        gl_Position.z += .0004 * gl_Position.w; vB = position;
      }`,
    fragmentShader: `uniform vec3 uEdge; varying vec3 vB; ${fragHead}
      void main() { ${cut} gl_FragColor = vec4(uEdge, 1.); }`
  });
}
