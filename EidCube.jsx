import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import "./EidCube.css";

const RESET_EVENT_NAME = "eidCubeReset";

export default function EidCube() {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const [showGreeting, setShowGreeting] = useState(false);

  // State for animation
  const animationStateRef = useRef({
    isOpening: false,
    progress: 0,
    isAnimating: false,
    autoRotate: true,
    particles: null,
    particleStartTime: 0,
  });

  // Store mesh references
  const boxGroupRef = useRef(null);
  const lidMeshRef = useRef(null);
  const boxMeshesRef = useRef([]);
  const raycasterRef = useRef(new THREE.Raycaster());
  const mouseRef = useRef(new THREE.Vector2());

  // Store original positions for reset
  const originalPositionsRef = useRef({});

  useEffect(() => {
    const containerElement = containerRef.current;
    const animationState = animationStateRef.current;

    // Initialize scene, camera, renderer
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const width = containerElement?.clientWidth || window.innerWidth;
    const height = containerElement?.clientHeight || window.innerHeight;
    const aspect = width / height;

    const camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 100);
    camera.position.set(0, 1.5, 6);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0xfcfcfc);
    renderer.domElement.style.touchAction = "none";
    containerElement?.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.4);
    directionalLight.position.set(5, 8, 5);
    scene.add(directionalLight);

    const fillLight = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 0.6);
    scene.add(fillLight);

    // OrbitControls - subtle, no zoom or pan
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.autoRotate = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controlsRef.current = controls;

    // Create the gift box cube
    const boxGroup = new THREE.Group();
    boxGroupRef.current = boxGroup;
    scene.add(boxGroup);
    const interactiveMeshes = [];

    const boxSize = 2;
    const panelThickness = 0.05;
    const boxMaterial = new THREE.MeshStandardMaterial({
      color: 0x9e0b0f,
      roughness: 0.7,
      metalness: 0.08,
    });
    const lidMaterial = new THREE.MeshStandardMaterial({
      color: 0x8a090d,
      roughness: 0.65,
      metalness: 0.08,
    });

    // Helper function to create a panel
    const createPanel = (width, height, depth, material) => {
      const geometry = new THREE.BoxGeometry(width, height, depth);
      const mesh = new THREE.Mesh(geometry, material);
      return mesh;
    };

    // Bottom panel
    const bottom = createPanel(boxSize, panelThickness, boxSize, boxMaterial);
    bottom.position.y = -boxSize / 2;
    boxGroup.add(bottom);
    boxMeshesRef.current.push(bottom);
    interactiveMeshes.push(bottom);
    originalPositionsRef.current.bottom = { x: 0, y: -boxSize / 2, z: 0 };

    // Front panel
    const front = createPanel(boxSize, boxSize, panelThickness, boxMaterial);
    front.position.z = boxSize / 2;
    boxGroup.add(front);
    boxMeshesRef.current.push(front);
    interactiveMeshes.push(front);
    originalPositionsRef.current.front = { x: 0, y: 0, z: boxSize / 2 };

    // Back panel
    const back = createPanel(boxSize, boxSize, panelThickness, boxMaterial);
    back.position.z = -boxSize / 2;
    boxGroup.add(back);
    boxMeshesRef.current.push(back);
    interactiveMeshes.push(back);
    originalPositionsRef.current.back = { x: 0, y: 0, z: -boxSize / 2 };

    // Left panel
    const left = createPanel(panelThickness, boxSize, boxSize, boxMaterial);
    left.position.x = -boxSize / 2;
    boxGroup.add(left);
    boxMeshesRef.current.push(left);
    interactiveMeshes.push(left);
    originalPositionsRef.current.left = { x: -boxSize / 2, y: 0, z: 0 };

    // Right panel
    const right = createPanel(panelThickness, boxSize, boxSize, boxMaterial);
    right.position.x = boxSize / 2;
    boxGroup.add(right);
    boxMeshesRef.current.push(right);
    interactiveMeshes.push(right);
    originalPositionsRef.current.right = { x: boxSize / 2, y: 0, z: 0 };

    // Lid (top panel) - separate mesh
    const lid = createPanel(boxSize, panelThickness, boxSize, lidMaterial);
    lid.position.y = boxSize / 2;
    boxGroup.add(lid);
    lidMeshRef.current = lid;
    interactiveMeshes.push(lid);
    originalPositionsRef.current.lid = {
      x: 0,
      y: boxSize / 2,
      z: 0,
      rx: 0,
      ry: 0,
      rz: 0,
    };

    // Top face keeps a cross; each side gets one centered vertical ribbon strip.
    const ribbonMaterial = new THREE.MeshStandardMaterial({
      color: 0xeeeeee,
      roughness: 0.25,
      metalness: 0.65,
    });

    // Horizontal ribbon on top
    const ribbonH = new THREE.Mesh(
      new THREE.BoxGeometry(boxSize, panelThickness * 0.5, 0.15),
      ribbonMaterial,
    );
    ribbonH.position.set(0, boxSize / 2 + 0.03, 0);
    boxGroup.add(ribbonH);
    interactiveMeshes.push(ribbonH);

    // Vertical ribbon on top
    const ribbonV = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, panelThickness * 0.5, boxSize),
      ribbonMaterial,
    );
    ribbonV.position.set(0, boxSize / 2 + 0.03, 0);
    boxGroup.add(ribbonV);
    interactiveMeshes.push(ribbonV);

    // Centered vertical ribbon strip on front side
    const ribbonFrontV = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, boxSize, panelThickness * 0.5),
      ribbonMaterial,
    );
    ribbonFrontV.position.set(0, 0, boxSize / 2 + 0.05);
    boxGroup.add(ribbonFrontV);
    interactiveMeshes.push(ribbonFrontV);

    // Centered vertical ribbon strip on back side
    const ribbonBackV = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, boxSize, panelThickness * 0.5),
      ribbonMaterial,
    );
    ribbonBackV.position.set(0, 0, -boxSize / 2 - 0.05);
    boxGroup.add(ribbonBackV);
    interactiveMeshes.push(ribbonBackV);

    // Centered vertical ribbon strip on left side
    const ribbonLeftV = new THREE.Mesh(
      new THREE.BoxGeometry(panelThickness * 0.5, boxSize, 0.15),
      ribbonMaterial,
    );
    ribbonLeftV.position.set(-boxSize / 2 - 0.05, 0, 0);
    boxGroup.add(ribbonLeftV);
    interactiveMeshes.push(ribbonLeftV);

    // Centered vertical ribbon strip on right side
    const ribbonRightV = new THREE.Mesh(
      new THREE.BoxGeometry(panelThickness * 0.5, boxSize, 0.15),
      ribbonMaterial,
    );
    ribbonRightV.position.set(boxSize / 2 + 0.05, 0, 0);
    boxGroup.add(ribbonRightV);
    interactiveMeshes.push(ribbonRightV);

    const easeInOutCubic = (t) => {
      if (t < 0.5) {
        return 4 * t * t * t;
      }
      return 1 - Math.pow(-2 * t + 2, 3) / 2;
    };

    const startOpening = () => {
      const state = animationState;
      if (state.isOpening) {
        return;
      }
      state.isOpening = true;
      state.isAnimating = true;
      state.autoRotate = false;
    };

    // Animation loop
    let animationFrameId;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const state = animationStateRef.current;

      // Auto-rotate if not animating
      if (state.autoRotate && !state.isOpening) {
        boxGroup.rotation.y += 0.003;
      }

      // Opening animation
      if (state.isOpening && state.isAnimating) {
        state.progress += 0.008;

        if (state.progress >= 1.0) {
          state.progress = 1.0;
          state.isAnimating = false;
          setShowGreeting(true);
        }

        const progress = easeInOutCubic(state.progress);

        // Phase 1 (0 to 0.5): Lid opens
        if (progress <= 0.5) {
          const phase1Progress = progress / 0.5;
          const newY = THREE.MathUtils.lerp(boxSize / 2, 3.5, phase1Progress);
          const newRotX = THREE.MathUtils.lerp(
            0,
            -Math.PI * 0.6,
            phase1Progress,
          );
          lid.position.y = newY;
          lid.rotation.x = newRotX;
        } else {
          // Phase 2 (0.5 to 1.0): Box sides bloom open
          const phase2Progress = (progress - 0.5) / 0.5;
          const outwardDistance = 0.4;

          front.position.z =
            originalPositionsRef.current.front.z +
            outwardDistance * phase2Progress;
          back.position.z =
            originalPositionsRef.current.back.z -
            outwardDistance * phase2Progress;
          left.position.x =
            originalPositionsRef.current.left.x -
            outwardDistance * phase2Progress;
          right.position.x =
            originalPositionsRef.current.right.x +
            outwardDistance * phase2Progress;
        }
      }

      // Update particles if they exist
      if (state.particles) {
        const positions = state.particles.geometry.attributes.position.array;
        const currentTime = Date.now() - state.particleStartTime;

        if (currentTime > 3000) {
          scene.remove(state.particles);
          state.particles = null;
        } else {
          for (let i = 0; i < positions.length; i += 3) {
            positions[i + 1] += 0.005;
          }
          state.particles.geometry.attributes.position.needsUpdate = true;

          const fadeProgress = currentTime / 3000;
          state.particles.material.opacity = 0.8 * (1 - fadeProgress);
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    const pickInteractiveObject = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouseRef.current.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycasterRef.current.setFromCamera(mouseRef.current, camera);
      const intersects =
        raycasterRef.current.intersectObjects(interactiveMeshes);
      return intersects.length > 0;
    };

    const onPointerMove = (event) => {
      const isHovering = pickInteractiveObject(event.clientX, event.clientY);
      renderer.domElement.style.cursor = isHovering ? "pointer" : "default";
    };

    const onPointerDown = (event) => {
      const state = animationState;

      if (event.button !== 0) {
        return;
      }

      if (
        pickInteractiveObject(event.clientX, event.clientY) &&
        !state.isOpening
      ) {
        startOpening();
      }
    };

    const onKeyDown = (event) => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA") {
        return;
      }

      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        startOpening();
      }
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);

    // Reset functionality
    const reset = () => {
      const state = animationState;
      state.isOpening = false;
      state.isAnimating = false;
      state.progress = 0;
      state.autoRotate = true;
      setShowGreeting(false);

      // Reset lid
      lid.position.y = originalPositionsRef.current.lid.y;
      lid.rotation.x = 0;

      // Reset box panels
      front.position.z = originalPositionsRef.current.front.z;
      back.position.z = originalPositionsRef.current.back.z;
      left.position.x = originalPositionsRef.current.left.x;
      right.position.x = originalPositionsRef.current.right.x;
      boxGroup.rotation.y = 0;
      renderer.domElement.style.cursor = "default";

      // Remove particles if they exist
      if (state.particles) {
        scene.remove(state.particles);
        state.particles.geometry.dispose();
        state.particles.material.dispose();
        state.particles = null;
      }
    };

    window.addEventListener(RESET_EVENT_NAME, reset);

    // Handle window resize
    const onWindowResize = () => {
      const newWidth = containerElement?.clientWidth || window.innerWidth;
      const newHeight = containerElement?.clientHeight || window.innerHeight;
      const newAspect = newWidth / newHeight;

      camera.aspect = newAspect;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };

    window.addEventListener("resize", onWindowResize);

    // Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onWindowResize);
      window.removeEventListener(RESET_EVENT_NAME, reset);

      boxGroup.traverse((object) => {
        if (!object.isMesh) {
          return;
        }
        object.geometry?.dispose();
        if (Array.isArray(object.material)) {
          object.material.forEach((material) => material.dispose());
        } else {
          object.material?.dispose();
        }
      });

      if (animationState.particles) {
        const particles = animationState.particles;
        scene.remove(particles);
        particles.geometry.dispose();
        particles.material.dispose();
        animationState.particles = null;
      }

      controls.dispose();
      renderer.dispose();
      containerElement?.removeChild(renderer.domElement);
    };
  }, []);

  // Handle greeting display with particles
  useEffect(() => {
    if (showGreeting && animationStateRef.current.particles === null) {
      const state = animationStateRef.current;
      const scene = sceneRef.current;

      // Create particles
      const particleCount = 60;
      const particleGeometry = new THREE.BufferGeometry();
      const positions = new Float32Array(particleCount * 3);

      for (let i = 0; i < particleCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const z = (Math.random() - 0.5) * 2;
        const radius = Math.sqrt(1 - z * z) * 3;

        positions[i * 3] = Math.cos(angle) * radius;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
        positions[i * 3 + 2] = Math.sin(angle) * radius + z * 3;
      }

      particleGeometry.setAttribute(
        "position",
        new THREE.BufferAttribute(positions, 3),
      );

      const particleMaterial = new THREE.PointsMaterial({
        color: 0x94a3b8,
        size: 0.05,
        transparent: true,
        opacity: 0.8,
      });

      const particleSystem = new THREE.Points(
        particleGeometry,
        particleMaterial,
      );
      scene.add(particleSystem);

      state.particles = particleSystem;
      state.particleStartTime = Date.now();
    }
  }, [showGreeting]);

  const handleReset = () => {
    window.dispatchEvent(new Event(RESET_EVENT_NAME));
  };

  return (
    <div
      className="eid-cube-container"
      ref={containerRef}
      tabIndex={0}
      role="button"
      aria-label="Interactive Eid gift box scene. Click or press Enter to open the box.">
      <div className="lab-label">HCI Lab - Three.js | Week 07</div>
      <div className={`hint-text ${showGreeting ? "hidden" : ""}`}>
        Click or press Enter to open
      </div>
      <div className={`greeting-overlay ${showGreeting ? "visible" : ""}`}>
        <div className="gold-line"></div>
        <h1 className="greeting-title">Eid Mubarak</h1>
        <p className="greeting-subtitle">
          Wishing you joy, peace, and blessings
        </p>
        <p className="greeting-signature">- HCI Lab, Week 07</p>
        <button className="reset-button" type="button" onClick={handleReset}>
          Reset
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {showGreeting ? "Greeting opened" : "Gift box ready"}
      </p>
    </div>
  );
}
