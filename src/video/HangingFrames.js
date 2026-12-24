import * as THREE from 'three';
import { helixPoint } from '../scene/TreeParticles.js';

const smooth = (a, b, value) => THREE.MathUtils.smoothstep(value, a, b);

/** Square photo ornaments attached to the tree, independent of the scatter gallery. */
export class HangingFrames {
  constructor(renderer, { count = 24, photos = [] } = {}) {
    this.group = new THREE.Group();
    this.items = [];
    this.resources = [];
    this.ready = [];
    this.target = new THREE.Vector3();
    this.front = new THREE.Vector3();
    const tiers = [6, 6, 5, 4, 3];
    const heights = [0.15, 0.30, 0.45, 0.60, 0.75];
    const textureLoader = new THREE.TextureLoader();
    let index = 0;

    for (let row = 0; row < tiers.length; row++) {
      const [radius, , y] = helixPoint(heights[row]);
      for (let col = 0; col < tiers[row] && index < count; col++, index++) {
        const angle = col / tiers[row] * Math.PI * 2 + row * 0.53;
        const ornament = this.createFrame(index);
        this.items.push({
          ...ornament, angle, y: y + Math.sin(index * 1.43) * 0.11, radius: radius + 0.11,
          phase: index * 1.43, revealDelay: row * 0.23 + col * 0.025,
        });
        this.group.add(ornament.pivot);
        if (photos[index]) {
          const item = ornament;
          this.ready.push(new Promise((resolve, reject) => textureLoader.load(photos[index], (texture) => {
            texture.colorSpace = THREE.SRGBColorSpace;
            const image = texture.image;
            const aspect = image.width / image.height;
            if (aspect > 1) { texture.repeat.x = 1 / aspect; texture.offset.x = (1 - texture.repeat.x) / 2; }
            else { texture.repeat.y = aspect; texture.offset.y = (1 - aspect) / 2; }
            texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
            item.photo.material.map = texture;
            item.photo.material.color.set('#ffffff');
            item.photo.material.needsUpdate = true;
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
    parent.add(mesh);
    return mesh;
  }

  createFrame(index) {
    const pivot = new THREE.Group();
    const body = new THREE.Group();
    body.position.y = -0.14;
    pivot.add(body);
    const scale = 0.88 + (index % 3) * 0.06;
    const width = 0.60 * scale;
    const height = 0.76 * scale;
    this.plane(width + 0.032, height + 0.032, '#ac8a51', -0.010, body);
    this.plane(width, height, '#fff7e4', 0.000, body);
    this.plane(width - 0.075, height - 0.168, '#bcae99', 0.003, body).position.y = 0.032;
    const photo = this.plane(width - 0.095, height - 0.188, '#d8d2df', 0.006, body);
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
    body.add(eyelet);
    const materials = [];
    body.traverse((object) => { if (object.material) materials.push(object.material); });
    return { pivot, body, photo, materials };
  }

  update(time, camera, revealTime) {
    camera.getWorldDirection(this.front);
    this.front.negate();
    for (const item of this.items) {
      // Match the particle shader's rotation direction to keep the frame attached.
      const angle = item.angle - time * 0.065;
      const x = item.radius * Math.cos(angle);
      const z = item.radius * Math.sin(angle);
      const visibility = smooth(-0.20, 0.36, (x * this.front.x + z * this.front.z) / item.radius);
      const reveal = smooth(item.revealDelay, item.revealDelay + 0.72, revealTime);
      item.pivot.position.set(x, item.y, z);
      item.pivot.lookAt(camera.position);
      item.body.rotation.z = 0.065 * Math.sin(item.phase) + 0.028 * Math.sin(time * 0.82 + item.phase);
      item.body.rotation.x = 0.035 * Math.sin(time * 0.68 + item.phase);
      item.pivot.scale.setScalar(0.72 + 0.28 * reveal);
      item.pivot.visible = visibility * reveal > 0.006;
      for (const material of item.materials) material.opacity = visibility * reveal;
    }
  }

  dispose() {
    for (const resource of this.resources) resource.dispose();
  }
}
