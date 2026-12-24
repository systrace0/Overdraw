import {
  HalfFloatType,
  NearestFilter,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type Camera,
  type Scene,
  type WebGLRenderer,
} from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

export interface DitherLook {
  /** Height of the rendered picture in pixels. It is scaled up to the screen without smoothing. */
  readonly lines: number;
  readonly brightnessSteps: number;
}

/** Renders a scene in low resolution, with a dither pattern in place of smooth gradients. */
export class DitherRenderer {
  private readonly target = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    magFilter: NearestFilter,
    minFilter: NearestFilter,
  });
  private readonly material = new ShaderMaterial({
    uniforms: {
      picture: { value: this.target.texture },
      pictureSize: { value: new Vector2() },
      visibleSize: { value: new Vector2() },
      brightnessSteps: { value: 1 },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    depthTest: false,
    depthWrite: false,
  });
  private readonly quad = new FullScreenQuad(this.material);
  private readonly screen = new Vector2();

  render(renderer: WebGLRenderer, scene: Scene, camera: Camera, look: DitherLook) {
    const { width, height } = renderer.getDrawingBufferSize(this.screen);
    // Whole screen pixels only. Otherwise some picture pixels would be wider than others.
    const pixelSize = Math.max(1, Math.round(height / look.lines));
    const columns = Math.ceil(width / pixelSize);
    const lines = Math.ceil(height / pixelSize);
    this.target.setSize(columns, lines);

    const { uniforms } = this.material;
    uniforms.pictureSize?.value.set(columns, lines);
    uniforms.visibleSize?.value.set(width / pixelSize, height / pixelSize);
    if (uniforms.brightnessSteps) uniforms.brightnessSteps.value = look.brightnessSteps;

    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    this.quad.render(renderer);
  }

  dispose() {
    this.target.dispose();
    this.material.dispose();
    this.quad.dispose();
  }
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  // The reference has muted colors.
  #define SATURATION 0.8

  uniform sampler2D picture;
  uniform vec2 pictureSize;
  uniform vec2 visibleSize;
  uniform float brightnessSteps;
  varying vec2 vUv;

  // Threshold of a 4 x 4 Bayer matrix, from 0 to 15/16.
  float bayer2(vec2 a) {
    a = floor(a);
    return fract(a.x / 2.0 + a.y * a.y * 0.75);
  }
  float bayer4(vec2 a) {
    return bayer2(0.5 * a) * 0.25 + bayer2(a);
  }

  void main() {
    vec2 pixel = floor(vUv * visibleSize);
    gl_FragColor = texture2D(picture, (pixel + 0.5) / pictureSize);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>

    // Near black becomes black, so that the dark parts of the room do not turn into noise.
    vec3 color = max(gl_FragColor.rgb - 0.035, 0.0) / 0.965;
    float gray = dot(color, vec3(0.3, 0.59, 0.11));
    color = mix(vec3(gray), color, SATURATION);

    // Step the brightness and keep the hue. Stepping each channel puts green dots into red.
    float brightness = max(color.r, max(color.g, color.b));
    float threshold = bayer4(pixel) + 1.0 / 32.0;
    float stepped = floor(brightness * brightnessSteps + threshold) / brightnessSteps;
    gl_FragColor = vec4(color * stepped / max(brightness, 0.001), 1.0);
  }
`;
