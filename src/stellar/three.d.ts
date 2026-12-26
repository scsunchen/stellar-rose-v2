declare module "three" {
  export class Vector3 {
    constructor(x?: number, y?: number, z?: number);
    x: number;
    y: number;
    z: number;
    set(x: number, y: number, z: number): this;
    setScalar(s: number): this;
    copy(v: Vector3): this;
    clone(): Vector3;
    add(v: Vector3): this;
    addScaledVector(v: Vector3, s: number): this;
    sub(v: Vector3): this;
    subVectors(a: Vector3, b: Vector3): this;
    multiplyScalar(s: number): this;
    normalize(): this;
    lengthSq(): number;
    length(): number;
    dot(v: Vector3): number;
    cross(v: Vector3): this;
    crossVectors(a: Vector3, b: Vector3): this;
    applyAxisAngle(axis: Vector3, angle: number): this;
    applyMatrix4(m: Matrix4): this;
    transformDirection(m: Matrix4): this;
    lerp(v: Vector3, a: number): this;
    distanceTo(v: Vector3): number;
  }
  export class Vector2 {
    constructor(x?: number, y?: number);
    x: number;
    y: number;
    set(x: number, y: number): this;
  }
  export class Color {
    constructor(color?: string | number);
    set(color: string | number): this;
    copy(c: Color): this;
  }
  export class Matrix4 {
    makeBasis(x: Vector3, y: Vector3, z: Vector3): this;
  }
  export class Quaternion {
    setFromRotationMatrix(m: Matrix4): this;
  }
  export class Object3D {
    position: Vector3;
    quaternion: Quaternion;
    rotation: { order: string; x: number; y: number; z: number };
    scale: Vector3;
    matrixWorld: Matrix4;
    renderOrder: number;
    frustumCulled: boolean;
    visible: boolean;
    add(...objects: Object3D[]): this;
    updateWorldMatrix(updateParents: boolean, updateChildren: boolean): void;
  }
  export class Scene extends Object3D {}
  export class Group extends Object3D {}
  export class BufferAttribute {
    constructor(array: ArrayLike<number>, itemSize: number);
    array: ArrayLike<number>;
    needsUpdate: boolean;
    count: number;
    getX(i: number): number;
    getY(i: number): number;
    setXYZ(i: number, x: number, y: number, z: number): this;
  }
  export class BufferGeometry {
    setAttribute(name: string, attribute: BufferAttribute): this;
    setIndex(index: number[]): this;
    computeBoundingSphere(): void;
    computeVertexNormals(): void;
    attributes: { position: BufferAttribute };
    getAttribute(name: string): BufferAttribute;
    translate(x: number, y: number, z: number): this;
  }
  export class Material {
    dispose(): void;
  }
  export interface IUniform<T = unknown> {
    value: T;
  }
  export type ShaderMaterialParameters = {
    vertexShader?: string;
    fragmentShader?: string;
    uniforms?: Record<string, IUniform>;
    transparent?: boolean;
    depthWrite?: boolean;
    depthTest?: boolean;
    side?: number;
    blending?: number;
  };
  export class ShaderMaterial extends Material {
    constructor(params?: ShaderMaterialParameters);
    uniforms: Record<string, IUniform>;
  }
  export class SpriteMaterial extends Material {
    constructor(params?: object);
    color: Color;
    opacity: number;
  }
  export class Mesh extends Object3D {
    constructor(geometry?: BufferGeometry, material?: Material);
    geometry: BufferGeometry;
    material: Material;
  }
  export class Points extends Object3D {
    constructor(geometry?: BufferGeometry, material?: Material);
    geometry: BufferGeometry;
    material: Material;
  }
  export class Sprite extends Object3D {
    constructor(material?: SpriteMaterial);
    material: SpriteMaterial;
  }
  export class Curve<T extends Vector3> {
    getPointAt(u: number, optionalTarget?: T): T;
    getTangentAt(u: number, optionalTarget?: T): T;
  }
  export class CatmullRomCurve3 extends Curve<Vector3> {
    constructor(points?: Vector3[], closed?: boolean, curveType?: string, tension?: number);
  }
  export class PerspectiveCamera {
    constructor(fov?: number, aspect?: number, near?: number, far?: number);
    aspect: number;
    position: Vector3;
    lookAt(target: Vector3): void;
    updateProjectionMatrix(): void;
    setViewOffset(fullWidth: number, fullHeight: number, x: number, y: number, width: number, height: number): void;
  }
  export class OrthographicCamera {
    constructor(left: number, right: number, top: number, bottom: number, near?: number, far?: number);
  }
  export class WebGLRenderTarget {
    constructor(width: number, height: number, options?: RenderTargetOptions);
    texture: { colorSpace: string };
    width: number;
    height: number;
    dispose(): void;
  }
  export type TextureDataType = number;
  export type RenderTargetOptions = {
    type?: TextureDataType;
    depthBuffer?: boolean;
    magFilter?: number;
    minFilter?: number;
    format?: number;
  };
  export class Texture {
    colorSpace: string;
    wrapS: number;
    wrapT: number;
    magFilter: number;
    minFilter: number;
    needsUpdate: boolean;
  }
  export class DataTexture extends Texture {
    constructor(data: ArrayBufferView, width: number, height: number, format?: number);
  }
  export class CanvasTexture extends Texture {
    constructor(canvas: HTMLCanvasElement);
  }
  export class Raycaster {
    setFromCamera(coords: Vector2, camera: PerspectiveCamera): void;
    ray: { at(t: number, target?: Vector3): Vector3 };
  }
  export class WebGLRenderer {
    constructor(params?: object);
    domElement: HTMLCanvasElement;
    outputColorSpace: string;
    toneMapping: number;
    autoClear: boolean;
    setClearColor(color: number, alpha?: number): void;
    setPixelRatio(value: number): void;
    setSize(width: number, height: number, updateStyle?: boolean): void;
    setRenderTarget(target: WebGLRenderTarget | null): void;
    clear(): void;
    render(scene: Object3D | Mesh, camera: PerspectiveCamera | OrthographicCamera): void;
    setAnimationLoop(callback: ((time: number) => void) | null): void;
    dispose(): void;
  }
  export class SphereGeometry extends BufferGeometry {
    constructor(radius?: number, widthSegments?: number, heightSegments?: number);
  }
  export class CircleGeometry extends BufferGeometry {
    constructor(radius?: number, segments?: number);
  }
  export class CylinderGeometry extends BufferGeometry {
    constructor(radiusTop?: number, radiusBottom?: number, height?: number, radialSegments?: number, heightSegments?: number);
  }
  export class PlaneGeometry extends BufferGeometry {
    constructor(width?: number, height?: number, widthSegments?: number, heightSegments?: number);
  }
  export const FrontSide: number;
  export const BackSide: number;
  export const DoubleSide: number;
  export const AdditiveBlending: number;
  export const LinearFilter: number;
  export const LinearSRGBColorSpace: string;
  export const NoColorSpace: string;
  export const NoToneMapping: number;
  export const HalfFloatType: number;
  export const UnsignedByteType: number;
  export const RGBAFormat: number;
  export const RepeatWrapping: number;
}
