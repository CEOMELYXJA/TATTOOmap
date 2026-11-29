import * as THREE from 'three';

// Load only when the matching artwork enters view. Sharing this promise keeps
// embedded textures and geometry in memory once, even as the player returns.
const skullWorkId = 'wix-upload-2024-029';
let skullTemplatePromise;

function skullTemplate() {
  if (!skullTemplatePromise) {
    skullTemplatePromise = import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/loaders/GLTFLoader.js')
      .then(({ GLTFLoader }) => new GLTFLoader().loadAsync(
        new URL('../assets/models/anatomical-human-skull.glb', import.meta.url).href
      ))
      .then(({ scene }) => {
        const bounds = new THREE.Box3().setFromObject(scene);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        if (bounds.isEmpty() || !Number.isFinite(size.length()) || size.lengthSq() === 0) {
          throw new Error('Empty anatomical skull model');
        }
        // Match the existing motif's normalized local height and origin. The
        // parent pivot still owns placement, motion and the tattoo interaction.
        const scale = 3.25 / Math.max(size.x, size.y, size.z);
        scene.scale.setScalar(scale);
        scene.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
        const template = new THREE.Group();
        template.add(scene);
        return template;
      })
      .catch(error => {
        // Preserve the current sculpture if the browser cannot load the GLB.
        console.warn('Detailed skull unavailable; retaining current sculpture.', error);
        return null;
      });
  }
  return skullTemplatePromise;
}

export function installPhotographicSkull(group, work) {
  if (work.id !== skullWorkId) return;
  const pivot = group.children.find(child => child.userData.animalCode === 'skull');
  if (!pivot || pivot.userData.assetRequested) return;
  pivot.userData.assetRequested = true;
  const original = pivot.children[0];
  if (!original) return;
  skullTemplate().then(template => {
    if (!template || original.parent !== pivot || !group.parent) return;
    const skull = template.clone(true);
    skull.userData.assetSource = 'mint-cc0-anatomical-skull';
    pivot.remove(original);
    pivot.add(skull);
  });
}
