import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function OrchidField() {
  const stars = useRef(null);
  const orbit = useRef(null);
  const petals = useRef(null);
  const points = useMemo(() => {
    const vertices = new Float32Array(420 * 3);
    for (let i = 0; i < 420; i += 1) {
      const seed = i * 127.1;
      vertices[i * 3] = ((seed * 0.017) % 1) * 34 - 17;
      vertices[i * 3 + 1] = ((seed * 0.031) % 1) * 18 - 9;
      vertices[i * 3 + 2] = -2 - ((seed * 0.013) % 1) * 18;
    }
    return vertices;
  }, []);

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime;
    if (stars.current) {
      stars.current.rotation.z = Math.sin(time * 0.025) * 0.025;
      stars.current.position.y = Math.sin(time * 0.08) * 0.12;
    }
    if (orbit.current) {
      orbit.current.rotation.z += delta * 0.012;
      orbit.current.rotation.x = Math.sin(time * 0.08) * 0.08;
    }
    if (petals.current) {
      petals.current.children.forEach((petal, index) => {
        const phase = index * 1.71;
        petal.position.y = petal.userData.originY + Math.sin(time * 0.16 + phase) * 0.28;
        petal.position.x = petal.userData.originX + Math.sin(time * 0.09 + phase) * 0.16;
        petal.rotation.z += delta * (index % 2 ? -0.025 : 0.025);
        petal.rotation.x = Math.sin(time * 0.11 + phase) * 0.24;
      });
    }
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <pointLight position={[-7, 4, 3]} intensity={16} color="#d970b3" distance={24} />
      <pointLight position={[8, -4, 2]} intensity={11} color="#d5a65f" distance={20} />
      <points ref={stars}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[points, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#ecc7ed"
          size={0.04}
          transparent
          opacity={0.48}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
      <group ref={orbit} position={[1, 0, -7]}>
        <mesh rotation={[0.68, 0.18, 0.28]}>
          <torusGeometry args={[7.7, 0.012, 8, 180]} />
          <meshBasicMaterial color="#c76dab" transparent opacity={0.19} />
        </mesh>
        <mesh rotation={[0.72, -0.24, -0.32]}>
          <torusGeometry args={[9.2, 0.008, 8, 180]} />
          <meshBasicMaterial color="#d8b276" transparent opacity={0.14} />
        </mesh>
      </group>
      <group ref={petals}>
        {Array.from({ length: 18 }, (_, index) => {
          const x = ((index * 37) % 31) - 15;
          const y = ((index * 19) % 17) - 8;
          const z = -2 - (index % 5) * 2.2;
          return (
            <mesh
              key={index}
              position={[x, y, z]}
              scale={[0.16 + (index % 3) * 0.035, 0.065, 0.025]}
              rotation={[0.2, 0.35, index * 0.7]}
              userData={{ originX: x, originY: y }}
            >
              <sphereGeometry args={[1, 12, 8]} />
              <meshPhysicalMaterial
                color={index % 3 === 0 ? "#d875b5" : "#b65a9a"}
                emissive="#59244f"
                emissiveIntensity={0.45}
                roughness={0.32}
                metalness={0.08}
                clearcoat={0.7}
                transparent
                opacity={0.48}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          );
        })}
      </group>
    </>
  );
}

export default function PortalAtmosphere() {
  const reduced = useMemo(
    () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false,
    [],
  );

  return (
    <Canvas
      className="portal-atmosphere"
      aria-hidden="true"
      camera={{ position: [0, 0, 12], fov: 48 }}
      dpr={[1, 1.15]}
      frameloop={reduced ? "demand" : "always"}
      gl={{ alpha: true, antialias: false, powerPreference: "low-power" }}
    >
      {!reduced && <OrchidField />}
    </Canvas>
  );
}
