import * as THREE from 'three';
import { helixPoint } from '../scene/TreeParticles.js';

const smooth = (a, b, value) => THREE.MathUtils.smoothstep(value, a, b);
const TAU = Math.PI * 2;
const FRONT_ANGLE = -Math.PI / 2;
const ROW_STAGGER = [-0.48, 0.38, -0.12, 0.48, -0.36];

/** Gold photo ornaments hung on the rotating tree, with frames shaped to the photos. */
export class HangingFrames {
  constructor(renderer, { count = 24, photos = [] } = {}) {
    this.group = new THREE.Group();
    this.items = [];
    this.resources = [];
    this.ready = [];
    this.target = new THREE.Vector3();
    this.front = new THREE.Vector3();
    const tiers = count === 15 ? [3, 3, 3, 3, 3] : [6, 6, 5, 4, 3];
    const heights = [0.15, 0.30, 0.45, 0.60, 0.75];
    const textureLoader = new THREE.TextureLoader();
    let index = 0;

    for (let row = 0; row < tiers.length; row++) {
      const [radius, , y] = helixPoint(heights[row]);
      for (let col = 0; col < tiers[row] && index < count; col++, index++) {
        const asset = typeof photos[index] === 'string' ? { src: photos[index], aspect: 1 } : photos[index];
        const frameAspect = asset?.aspect || 0.92;
        // By the time the tree is fully revealed, two photos per tier face the camera.
        const angle = FRONT_ANGLE + 0.39 + Math.PI / 3 + ROW_STAGGER[row] + col / tiers[row] * TAU;
        const ornament = this.createFrame(index, frameAspect);
        this.items.push({
          ...ornament, angle, y: y + Math.sin(index * 1.43) * 0.095, radius: radius + 0.11,
          phase: index * 1.43, revealDelay: row * 0.18 + col * 0.03,
        });
        this.group.add(ornament.pivot);
        if (asset) {
          this.ready.push(new Promise((resolve, reject) => textureLoader.load(asset.src, (texture) => {
            texture.colorSpace = THREE.SRGBColorSpace;
            const imageAspect = texture.image.width / texture.image.height;
            const framePhotoAspect = ornament.photoAspect;
            if (imageAspect > framePhotoAspect) {
              texture.repeat.x = framePhotoAspect / imageAspect;
              texture.offset.x = (1 - texture.repeat.x) / 2;
            } else {
              texture.repeat.y = imageAspect / framePhotoAspect;
              texture.offset.y = (1 - texture.repeat.y) / 2;
            }
            texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
            ornament.photo.material.map = texture;
            ornament.photo.material.color.set('#ffffff');
            ornament.photo.material.needsUpdate = true;
            this.resources.push(texture);
            resolve();
          }, undefined, reject)));
        }
      }
    }
  }

  material(color) {
    const material = new THREE.MeshBasicMaterial({
      color, side: THREE.DoubleSide, toneMapped: false, transparent: true,
      depthTest: true, depthWrite: false,
    });
    this.resources.push(material);
    return material;
  }

  plane(width, height, color, z, parent) {
    const geometry = new THREE.PlaneGeometry(width, height);
    this.resources.push(geometry);
    const mesh = new THREE.Mesh(geometry, this.material(color));
    mesh.position.z = z;
    mesh.renderOrder = parent.children.length;
    parent.add(mesh);
    return mesh;
  }

  createFrame(index, aspect) {
    const pivot = new THREE.Group();
    const body = new THREE.Group();
    pivot.add(body);

    // Follow each photo's natural orientation instead of cropping faces into one shape.
    const widthFactor = THREE.MathUtils.clamp((aspect - 0.667) / 0.666, 0, 1);
    const scale = 0.98 + (index % 3) * 0.045;
    const photoWidth = (0.55 + 0.16 * widthFactor) * scale;
    const photoHeight = photoWidth / aspect;
    const width = photoWidth + 0.095;
    const height = photoHeight + 0.188;
    body.position.y = -height * 0.20;
    this.plane(width + 0.034, height + 0.034, '#c7a263', -0.010, body);
    this.plane(width, height, '#fff8e8', 0.000, body);
    this.plane(width - 0.060, height - 0.145, '#d8cfc2', 0.003, body).position.y = 0.032;
    const photo = this.plane(photoWidth, photoHeight, '#d8d2df', 0.006, body);
    photo.position.y = 0.032;

    // A fine thread, eyelet, and small gold clip make the frame read as a hanging object.
    const top = height * 0.5;
    const string = this.plane(0.008, 0.24, '#e1c99d', -0.015, body);
    string.position.y = top + 0.115;
    const clip = this.plane(0.066, 0.10, '#d6b36d', 0.014, body);
    clip.position.y = top + 0.018;
    const eyeletGeometry = new THREE.TorusGeometry(0.021, 0.005, 6, 16);
    this.resources.push(eyeletGeometry);
    const eyelet = new THREE.Mesh(eyeletGeometry, this.material('#f4db9c'));
    eyelet.position.set(0, top + 0.235, -0.014);
    eyelet.renderOrder = 6;
    body.add(eyelet);
    const materials = [];
    body.traverse((object) => { if (object.material) materials.push(object.material); });
    return { pivot, body, photo, photoAspect: aspect, materials };
  }

  update(time, camera, revealTime) {
    camera.getWorldDirection(this.front);
    this.front.negate();
    for (const item of this.items) {
      // Match the particle shader's rotation direction to keep each frame on the tree.
      const angle = item.angle - time * 0.065;
      const x = item.radius * Math.cos(angle);
      const z = item.radius * Math.sin(angle);
      const visibility = smooth(-0.20, 0.36, (x * this.front.x + z * this.front.z) / item.radius);
      const reveal = smooth(item.revealDelay, item.revealDelay + 0.72, revealTime);
      item.pivot.position.set(x, item.y, z);
      item.pivot.lookAt(camera.position);
      item.body.rotation.z = 0.043 * Math.sin(item.phase) + 0.024 * Math.sin(time * 0.82 + item.phase);
      item.body.rotation.x = 0.03 * Math.sin(time * 0.68 + item.phase);
      item.pivot.scale.setScalar(0.58 + 0.42 * reveal);
      item.pivot.visible = visibility * reveal > 0.006;
      for (const material of item.materials) material.opacity = visibility * reveal;
    }
  }

  dispose() {
    for (const resource of this.resources) resource.dispose();
  }
}
