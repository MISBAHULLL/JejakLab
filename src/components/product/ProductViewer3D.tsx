"use client";

import { ContactShadows, OrbitControls, useGLTF } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Grid3X3, RotateCw } from "lucide-react";
import {
  Component,
  type ErrorInfo,
  type ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";

export interface ProductViewer3DProps {
  readonly productName: string;
  readonly colorHex: string;
  readonly scale?: number;
  readonly modelUrl?: string;
}

/**
 * Error Boundary khusus loader .glb:
 * Jika file .glb belum tersedia di public/models/ (404), komponen otomatis fallback
 * ke 3D Procedural Printed Shoe tanpa membuat aplikasi crash.
 */
class ModelErrorBoundary extends Component<
  { readonly fallback: ReactNode; readonly children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { readonly fallback: ReactNode; readonly children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Fallback ditangani secara elegan melalui state hasError
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/**
 * Loader otomatis untuk file .glb asli di folder public/models/.
 */
function GlbShoeModel({
  url,
  scale,
}: {
  readonly url: string;
  readonly scale: number;
}) {
  const { scene } = useGLTF(url);
  const clonedScene = useMemo(() => scene.clone(true), [scene]);

  return <primitive object={clonedScene} scale={scale} />;
}

/**
 * Model 3D prosedural bergaya sepatu cetak 3D TPU (fallback interaktif 60fps sebelum file .glb ditambahkan).
 * Mendukung perubahan warna material secara halus (THREE.Color.lerp), skala ukuran, dan mode wireframe lattice.
 */
function ProceduralPrintedShoe({
  colorHex,
  scale,
  wireframe,
}: {
  readonly colorHex: string;
  readonly scale: number;
  readonly wireframe: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const upperMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const targetColor = useMemo(() => new THREE.Color(colorHex), [colorHex]);

  useFrame((state, delta) => {
    // Transisi warna material 3D secara halus setiap kali user mengganti swatch warna
    if (upperMatRef.current) {
      upperMatRef.current.color.lerp(targetColor, Math.min(1, delta * 6));
    }

    // Animasi melayang sangat halus & transisi skala saat ukuran (Size) diganti
    if (groupRef.current) {
      groupRef.current.position.y =
        Math.sin(state.clock.elapsedTime * 1.4) * 0.04;
      const targetScale = scale;
      groupRef.current.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, targetScale),
        Math.min(1, delta * 8)
      );
    }
  });

  return (
    <group ref={groupRef} rotation={[0, -0.35, 0]}>
      {/* Sculpted Midsole / Outsole (off-white cetak 3D) */}
      <mesh position={[0, -0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.55, 0.36, 0.98, 12, 4, 6]} />
        <meshStandardMaterial
          color="#eceae4"
          roughness={0.55}
          metalness={0.05}
          wireframe={wireframe}
        />
      </mesh>

      {/* Rounded Toe Bumper */}
      <mesh
        position={[-1.18, -0.26, 0]}
        rotation={[0, 0, 0.25]}
        castShadow
        receiveShadow
      >
        <capsuleGeometry args={[0.36, 0.32, 12, 24]} />
        <meshStandardMaterial
          color="#eceae4"
          roughness={0.5}
          wireframe={wireframe}
        />
      </mesh>

      {/* Translucent Heel Cushion Window */}
      <mesh position={[0.76, -0.36, 0]} castShadow>
        <capsuleGeometry args={[0.14, 0.42, 8, 16]} />
        <meshPhysicalMaterial
          color="#18181b"
          roughness={0.15}
          transmission={0.55}
          thickness={0.4}
        />
      </mesh>

      {/* Upper Shell Utama — berubah warna secara real-time mengikuti swatch */}
      <mesh position={[-0.12, 0.06, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.46, 1.38, 16, 32]} />
        <meshStandardMaterial
          ref={upperMatRef}
          color={colorHex}
          roughness={0.42}
          metalness={0.12}
          wireframe={wireframe}
        />
      </mesh>

      {/* Sculpted Heel Collar */}
      <mesh
        position={[0.88, 0.36, 0]}
        rotation={[0, 0, -0.22]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.42, 0.47, 0.72, 24]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.45}
          metalness={0.1}
          wireframe={wireframe}
        />
      </mesh>

      {/* Overlay TPU Lattice Cage (ciri khas tekstur 3D printing) */}
      <mesh position={[-0.12, 0.07, 0]} scale={[1.03, 1.03, 1.03]}>
        <capsuleGeometry args={[0.46, 1.38, 10, 20]} />
        <meshStandardMaterial
          color="#111111"
          wireframe
          transparent
          opacity={wireframe ? 0.45 : 0.16}
        />
      </mesh>
    </group>
  );
}

export function ProductViewer3D({
  productName,
  colorHex,
  scale = 1,
  modelUrl,
}: ProductViewer3DProps) {
  const [autoRotate, setAutoRotate] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [hasVerifiedGlb, setHasVerifiedGlb] = useState(false);

  // Periksa dengan HEAD request apakah file .glb benar-benar ada di public/models/
  // agar tidak memunculkan error 404 console yang berisik sebelum aset .glb diunggah.
  useEffect(() => {
    let cancelled = false;
    setHasVerifiedGlb(false);

    if (!modelUrl) return;

    fetch(modelUrl, { method: "HEAD" })
      .then((res) => {
        if (!cancelled && res.ok) {
          setHasVerifiedGlb(true);
        }
      })
      .catch(() => {
        // Abaikan; fallback 3D prosedural tetap aktif
      });

    return () => {
      cancelled = true;
    };
  }, [modelUrl]);

  const fallbackShoe = (
    <ProceduralPrintedShoe
      colorHex={colorHex}
      scale={scale}
      wireframe={wireframe}
    />
  );

  return (
    <div
      aria-label={`Interactive 3D viewer for ${productName}`}
      className="relative h-[420px] w-full sm:h-[520px]"
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 0.75, 4.4], fov: 38 }}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      >
        {/* Pencahayaan Studio 3-Titik Lokal (100% offline, tanpa fetch CDN eksternal) */}
        <ambientLight intensity={0.75} />
        <directionalLight
          position={[4, 6, 4]}
          intensity={1.7}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <directionalLight
          position={[-4, 3, -3]}
          intensity={0.7}
          color="#dbeafe"
        />
        <spotLight position={[0, 5, -4]} intensity={0.9} angle={0.5} />

        {/* Model 3D: pakai .glb asli jika tersedia, selain itu 3D Printed Prototype */}
        {hasVerifiedGlb && modelUrl ? (
          <ModelErrorBoundary fallback={fallbackShoe}>
            <Suspense fallback={fallbackShoe}>
              <GlbShoeModel url={modelUrl} scale={scale} />
            </Suspense>
          </ModelErrorBoundary>
        ) : (
          fallbackShoe
        )}

        {/* Bayangan kontak lembut di lantai studio */}
        <ContactShadows
          position={[0, -0.78, 0]}
          opacity={0.35}
          scale={7}
          blur={2.4}
          far={3}
        />

        {/* Kontrol Kamera 360° (Drag putar + scroll zoom terbatas) */}
        <OrbitControls
          enablePan={false}
          minDistance={2.6}
          maxDistance={6.5}
          minPolarAngle={Math.PI / 5}
          maxPolarAngle={Math.PI / 1.85}
          autoRotate={autoRotate}
          autoRotateSpeed={1.6}
        />
      </Canvas>

      {/* HUD Kontrol Interaktif di Bawah Canvas */}
      <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full border border-line bg-surface/85 px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] uppercase text-ink-muted backdrop-blur-md">
          Drag 360° · Scroll to zoom
          {!hasVerifiedGlb && " · 3D CAD Prototype"}
        </span>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.12em] uppercase backdrop-blur-md transition-colors cursor-pointer ${
              autoRotate
                ? "border-ink bg-cta text-cta-ink"
                : "border-line bg-surface/85 text-ink hover:border-ink"
            }`}
          >
            <RotateCw className="h-3 w-3" />
            <span>Spin</span>
          </button>

          {!hasVerifiedGlb && (
            <button
              type="button"
              onClick={() => setWireframe((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.12em] uppercase backdrop-blur-md transition-colors cursor-pointer ${
                wireframe
                  ? "border-ink bg-cta text-cta-ink"
                  : "border-line bg-surface/85 text-ink hover:border-ink"
              }`}
            >
              <Grid3X3 className="h-3 w-3" />
              <span>Lattice</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
