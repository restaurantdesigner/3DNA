// Minimal planar mirror: renders the scene from the camera mirrored in the mirror plane into a texture,
// projected back onto the plane with a texture matrix (oblique near-plane clipping keeps objects behind the mirror out).
import * as THREE from 'three';

export class PlanarMirror extends THREE.Mesh {
  constructor(geometry, { textureWidth = 512, textureHeight = 512, color = 0xc4c8cc, clipBias = 0.003 } = {}) {
    const rt = new THREE.WebGLRenderTarget(textureWidth, textureHeight, { type: THREE.HalfFloatType, samples: 4 });
    const textureMatrix = new THREE.Matrix4();
    const material = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: rt.texture }, color: { value: new THREE.Color(color) }, textureMatrix: { value: textureMatrix } },
      vertexShader: /* glsl */`
        uniform mat4 textureMatrix; varying vec4 vUv;
        void main() { vUv = textureMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */`
        uniform vec3 color; uniform sampler2D tDiffuse; varying vec4 vUv;
        void main() { vec4 base = texture2DProj(tDiffuse, vUv); gl_FragColor = vec4(base.rgb * color, 1.0); }`,
    });
    super(geometry, material);
    this.isMirror = true;
    const plane = new THREE.Plane(), normal = new THREE.Vector3(), mirrorPos = new THREE.Vector3(), camPos = new THREE.Vector3();
    const rotM = new THREE.Matrix4(), look = new THREE.Vector3(0, 0, -1), clip = new THREE.Vector4(), view = new THREE.Vector3(), target = new THREE.Vector3(), q = new THREE.Vector4();
    const vcam = new THREE.PerspectiveCamera();
    this.onBeforeRender = (renderer, scene, camera) => {
      mirrorPos.setFromMatrixPosition(this.matrixWorld); camPos.setFromMatrixPosition(camera.matrixWorld);
      rotM.extractRotation(this.matrixWorld); normal.set(0, 0, 1).applyMatrix4(rotM);
      view.subVectors(mirrorPos, camPos); if (view.dot(normal) > 0) return; // camera behind the mirror
      view.reflect(normal).negate().add(mirrorPos);
      rotM.extractRotation(camera.matrixWorld); look.set(0, 0, -1).applyMatrix4(rotM).add(camPos);
      target.subVectors(mirrorPos, look).reflect(normal).negate().add(mirrorPos);
      vcam.position.copy(view); vcam.up.set(0, 1, 0).applyMatrix4(rotM).reflect(normal); vcam.lookAt(target);
      vcam.far = camera.far; vcam.updateMatrixWorld(); vcam.projectionMatrix.copy(camera.projectionMatrix);
      textureMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
      textureMatrix.multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse).multiply(this.matrixWorld);
      // oblique clipping plane = mirror plane
      plane.setFromNormalAndCoplanarPoint(normal, mirrorPos); plane.applyMatrix4(vcam.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const pm = vcam.projectionMatrix;
      q.x = (Math.sign(clip.x) + pm.elements[8]) / pm.elements[0]; q.y = (Math.sign(clip.y) + pm.elements[9]) / pm.elements[5];
      q.z = -1.0; q.w = (1.0 + pm.elements[10]) / pm.elements[14];
      clip.multiplyScalar(2.0 / clip.dot(q));
      pm.elements[2] = clip.x; pm.elements[6] = clip.y; pm.elements[10] = clip.z + 1.0 - clipBias; pm.elements[14] = clip.w;
      this.visible = false;
      const prevRT = renderer.getRenderTarget(), prevXr = renderer.xr.enabled, prevShadow = renderer.shadowMap.autoUpdate;
      renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(rt); renderer.state.buffers.depth.setMask(true);
      if (renderer.autoClear === false) renderer.clear();
      renderer.render(scene, vcam);
      renderer.xr.enabled = prevXr; renderer.shadowMap.autoUpdate = prevShadow; renderer.setRenderTarget(prevRT);
      const vp = camera.viewport; if (vp !== undefined) renderer.state.viewport(vp);
      this.visible = true;
    };
  }
}
