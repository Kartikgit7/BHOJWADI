import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RotateCcw, Pause, Play, Maximize2, Loader2, AlertCircle } from 'lucide-react';
import type { Model3DConfig } from '../types';
import { resolveAssetUrl } from '../lib/api';

interface Spice3DViewerProps {
  config: Model3DConfig;
  brandName?: string;
  height?: number | string;
  className?: string;
  showControls?: boolean;
  compact?: boolean;
}

function createLabelTexture(
  config: Model3DConfig,
  brandName: string,
  shape: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = shape === 'dabba' ? 1024 : 1024;
  const ctx = canvas.getContext('2d')!;

  const primary = config.primaryColor || '#962305';
  const accent = config.accentColor || '#D98218';
  const body = config.bodyColor || '#F4EADF';

  if (shape === 'dabba') {
    // Engraved heirloom brass lid texture
    const grad = ctx.createRadialGradient(512, 512, 60, 512, 512, 500);
    grad.addColorStop(0, '#DFBE6F');
    grad.addColorStop(0.65, primary);
    grad.addColorStop(1, '#6E4E1B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Concentric engraved rings
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.5)';
    [460, 420, 310, 290].forEach((r, idx) => {
      ctx.lineWidth = idx % 2 === 0 ? 6 : 2;
      ctx.beginPath();
      ctx.arc(512, 512, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Decorative lotus petals
    ctx.strokeStyle = 'rgba(72, 42, 6, 0.45)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.save();
      ctx.translate(512, 512);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(365, 0, 44, 20, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = '#3B2306';
    ctx.textAlign = 'center';
    ctx.font = '800 54px Manrope, sans-serif';
    ctx.fillText(brandName.toUpperCase(), 512, 435);
    ctx.font = '700 68px Manrope, sans-serif';
    ctx.fillText((config.labelTitle || 'MASALA DABBA').slice(0, 18), 512, 535);
    ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(config.labelSubtitle || 'ROYAL BRASS • 7 SPICES', 512, 605);
  } else {
    // Background body color
    ctx.fillStyle = body;
    ctx.fillRect(0, 0, 1024, 1024);

    // Top heritage band
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 1024, 170);

    // Gold accent stripe
    ctx.fillStyle = accent;
    ctx.fillRect(0, 170, 1024, 22);

    // Bottom band
    ctx.fillStyle = primary;
    ctx.fillRect(0, 880, 1024, 144);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 862, 1024, 18);

    // Ornamental inner card border
    const isLightBody =
      body.toLowerCase().startsWith('#f') ||
      body.toLowerCase().startsWith('#e') ||
      body.toLowerCase().startsWith('#w');
    const inkColor = isLightBody ? '#1B1C1A' : '#FFFFFF';
    const subInk = isLightBody ? '#59413C' : '#F3DEC0';

    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(92, 240, 840, 565);
    ctx.lineWidth = 2;
    ctx.strokeRect(110, 258, 804, 529);

    // Brand crest arch
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(512, 320, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 36px Manrope, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText((brandName || 'B')[0].toUpperCase(), 512, 333);

    // Brand text
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 40px Manrope, sans-serif';
    ctx.fillText(brandName.toUpperCase(), 512, 105);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('PURE • STONE-GROUND • SINCE 1984', 512, 145);

    // Product label title (auto wrap)
    ctx.fillStyle = inkColor;
    ctx.font = '800 66px Manrope, sans-serif';
    const words = (config.labelTitle || 'BHOJWADI MASALA').toUpperCase().split(' ');
    const lines: string[] = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (test.length > 14 && current) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);

    let y = lines.length === 1 ? 500 : 465;
    for (const line of lines.slice(0, 3)) {
      ctx.fillText(line, 512, y);
      y += 78;
    }

    // Divider diamond
    ctx.fillStyle = accent;
    ctx.fillRect(360, y - 34, 304, 4);

    // Subtitle
    ctx.fillStyle = subInk;
    ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText((config.labelSubtitle || '100% PURE • 100G').toUpperCase(), 512, y + 18);

    // Bottom purity pill
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('FSSAI CERTIFIED  •  AROMA LOCK', 512, 955);

    // Decorative spice powder window at bottom of pouch
    if (shape === 'pouch') {
      ctx.fillStyle = config.powderColor || '#6B381B';
      ctx.fillRect(140, 705, 744, 80);
      // subtle speckle
      ctx.fillStyle = 'rgba(255,220,170,0.22)';
      for (let i = 0; i < 160; i++) {
        const px = 145 + ((i * 73) % 734);
        const py = 710 + ((i * 37) % 70);
        ctx.fillRect(px, py, 3, 3);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 4;
      ctx.strokeRect(140, 705, 744, 80);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function Spice3DViewer({
  config,
  brandName = 'Bhojwadi Masale',
  height = 420,
  className = '',
  showControls = true,
  compact = false,
}: Spice3DViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const [paused, setPaused] = useState(!config.autoRotate);
  const [loadingModel, setLoadingModel] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [forceFallback, setForceFallback] = useState(false);

  const customGlbUrl = !forceFallback && config.glbUrl?.trim() ? resolveAssetUrl(config.glbUrl.trim()) : '';

  useEffect(() => {
    setPaused(!config.autoRotate);
  }, [config.autoRotate]);

  useEffect(() => {
    setForceFallback(false);
    setLoadError(null);
  }, [config.glbUrl]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 420;
    const h = container.clientHeight || 420;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / h, 0.1, 100);
    camera.position.set(0, config.shape === 'dabba' ? 3.2 : 1.0, config.shape === 'dabba' ? 4.2 : 5.4);
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }
    renderer.setSize(width, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 8.5;
    controls.autoRotate = !paused;
    controls.autoRotateSpeed = (config.rotationSpeed || 0.5) * 3.2;
    controlsRef.current = controls;

    // Warm editorial studio lighting
    const hemi = new THREE.HemisphereLight(0xfff7ec, 0xcab6a3, 1.3);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff0dd, 2.2);
    key.position.set(4, 6, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 4;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xffcb8b, 1.1);
    rim.position.set(-4, 3, -4);
    scene.add(rim);

    const fill = new THREE.DirectionalLight(0xffffff, 0.7);
    fill.position.set(-3, 1, 4);
    scene.add(fill);

    // Subtle warm pedestal disk
    const stageMat = new THREE.MeshStandardMaterial({
      color: 0xf1eae1,
      roughness: 0.92,
      metalness: 0.02,
    });
    const stage = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.4, 0.08, 48), stageMat);
    stage.position.y = -1.45;
    stage.receiveShadow = true;
    scene.add(stage);

    let cancelled = false;
    let gltfRoot: THREE.Object3D | null = null;
    const labelTex = customGlbUrl ? null : createLabelTexture(config, brandName, config.shape);
    const finishRoughness =
      config.finish === 'metallic' ? 0.25 : config.finish === 'gloss' ? 0.18 : 0.78;
    const finishMetalness =
      config.finish === 'metallic' ? 0.72 : config.finish === 'gloss' ? 0.12 : 0.06;

    const primaryColor = new THREE.Color(config.primaryColor || '#962305');
    const accentColor = new THREE.Color(config.accentColor || '#D98218');
    const powderColor = new THREE.Color(config.powderColor || '#6B381B');

    const group = new THREE.Group();

    if (customGlbUrl) {
      setLoadingModel(true);
      setLoadError(null);
      const loader = new GLTFLoader();
      loader.setCrossOrigin('anonymous');
      loader.load(
        customGlbUrl,
        (gltf) => {
          if (cancelled) return;
          gltfRoot = gltf.scene;
          const box = new THREE.Box3().setFromObject(gltfRoot);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          const scale = 2.6 / maxDim;
          gltfRoot.scale.setScalar(scale);

          gltfRoot.position.sub(center.multiplyScalar(scale));
          const scaledBox = new THREE.Box3().setFromObject(gltfRoot);
          gltfRoot.position.y += -1.41 - scaledBox.min.y;

          gltfRoot.traverse((obj: any) => {
            if (obj.isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });

          group.add(gltfRoot);
          setLoadingModel(false);
        },
        undefined,
        () => {
          if (cancelled) return;
          setLoadingModel(false);
          setLoadError('Could not load .glb 3D model. Check URL or upload again.');
        }
      );
    } else if (config.shape === 'pouch') {
      // Realistic stand-up aroma-lock spice pouch
      const pouchGeo = new THREE.BoxGeometry(1.75, 2.45, 0.72, 16, 20, 8);
      const pos = pouchGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        let y = pos.getY(i);
        let z = pos.getZ(i);
        const ny = (y + 1.225) / 2.45; // 0 bottom -> 1 top
        // Pinch at top crimp and swell nicely at lower middle
        const swell = Math.sin(ny * Math.PI) * (1 - ny * 0.45);
        const widthTaper = 0.92 + Math.sin(ny * Math.PI * 0.85) * 0.1;
        z *= Math.max(0.18, 0.35 + swell * 0.78);
        if (ny > 0.88) z *= 0.28;
        if (ny < 0.08) z *= 0.95;
        x *= widthTaper;
        pos.setXYZ(i, x, y, z);
      }
      pouchGeo.computeVertexNormals();

      const sideMat = new THREE.MeshStandardMaterial({
        color: primaryColor,
        roughness: finishRoughness,
        metalness: finishMetalness,
      });
      const frontMat = new THREE.MeshStandardMaterial({
        map: labelTex,
        roughness: finishRoughness,
        metalness: finishMetalness * 0.4,
      });
      const pouch = new THREE.Mesh(pouchGeo, [
        sideMat,
        sideMat,
        sideMat,
        sideMat,
        frontMat,
        frontMat,
      ]);
      pouch.castShadow = true;
      pouch.receiveShadow = true;
      pouch.position.y = -0.15;
      group.add(pouch);

      // Top heat-seal crimp bar
      const crimp = new THREE.Mesh(
        new THREE.BoxGeometry(1.64, 0.18, 0.07),
        new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.4, metalness: 0.35 })
      );
      crimp.position.set(0, 1.04, 0);
      group.add(crimp);

      // Small decorative brass bowl of spice beside pouch
      if (!compact) {
        const bowl = new THREE.Mesh(
          new THREE.SphereGeometry(0.46, 32, 18, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
          new THREE.MeshStandardMaterial({
            color: 0xc29843,
            metalness: 0.82,
            roughness: 0.28,
            side: THREE.DoubleSide,
          })
        );
        bowl.position.set(1.22, -0.95, 0.45);
        bowl.castShadow = true;
        group.add(bowl);

        const spiceMound = new THREE.Mesh(
          new THREE.ConeGeometry(0.41, 0.26, 28),
          new THREE.MeshStandardMaterial({ color: powderColor, roughness: 0.95, metalness: 0 })
        );
        spiceMound.position.set(1.22, -0.86, 0.45);
        group.add(spiceMound);
      }
    } else if (config.shape === 'tin') {
      // Heritage airtight clasp tin (like Kadak Chai Masala)
      const bodyGeo = new THREE.CylinderGeometry(0.86, 0.86, 2.05, 48, 1, true);
      const bodyMat = new THREE.MeshStandardMaterial({
        map: labelTex,
        roughness: 0.36,
        metalness: 0.45,
      });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.castShadow = true;
      body.position.y = -0.25;
      group.add(body);

      const brassMat = new THREE.MeshStandardMaterial({
        color: accentColor,
        roughness: 0.24,
        metalness: 0.85,
      });
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.91, 0.91, 0.34, 48), brassMat);
      lid.position.y = 0.84;
      lid.castShadow = true;
      group.add(lid);

      const lidRim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.045, 16, 48), brassMat);
      lidRim.rotation.x = Math.PI / 2;
      lidRim.position.y = 0.68;
      group.add(lidRim);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.14, 48), brassMat);
      base.position.y = -1.32;
      group.add(base);

      // Gold side clasp handle
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.12), brassMat);
      clasp.position.set(0.9, 0.65, 0);
      group.add(clasp);
    } else if (config.shape === 'jar') {
      // Clear apothecary glass jar filled with spice powder + wrap label + brass cap
      const powder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.76, 1.72, 40),
        new THREE.MeshStandardMaterial({ color: powderColor, roughness: 0.95 })
      );
      powder.position.y = -0.4;
      powder.castShadow = true;
      group.add(powder);

      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.84, 0.84, 2.02, 44),
        new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          transmission: 0.72,
          transparent: true,
          opacity: 0.38,
          roughness: 0.08,
          metalness: 0.05,
        })
      );
      glass.position.y = -0.25;
      group.add(glass);

      // Front wrap label band
      const label = new THREE.Mesh(
        new THREE.CylinderGeometry(0.855, 0.855, 1.15, 44, 1, true, -1.3, 2.6),
        new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.55 })
      );
      label.position.y = -0.22;
      group.add(label);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 0.74, 0.34, 40),
        new THREE.MeshStandardMaterial({ color: primaryColor, roughness: 0.28, metalness: 0.72 })
      );
      cap.position.y = 0.92;
      cap.castShadow = true;
      group.add(cap);
    } else {
      // Royal Brass Masala Dabba with 7 katori spice cups + tilted engraved lid
      const brassMat = new THREE.MeshStandardMaterial({
        color: 0xc59a45,
        metalness: 0.84,
        roughness: 0.26,
      });

      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.48, 0.62, 56), brassMat);
      base.position.y = -0.88;
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.54, 0.06, 16, 56), brassMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = -0.57;
      group.add(rim);

      const spiceColors = [
        0xb31b0e, // Kashmiri mirch
        0xe08e00, // Haldi
        0x5a7335, // Elaichi
        0x3e2414, // Cloves
        0x7a5934, // Garam masala
        0x99794b, // Cumin
        0x2e211b, // Mustard
      ];

      // Center katori + 6 surrounding katoris
      const cupPositions: Array<[number, number]> = [[0, 0]];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        cupPositions.push([Math.cos(a) * 0.9, Math.sin(a) * 0.9]);
      }

      cupPositions.forEach(([cx, cz], idx) => {
        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.39, 0.34, 0.42, 32),
          brassMat
        );
        cup.position.set(cx, -0.68, cz);
        group.add(cup);

        const spice = new THREE.Mesh(
          new THREE.SphereGeometry(0.35, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.48),
          new THREE.MeshStandardMaterial({
            color: spiceColors[idx % spiceColors.length],
            roughness: 0.94,
          })
        );
        spice.position.set(cx, -0.52, cz);
        spice.scale.y = 0.48;
        group.add(spice);
      });

      // Floating engraved lid tilted gracefully behind
      const lid = new THREE.Mesh(
        new THREE.CylinderGeometry(1.56, 1.56, 0.14, 56),
        [
          brassMat,
          new THREE.MeshStandardMaterial({ map: labelTex, metalness: 0.55, roughness: 0.32 }),
          brassMat,
        ]
      );
      lid.position.set(-0.2, 0.58, -1.25);
      lid.rotation.x = 1.05;
      lid.rotation.z = -0.18;
      lid.castShadow = true;
      group.add(lid);
    }

    scene.add(group);

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 300;
      const hh = container.clientHeight || 300;
      camera.aspect = w / hh;
      camera.updateProjectionMatrix();
      renderer.setSize(w, hh);
    });
    ro.observe(container);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      labelTex?.dispose();
      if (gltfRoot) {
        gltfRoot.traverse((obj: any) => {
          if (obj.isMesh) {
            obj.geometry?.dispose?.();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m: any) => {
              if (!m) return;
              Object.values(m).forEach((val: any) => {
                if (val && val.isTexture) val.dispose?.();
              });
              m.dispose?.();
            });
          }
        });
      }
      renderer.dispose();
    };
  }, [
    customGlbUrl,
    config.shape,
    config.primaryColor,
    config.accentColor,
    config.bodyColor,
    config.powderColor,
    config.labelTitle,
    config.labelSubtitle,
    config.finish,
    config.rotationSpeed,
    brandName,
    compact,
  ]);

  // Keep autoRotate in sync without re-mounting WebGL scene
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = !paused;
    }
  }, [paused]);

  const handleReset = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(
        0,
        config.shape === 'dabba' ? 3.2 : 1.0,
        config.shape === 'dabba' ? 4.2 : 5.4
      );
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  };

  return (
    <div
      className={`relative rounded-xl overflow-hidden bg-gradient-to-b from-[#FAF5EE] via-[#F5ECE0] to-[#EDE2D3] border border-outline-soft select-none ${className}`}
      style={{ height }}
    >
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {loadingModel && (
        <div className="absolute inset-0 bg-[#FAF5EE]/80 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 z-10">
          <Loader2 className="w-6 h-6 text-primary animate-spin" />
          <span className="text-xs font-bold text-ink">Loading 3D .glb model…</span>
        </div>
      )}

      {loadError && (
        <div className="absolute inset-0 bg-[#FAF5EE]/95 flex flex-col items-center justify-center gap-2.5 p-4 text-center z-10">
          <AlertCircle className="w-6 h-6 text-red-600" />
          <p className="text-xs font-semibold text-ink max-w-[260px]">{loadError}</p>
          <button
            type="button"
            onClick={() => {
              setLoadError(null);
              setForceFallback(true);
            }}
            className="px-3 py-1.5 rounded-lg bg-primary text-white text-[11px] font-bold hover:bg-primary-hover transition"
          >
            Show Default 3D Pack
          </button>
        </div>
      )}

      {showControls && (
        <>
          <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 border border-outline-soft text-[11px] font-semibold text-primary shadow-sm pointer-events-none">
            <Maximize2 className="w-3 h-3" />
            {customGlbUrl ? 'Custom 3D (.GLB) • Drag to rotate' : 'Interactive 3D • Drag to rotate'}
          </div>

          <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="p-2 rounded-lg bg-white/90 hover:bg-white border border-outline-soft text-ink shadow-sm transition"
              title={paused ? 'Resume auto-rotate' : 'Pause auto-rotate'}
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="p-2 rounded-lg bg-white/90 hover:bg-white border border-outline-soft text-ink shadow-sm transition"
              title="Reset view"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
