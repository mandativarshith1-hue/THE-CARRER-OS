import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from 'motion/react';

type NeonTubesBackgroundProps = {
  variant?: 'hero' | 'ambient';
  className?: string;
};

interface TubeConfig {
  color: number;
  radius: number;
  opacity: number;
  points: [number, number, number][];
  phase: number;
  speed: number;
}

/**
 * Bundled Three.js Neon Rainbow Tubes interactive background.
 * Supports vivid 'hero' and subtle 'ambient' variants, cursor parallax,
 * automatic WebGL fallback, reduced-motion static frame, visibility pausing,
 * and complete GPU resource disposal on unmount.
 */
export default function NeonTubesBackground({
  variant = 'hero',
  className = '',
}: NeonTubesBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const gl = renderer.getContext();
    if (!gl) {
      renderer.dispose();
      setWebglUnavailable(true);
      return;
    }

    const isHero = variant === 'hero';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x070711, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, isHero ? 15.5 : 18);

    const group = new THREE.Group();
    scene.add(group);

    const baseOpacity = isHero ? 0.85 : 0.24;
    const glowOpacity = isHero ? 0.22 : 0.08;

    const tubeConfigs: TubeConfig[] = [
      {
        color: 0xa855f7, // Purple
        radius: 0.085,
        opacity: baseOpacity,
        phase: 0,
        speed: 0.35,
        points: [
          [-14, -4.5, -3],
          [-6, 2.2, 0.5],
          [0, -1.8, 1.8],
          [6.5, 3.6, -0.4],
          [14, -2.5, -2.5],
        ],
      },
      {
        color: 0xec4899, // Pink
        radius: 0.075,
        opacity: baseOpacity * 0.92,
        phase: 1.4,
        speed: 0.3,
        points: [
          [-13, 4.2, -2],
          [-5, -2.6, 1.1],
          [1.2, 2.4, 2.1],
          [7, -3.1, 0.2],
          [14, 3.8, -3],
        ],
      },
      {
        color: 0x3b82f6, // Electric Blue
        radius: 0.09,
        opacity: baseOpacity * 0.9,
        phase: 2.6,
        speed: 0.27,
        points: [
          [-14, -1.2, -4],
          [-7, -4.5, -0.5],
          [-0.8, 1.1, 1.2],
          [5.8, -1.5, 1.6],
          [13.5, 2.2, -2],
        ],
      },
      {
        color: 0x06b6d4, // Cyan
        radius: 0.08,
        opacity: baseOpacity,
        phase: 3.9,
        speed: 0.38,
        points: [
          [-13.5, 1.8, -1.5],
          [-6.5, 4.4, 0.8],
          [0.4, -0.4, 2.4],
          [6.2, 1.9, 0.6],
          [14, -4.2, -2.2],
        ],
      },
      {
        color: 0xa855f7,
        radius: 0.06,
        opacity: baseOpacity * 0.72,
        phase: 5.1,
        speed: 0.24,
        points: [
          [-12, -5.8, -3.5],
          [-4, -0.5, -1.5],
          [2.5, 4.1, 0.8],
          [8.5, 0.4, -0.8],
          [14, 5.2, -3.5],
        ],
      },
      {
        color: 0x06b6d4,
        radius: 0.055,
        opacity: baseOpacity * 0.75,
        phase: 0.8,
        speed: 0.32,
        points: [
          [-13, 5.6, -3],
          [-5.5, 0.6, -1.2],
          [1.8, -4.4, 0.6],
          [8, -0.2, 1.4],
          [13.5, 4.6, -2.6],
        ],
      },
    ];

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const tubeItems: Array<{
      core: THREE.Mesh;
      halo: THREE.Mesh;
      cfg: TubeConfig;
      basePos: THREE.Vector3;
    }> = [];

    for (const cfg of tubeConfigs) {
      const curve = new THREE.CatmullRomCurve3(
        cfg.points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
      );

      const coreGeo = new THREE.TubeGeometry(curve, 96, cfg.radius, 10, false);
      const coreMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: cfg.opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const haloGeo = new THREE.TubeGeometry(curve, 72, cfg.radius * 3.6, 8, false);
      const haloMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: glowOpacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      const haloMesh = new THREE.Mesh(haloGeo, haloMat);

      geometries.push(coreGeo, haloGeo);
      materials.push(coreMat, haloMat);

      group.add(haloMesh);
      group.add(coreMesh);
      tubeItems.push({
        core: coreMesh,
        halo: haloMesh,
        cfg,
        basePos: new THREE.Vector3(0, 0, 0),
      });
    }

    // Subtle background starlight dust
    const starCount = isHero ? 120 : 48;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 32;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 18;
      starPositions[i * 3 + 2] = -2 - Math.random() * 8;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: isHero ? 0.065 : 0.045,
      transparent: true,
      opacity: isHero ? 0.5 : 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    group.add(stars);
    geometries.push(starGeo);
    materials.push(starMat);

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || reduceMotion) return;
      pointer.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let animId = 0;
    const startTime = performance.now();

    const renderStaticOrFrame = (elapsedSec: number) => {
      pointer.x += (pointer.targetX - pointer.x) * 0.04;
      pointer.y += (pointer.targetY - pointer.y) * 0.04;

      const parallaxScale = isHero ? 0.9 : 0.35;
      group.rotation.y = pointer.x * 0.14 * parallaxScale;
      group.rotation.x = -pointer.y * 0.09 * parallaxScale;

      for (const item of tubeItems) {
        const wave = Math.sin(elapsedSec * item.cfg.speed + item.cfg.phase);
        const drift = Math.cos(elapsedSec * item.cfg.speed * 0.7 + item.cfg.phase);
        item.core.position.y = item.basePos.y + wave * 0.35;
        item.halo.position.y = item.core.position.y;
        item.core.rotation.z = drift * 0.04;
        item.halo.rotation.z = item.core.rotation.z;
      }

      stars.rotation.y = elapsedSec * 0.015;
      renderer.render(scene, camera);
    };

    if (reduceMotion) {
      renderStaticOrFrame(0);
    } else {
      const animate = () => {
        if (document.visibilityState === 'visible') {
          const elapsed = (performance.now() - startTime) * 0.001;
          renderStaticOrFrame(elapsed);
        }
        animId = window.requestAnimationFrame(animate);
      };
      animId = window.requestAnimationFrame(animate);
    }

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('pointermove', handlePointerMove);
      ro.disconnect();
      for (const geo of geometries) geo.dispose();
      for (const mat of materials) mat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [variant, reduceMotion]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative w-full h-full overflow-hidden bg-[#070711] ${className}`}
    >
      {/* Ambient Radial Fallback & Enhancement Layer */}
      <div
        className={`absolute inset-0 ${
          variant === 'hero' ? 'opacity-90' : 'opacity-45'
        }`}
        style={{
          backgroundImage:
            'radial-gradient(ellipse 65% 50% at 18% 22%, rgba(168, 85, 247, 0.24), transparent 65%), radial-gradient(ellipse 60% 45% at 82% 28%, rgba(6, 182, 212, 0.22), transparent 65%), radial-gradient(ellipse 55% 45% at 50% 82%, rgba(236, 72, 153, 0.16), transparent 65%)',
        }}
      />
      {!webglUnavailable && (
        <div ref={containerRef} className="absolute inset-0 w-full h-full" />
      )}
    </div>
  );
}
