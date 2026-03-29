import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import GenieChat from "./GenieChat";

const DEFAULT_CAMERA_POSITION = new THREE.Vector3(0.6, 1.65, 7.2);
const DEFAULT_CAMERA_LOOK_AT = new THREE.Vector3(0, 1.35, 1.8);
const HOTSPOT_TRIGGER_DISTANCE = 3.6;

const TARGET_POSITION = new THREE.Vector3();
const TARGET_LOOK_AT = new THREE.Vector3();
const SUBTLE_VIEW = new THREE.Vector3();
const SUBTLE_LOOK = new THREE.Vector3();
const HOTSPOT_POSITION = new THREE.Vector3();

function isFinePointerDevice() {
  if (typeof window === "undefined" || !window.matchMedia) {
    return true;
  }

  return window.matchMedia("(pointer: fine)").matches
    && !window.matchMedia("(pointer: coarse)").matches;
}

function deterministicNoise(seed) {
  const value = Math.sin(seed * 127.1) * 43758.5453123;
  return value - Math.floor(value);
}

// ─── STAR FIELD ───────────────────────────────────────────────────────────────

function StarField() {
  const { bgGeo, fgGeo, mwGeo } = useMemo(() => {
    const BG = 2200;
    const FG = 180;
    const MW = 520; // Milky Way band
    const bgPos = new Float32Array(BG * 3);
    const fgPos = new Float32Array(FG * 3);
    const mwPos = new Float32Array(MW * 3);

    // Uniform sphere — background stars
    for (let i = 0; i < BG; i++) {
      const phi   = Math.acos(1 - 2 * deterministicNoise(i * 1.7319));
      const theta = Math.PI * 2 * deterministicNoise(i * 2.3971);
      const r     = 52 + deterministicNoise(i * 3.7123) * 24;
      bgPos[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
      bgPos[i * 3 + 1] = r * Math.cos(phi);
      bgPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }

    // Brighter foreground stars
    for (let i = 0; i < FG; i++) {
      const phi   = Math.acos(1 - 2 * deterministicNoise(i * 4.1337));
      const theta = Math.PI * 2 * deterministicNoise(i * 5.2913);
      const r     = 18 + deterministicNoise(i * 6.1711) * 28;
      fgPos[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
      fgPos[i * 3 + 1] = r * Math.cos(phi);
      fgPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }

    // Milky Way band — dense stars concentrated in a tilted disk (~50° tilt)
    const tilt = Math.PI * 0.28;
    for (let i = 0; i < MW; i++) {
      const theta  = deterministicNoise(i * 7.391) * Math.PI * 2;
      const spread = (deterministicNoise(i * 8.271) - 0.5) * 9; // narrow vertical spread
      const r      = 58 + deterministicNoise(i * 9.133) * 14;
      const x = r * Math.cos(theta);
      const y = spread;
      const z = r * Math.sin(theta);
      // Tilt the disk around X axis
      mwPos[i * 3]     = x;
      mwPos[i * 3 + 1] = y * Math.cos(tilt) - z * Math.sin(tilt);
      mwPos[i * 3 + 2] = y * Math.sin(tilt) + z * Math.cos(tilt);
    }

    const bg = new THREE.BufferGeometry();
    bg.setAttribute("position", new THREE.BufferAttribute(bgPos, 3));
    const fg = new THREE.BufferGeometry();
    fg.setAttribute("position", new THREE.BufferAttribute(fgPos, 3));
    const mw = new THREE.BufferGeometry();
    mw.setAttribute("position", new THREE.BufferAttribute(mwPos, 3));
    return { bgGeo: bg, fgGeo: fg, mwGeo: mw };
  }, []);

  const fgRef = useRef(null);
  useFrame(({ clock }) => {
    if (fgRef.current) {
      fgRef.current.material.opacity = 0.7 + Math.sin(clock.elapsedTime * 0.28) * 0.18;
    }
  });

  return (
    <group>
      {/* Distant uniform star field */}
      <points geometry={bgGeo}>
        <pointsMaterial size={0.09} color="#c0d0ff" sizeAttenuation transparent opacity={0.6} depthWrite={false} />
      </points>
      {/* Bright twinkling foreground stars */}
      <points ref={fgRef} geometry={fgGeo}>
        <pointsMaterial size={0.22} color="#ffffff" sizeAttenuation transparent opacity={0.88} depthWrite={false} />
      </points>
      {/* Milky Way band — dense tilted strip for galactic depth */}
      <points geometry={mwGeo}>
        <pointsMaterial size={0.07} color="#a8c0f0" sizeAttenuation transparent opacity={0.38} depthWrite={false} />
      </points>
    </group>
  );
}

// ─── ORBITING PARTICLES ───────────────────────────────────────────────────────

function OrbitingParticles({ color, assetId }) {
  const r1 = useRef(null);
  const r2 = useRef(null);
  const r3 = useRef(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;

    if (r1.current) {
      const a = t * 1.15 + assetId * 1.8;
      r1.current.position.x = Math.cos(a) * 0.44;
      r1.current.position.z = Math.sin(a) * 0.44;
      r1.current.position.y = Math.sin(t * 0.7 + assetId) * 0.06;
    }
    if (r2.current) {
      const a = t * 0.82 + assetId * 1.8 + 2.1;
      r2.current.position.x = Math.cos(a) * 0.58;
      r2.current.position.z = Math.sin(a) * 0.58;
      r2.current.position.y = Math.sin(t * 0.55 + assetId + 1) * 0.1;
    }
    if (r3.current) {
      const a = t * 1.52 + assetId * 1.8 + 4.2;
      r3.current.position.x = Math.cos(a) * 0.34;
      r3.current.position.z = Math.sin(a) * 0.34;
      r3.current.position.y = Math.cos(t * 0.9 + assetId + 2) * 0.08;
    }
  });

  return (
    <group position={[0, 0.7, 0]}>
      <mesh ref={r1}>
        <sphereGeometry args={[0.027, 5, 5]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh ref={r2}>
        <sphereGeometry args={[0.019, 5, 5]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh ref={r3}>
        <sphereGeometry args={[0.023, 5, 5]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

// ─── ATMOSPHERIC DUST ─────────────────────────────────────────────────────────

function DustParticle({ particle, index }) {
  const ref = useRef(null);
  const baseX = particle.position[0];
  const baseY = particle.position[1];
  const baseZ = particle.position[2];

  useFrame(({ clock }) => {
    if (!ref.current) {
      return;
    }

    const time = clock.elapsedTime * particle.speed;
    ref.current.position.x = baseX + Math.sin(time + index * 0.6) * particle.drift;
    ref.current.position.y = baseY + Math.sin(time * 0.9 + index) * 0.18;
    ref.current.position.z = baseZ + Math.cos(time * 0.7 + index * 0.5) * particle.drift;
    ref.current.material.opacity = 0.1 + Math.sin(time * 1.8 + index) * 0.04;
  });

  return (
    <mesh ref={ref} position={particle.position}>
      <sphereGeometry args={[particle.size, 8, 8]} />
      <meshBasicMaterial color="#a8c4ff" transparent opacity={0.10} depthWrite={false} />
    </mesh>
  );
}

function AtmosphericDust() {
  const particles = useState(() => {
    return Array.from({ length: 52 }, (_, index) => {
      const seed = index + 1;
      const seedX = deterministicNoise(seed * 0.53);
      const seedY = deterministicNoise(seed * 0.97);
      const seedZ = deterministicNoise(seed * 1.27);

      return {
        position: [
          THREE.MathUtils.lerp(-10, 10, seedX),
          THREE.MathUtils.lerp(0.4, 6.4, seedY),
          THREE.MathUtils.lerp(-10, 9, seedZ),
        ],
        size: THREE.MathUtils.lerp(0.03, 0.08, deterministicNoise(seed * 1.57)),
        speed: THREE.MathUtils.lerp(0.1, 0.28, deterministicNoise(seed * 2.03)),
        drift: THREE.MathUtils.lerp(0.08, 0.34, deterministicNoise(seed * 2.61)),
      };
    });
  })[0];

  return (
    <group>
      {particles.map((particle, index) => (
        <DustParticle key={index} particle={particle} index={index} />
      ))}
    </group>
  );
}

function AssetBillboard({ asset, isSelected }) {
  const cardRef = useRef(null);
  const baseTexture = useLoader(THREE.TextureLoader, asset.hologramImage);
  const texture = useMemo(() => {
    const nextTexture = baseTexture.clone();
    nextTexture.colorSpace = THREE.SRGBColorSpace;
    nextTexture.needsUpdate = true;
    return nextTexture;
  }, [baseTexture]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  const matRef = useRef(null);

  useFrame(({ camera, clock }, delta) => {
    if (!cardRef.current) return;
    const time = clock.elapsedTime;
    const distance = camera.position.distanceTo(HOTSPOT_POSITION.fromArray(asset.worldPosition));
    const proximity = 1 - THREE.MathUtils.clamp((distance - 1.1) / 4.2, 0, 1);

    // Spin continuously on Y — slow when idle, pause when selected
    const spinSpeed = isSelected ? 0.0 : 0.42;
    cardRef.current.rotation.y += delta * spinSpeed;

    // Raised high enough that the bottom edge (y - 0.44) always clears the gem top (y=0.9)
    cardRef.current.position.y = 1.72 + Math.sin(time * 1.1 + asset.id) * 0.04;

    // Scale by proximity / selection
    cardRef.current.scale.setScalar(isSelected ? 1.08 : 0.96 + proximity * 0.08);

    if (matRef.current) matRef.current.uniforms.uTime.value = time;
  });

  return (
    <group>
      <mesh ref={cardRef} position={[0, 1.72, 0.02]}>
        <planeGeometry args={[1.28, 0.88]} />
        <shaderMaterial
          ref={matRef}
          transparent
          depthWrite={false}
          toneMapped={false}
          side={THREE.DoubleSide}
          uniforms={{
            uMap:       { value: texture },
            uThreshold: { value: 0.22 },
            uTime:      { value: 0 },
          }}
          vertexShader={`
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform sampler2D uMap;
            uniform float uThreshold;
            uniform float uTime;
            varying vec2 vUv;

            void main() {
              vec4 tex = texture2D(uMap, vUv);
              float luminance = dot(tex.rgb, vec3(0.2126, 0.7152, 0.0722));
              float alphaMask = smoothstep(uThreshold, uThreshold + 0.1, luminance);
              if (alphaMask < 0.04) discard;

              // Subtle horizontal scanlines scrolling upward
              float scan = 1.0 - sin(vUv.y * 58.0 + uTime * 3.2) * 0.028;

              // Very gentle hologram flicker
              float flicker = 0.97 + sin(uTime * 2.1) * 0.03;

              vec3 color = tex.rgb * 1.1 * scan * flicker;
              gl_FragColor = vec4(color, tex.a * alphaMask);
            }
          `}
        />
      </mesh>
    </group>
  );
}

function HotspotBeacon({ asset, isSelected, onSelect, onClose }) {
  const groupRef  = useRef(null);
  const lightRef  = useRef(null);
  const ringRef   = useRef(null);
  const ring2Ref  = useRef(null);
  const gemRef    = useRef(null);
  const auraRef   = useRef(null);
  const [hovered, setHovered] = useState(false);

  const activate   = () => { setHovered(true);  document.body.style.cursor = "pointer"; };
  const deactivate = () => { setHovered(false); document.body.style.cursor = "default";  };
  const handleSelect = (e) => { e.stopPropagation(); onSelect(asset); };

  useFrame(({ clock, camera }) => {
    if (!groupRef.current || !lightRef.current || !ringRef.current) return;

    const time = clock.elapsedTime;
    const worldPosition = HOTSPOT_POSITION.fromArray(asset.worldPosition);
    const distance   = camera.position.distanceTo(worldPosition);
    const proximity  = 1 - THREE.MathUtils.clamp((distance - 2.2) / 7, 0, 1);
    const isInteractable = distance <= HOTSPOT_TRIGGER_DISTANCE;
    const isActive   = hovered || isSelected;

    // Float the whole beacon
    groupRef.current.position.y = asset.worldPosition[1] - 0.82 + Math.sin(time * 1.2 + asset.id) * 0.06;

    // Primary ring rotates clockwise
    ringRef.current.rotation.z = time * 0.18;

    // Second ring counter-rotates
    if (ring2Ref.current) ring2Ref.current.rotation.z = -time * 0.13;

    // Gem spins on Y, wobbles on X — like a cosmic body in orbit
    if (gemRef.current) {
      gemRef.current.rotation.y = time * 0.9;
      gemRef.current.rotation.x = Math.sin(time * 0.35 + asset.id) * 0.28;
    }

    // Aura pulses in scale — inhale / exhale rhythm
    if (auraRef.current) {
      const pulse = 1 + Math.sin(time * 1.5 + asset.id * 1.1) * 0.07;
      auraRef.current.scale.x = pulse;
      auraRef.current.scale.y = pulse;
    }

    lightRef.current.intensity = isActive || isInteractable ? 3.2 : 1.2 + proximity * 1.2;
    lightRef.current.distance  = isInteractable ? 7.5 : 4 + proximity * 2.5;
  });

  return (
    <group ref={groupRef} position={[asset.worldPosition[0], asset.worldPosition[1] - 0.82, asset.worldPosition[2]]}>
      {/* Invisible interaction colliders — kept tight so adjacent assets never overlap */}
      {/* Sphere around the gem — disabled when panel is open to prevent accidental toggle-off */}
      {!isSelected && (
        <mesh position={[0, 0.7, 0]} onClick={handleSelect} onPointerOver={activate} onPointerOut={deactivate}>
          <sphereGeometry args={[0.55, 16, 16]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
      {/* Plane over the billboard — hidden when selected so the Html panel's clicks don't bleed through */}
      {!isSelected && (
        <mesh position={[0, 1.72, 0.03]} onClick={handleSelect} onPointerOver={activate} onPointerOut={deactivate}>
          <planeGeometry args={[1.4, 1.0]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* In-world GenieChat dialog — anchor just above the billboard, panel extends upward */}
      {isSelected && (
        <Html position={[0, 2.2, 0]} zIndexRange={[200, 0]}>
          <div style={{ pointerEvents: "none" }}>
            <div className="genie-floating-panel" style={{ pointerEvents: "all" }}>
              <GenieChat asset={asset} onClose={onClose} />
            </div>
          </div>
        </Html>
      )}

      <pointLight ref={lightRef} color={asset.color} intensity={1.0} distance={4.6} decay={2} position={[0, 0.7, 0]} />

      {/* Pulsing ground aura */}
      <mesh ref={auraRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[1.45, 48]} />
        <meshBasicMaterial color={asset.color} transparent opacity={isSelected ? 0.16 : 0.10} depthWrite={false} />
      </mesh>

      {/* Inner solid ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[0.36, 0.62, 48]} />
        <meshBasicMaterial color={asset.color} transparent opacity={0.5} depthWrite={false} />
      </mesh>

      {/* Primary spinning ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.031, 0]}>
        <ringGeometry args={[0.78, 0.88, 64]} />
        <meshBasicMaterial color={asset.color} transparent opacity={isSelected ? 0.42 : 0.22} depthWrite={false} />
      </mesh>

      {/* Counter-rotating outer ring — gives orbital depth */}
      <mesh ref={ring2Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.033, 0]}>
        <ringGeometry args={[1.05, 1.13, 64]} />
        <meshBasicMaterial color={asset.color} transparent opacity={isSelected ? 0.28 : 0.13} depthWrite={false} />
      </mesh>

      {/* Spinning cosmic gem */}
      <mesh ref={gemRef} position={[0, 0.7, 0]}>
        <octahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial
          color={asset.color}
          emissive={asset.color}
          emissiveIntensity={2.2}
          roughness={0.08}
          metalness={0.35}
        />
      </mesh>

      {/* Orbiting micro-particles — like moons or asteroid belt */}
      <OrbitingParticles color={asset.color} assetId={asset.id} />

      {/* Stem */}
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.02, 0.04, 0.75, 12]} />
        <meshBasicMaterial color={asset.color} transparent opacity={0.44} depthWrite={false} />
      </mesh>

      <AssetBillboard asset={asset} isSelected={isSelected || hovered} />
    </group>
  );
}

function CameraRig({ assets, selectedAsset, isCoarsePointer }) {
  const initializedRef = useRef(false);
  const lookAtRef = useRef(DEFAULT_CAMERA_LOOK_AT.clone());

  useFrame(({ camera }, delta) => {
    if (!initializedRef.current) {
      camera.position.copy(DEFAULT_CAMERA_POSITION);
      camera.lookAt(DEFAULT_CAMERA_LOOK_AT);
      camera.rotation.order = "YXZ";
      initializedRef.current = true;
    }

    const activeAsset = selectedAsset
      ? assets.find((a) => a.id === selectedAsset.id) ?? null
      : null;

    if (activeAsset || isCoarsePointer) {
      TARGET_POSITION.fromArray(activeAsset?.worldViewPosition ?? DEFAULT_CAMERA_POSITION.toArray());
      TARGET_LOOK_AT.fromArray(activeAsset?.worldLookAt ?? DEFAULT_CAMERA_LOOK_AT.toArray());

      const viewBlend = activeAsset ? 0.5 : 0.32;
      const lookBlend = activeAsset ? 0.62 : 0.36;
      SUBTLE_VIEW.copy(DEFAULT_CAMERA_POSITION).lerp(TARGET_POSITION, viewBlend);
      SUBTLE_LOOK.copy(DEFAULT_CAMERA_LOOK_AT).lerp(TARGET_LOOK_AT, lookBlend);

      const posSmooth  = activeAsset ? 1.35 : 0.92;
      const lookSmooth = activeAsset ? 1.12 : 0.85;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, SUBTLE_VIEW.x, posSmooth,  delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, SUBTLE_VIEW.y, posSmooth,  delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, SUBTLE_VIEW.z, posSmooth,  delta);
      lookAtRef.current.x = THREE.MathUtils.damp(lookAtRef.current.x, SUBTLE_LOOK.x, lookSmooth, delta);
      lookAtRef.current.y = THREE.MathUtils.damp(lookAtRef.current.y, SUBTLE_LOOK.y, lookSmooth, delta);
      lookAtRef.current.z = THREE.MathUtils.damp(lookAtRef.current.z, SUBTLE_LOOK.z, lookSmooth, delta);
      camera.lookAt(lookAtRef.current);
    }
  });

  return null;
}

export default function Scene3D({ assets, selectedAsset, onSelectAsset, onClose }) {
  const [finePointer, setFinePointer] = useState(() => isFinePointerDevice());
  const orbitRef = useRef(null);

  // Keep pointer-type in sync (mouse vs touch/stylus)
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(pointer: fine) and (hover: hover)");
    const update = (e) => setFinePointer(e.matches);
    mq.addEventListener ? mq.addEventListener("change", update) : mq.addListener(update);
    return () => mq.removeEventListener ? mq.removeEventListener("change", update) : mq.removeListener(update);
  }, []);

  // Reset orbit target when an asset is deselected
  useEffect(() => {
    if (selectedAsset || !orbitRef.current) return;
    orbitRef.current.target.set(0, 1.35, 1.8);
    orbitRef.current.update();
  }, [selectedAsset]);

  return (
    <div className="scene-world">
      <Canvas
        camera={{ position: DEFAULT_CAMERA_POSITION.toArray(), fov: 58, near: 0.01, far: 140 }}
        dpr={[1, 1.5]}
        gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
        style={{ width: "100%", height: "100%", background: "transparent" }}
        onCreated={({ gl, camera }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          camera.lookAt(DEFAULT_CAMERA_LOOK_AT);
        }}
      >
        <fog attach="fog" args={["#060b18", 24, 110]} />
        <hemisphereLight intensity={0.9} color="#cfe3ff" groundColor="#6ca2d8" />
        <directionalLight position={[8, 10, 5]} intensity={1.2} color="#b8d7ff" />
        <directionalLight position={[-6, 8, -10]} intensity={0.5} color="#8ec5ff" />
        <ambientLight intensity={0.42} color="#dbeafe" />

        <StarField />
        <AtmosphericDust />

        {assets.map((asset) => (
          <HotspotBeacon
            key={asset.id}
            asset={asset}
            isSelected={selectedAsset?.id === asset.id}
            onSelect={(nextAsset) => {
              onSelectAsset(selectedAsset?.id === nextAsset.id ? null : nextAsset);
            }}
            onClose={onClose}
          />
        ))}

        <CameraRig
          assets={assets}
          selectedAsset={selectedAsset}
          isCoarsePointer={!finePointer}
        />

        <OrbitControls
          ref={orbitRef}
          enabled={!selectedAsset}
          enablePan
          enableDamping
          dampingFactor={0.12}
          minDistance={2.8}
          maxDistance={16}
          target={[0, 1.35, 1.8]}
          maxPolarAngle={Math.PI / 2.05}
          autoRotate={!selectedAsset}
          autoRotateSpeed={0.16}
        />
      </Canvas>
    </div>
  );
}
