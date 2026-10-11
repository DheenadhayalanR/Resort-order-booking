import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls, Float } from "@react-three/drei";
import * as THREE from "three";

const spots = [
  {
    id: "dining",
    label: "The dining room",
    sub: "Your guests scan. Their order is on its way.",
    pos: [-2.7, 0.35, -0.4],
    camera: [-6, 4.4, 7],
    look: [-2.4, 0.8, -0.5],
  },
  {
    id: "kitchen",
    label: "The kitchen",
    sub: "Every new order reaches the team in real time.",
    pos: [3.4, 0.4, -2.3],
    camera: [7, 4.1, 4],
    look: [3.2, 0.8, -2],
  },
  {
    id: "counter",
    label: "The billing counter",
    sub: "One clear bill. Payment after the meal.",
    pos: [-3.9, 0.4, -3.2],
    camera: [-7, 3.6, 1.5],
    look: [-3.9, 0.7, -3],
  },
];
function TableSet({ position, round = false }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.72, 0]} castShadow>
        <boxGeometry args={round ? [1.58, 0.12, 1.58] : [1.82, 0.12, 1.17]} />
        <meshStandardMaterial color="#39251b" roughness={0.58} />
      </mesh>
      <mesh position={[0, 0.8, 0]} castShadow>
        <boxGeometry args={round ? [1.72, 0.1, 1.72] : [1.96, 0.11, 1.31]} />
        <meshStandardMaterial
          color="#795237"
          roughness={0.31}
          metalness={0.06}
        />
      </mesh>
      {[
        [-0.62, 0.36, -0.35],
        [0.62, 0.36, -0.35],
        [-0.62, 0.36, 0.35],
        [0.62, 0.36, 0.35],
      ].map((p, i) => (
        <mesh key={i} position={p} castShadow>
          <cylinderGeometry args={[0.055, 0.075, 0.72, 8]} />
          <meshStandardMaterial color="#302a23" />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 1.23, 0, 0]}>
          <mesh position={[0, 0.43, 0]} castShadow>
            <boxGeometry args={[0.58, 0.13, 0.6]} />
            <meshStandardMaterial color="#8d6547" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.78, -0.24]} castShadow>
            <boxGeometry args={[0.58, 0.67, 0.11]} />
            <meshStandardMaterial color="#6c4b35" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <boxGeometry args={[0.07, 0.38, 0.07]} />
            <meshStandardMaterial color="#342b22" />
          </mesh>
        </group>
      ))}
      {[
        [-0.43, 0.87, -0.24],
        [0.43, 0.87, 0.24],
      ].map((p, i) => (
        <group key={i} position={p}>
          <mesh castShadow>
            <cylinderGeometry args={[0.19, 0.19, 0.026, 32]} />
            <meshStandardMaterial color="#eee5d3" roughness={0.24} />
          </mesh>
          <mesh position={[0, 0.018, 0]}>
            <cylinderGeometry args={[0.145, 0.145, 0.009, 32]} />
            <meshStandardMaterial color="#d4c3a1" roughness={0.3} />
          </mesh>
          <mesh position={[0.015, 0.055, 0.012]} scale={[1, 0.65, 0.8]}>
            <sphereGeometry args={[0.075, 16, 12]} />
            <meshStandardMaterial
              color={i === 0 ? "#c56c32" : "#c29a46"}
              roughness={0.62}
            />
          </mesh>
          <mesh position={[-0.05, 0.036, -0.028]}>
            <sphereGeometry args={[0.024, 12, 10]} />
            <meshStandardMaterial color="#6f8a4e" roughness={0.7} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.88, 0]}>
        <cylinderGeometry args={[0.09, 0.12, 0.12, 18]} />
        <meshStandardMaterial color="#b78b51" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.98, 0]}>
        <sphereGeometry args={[0.07, 12, 10]} />
        <meshStandardMaterial color="#52704b" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.89, -0.42]}>
        <cylinderGeometry args={[0.16, 0.16, 0.018, 24]} />
        <meshStandardMaterial
          color="#d3b77e"
          metalness={0.55}
          roughness={0.35}
        />
      </mesh>
    </group>
  );
}
function AnimatedPerson({
  position,
  rotation = 0,
  kind = "guest",
  phase = 0,
  reduced = false,
}) {
  const root = useRef(null);
  const torso = useRef(null);
  const leftArm = useRef(null);
  const rightArm = useRef(null);
  const seated = kind === "guest";
  const chef = kind === "chef";
  const outfit = chef ? "#eee8dc" : kind === "cashier" ? "#315b4b" : ["#7b4c69", "#506878", "#a76d43"][phase % 3];
  const pants = chef ? "#34313a" : kind === "cashier" ? "#252934" : "#38303a";
  const skin = ["#b97d59", "#d39a72", "#8c5c43"][phase % 3];
  const headY = seated ? 1.48 : 1.78;
  const shoulderY = seated ? 1.12 : 1.42;

  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime + phase * 1.7;
    if (root.current) {
      root.current.position.x = position[0] + (!seated ? Math.sin(t * (chef ? 1.15 : .65)) * (chef ? .11 : .035) : 0);
      root.current.position.y = position[1] + Math.sin(t * 1.7) * .012;
    }
    if (torso.current) torso.current.rotation.z = Math.sin(t * 1.2) * .018;
    if (leftArm.current) leftArm.current.rotation.x = Math.PI / 2 + Math.sin(t * (chef ? 2.3 : 1.35)) * (chef ? .16 : .055);
    if (rightArm.current) rightArm.current.rotation.x = Math.PI / 2 + Math.cos(t * (chef ? 1.9 : 1.1)) * (chef ? .14 : .05);
  });

  return (
    <group ref={root} position={position} rotation={[0, rotation, 0]}>
      {seated ? (
        <>
          <mesh position={[-.12, .43, .22]} castShadow>
            <boxGeometry args={[.17, .16, .58]} />
            <meshStandardMaterial color={pants} roughness={.85} />
          </mesh>
          <mesh position={[.12, .43, .22]} castShadow>
            <boxGeometry args={[.17, .16, .58]} />
            <meshStandardMaterial color={pants} roughness={.85} />
          </mesh>
        </>
      ) : (
        <>
          {[-1, 1].map((side) => (
            <group key={side}>
              <mesh position={[side * .12, .47, 0]} castShadow>
                <cylinderGeometry args={[.075, .095, .78, 10]} />
                <meshStandardMaterial color={pants} roughness={.8} />
              </mesh>
              <mesh position={[side * .12, .09, .09]} castShadow>
                <boxGeometry args={[.16, .12, .29]} />
                <meshStandardMaterial color="#211c25" roughness={.8} />
              </mesh>
            </group>
          ))}
        </>
      )}
      <mesh ref={torso} position={[0, seated ? .91 : 1.12, 0]} castShadow>
        <capsuleGeometry args={[seated ? .2 : .22, seated ? .3 : .55, 4, 10]} />
        <meshStandardMaterial color={outfit} roughness={.82} />
      </mesh>
      {kind === "cashier" && (
        <mesh position={[0, seated ? .84 : 1.02, .16]}>
          <boxGeometry args={[.3, .38, .035]} />
          <meshStandardMaterial color="#b8874c" roughness={.82} />
        </mesh>
      )}
      {[-1, 1].map((side) => (
        <group
          key={side}
          ref={side < 0 ? leftArm : rightArm}
          position={[side * .25, shoulderY, .1]}
          rotation={[Math.PI / 2, 0, side * .17]}
        >
          <mesh position={[0, .22, 0]} castShadow>
            <capsuleGeometry args={[.065, .34, 4, 8]} />
            <meshStandardMaterial color={outfit} roughness={.8} />
          </mesh>
          <mesh position={[0, .47, 0]}>
            <sphereGeometry args={[.07, 12, 10]} />
            <meshStandardMaterial color={skin} roughness={.8} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, headY, 0]} castShadow>
        <sphereGeometry args={[.205, 16, 14]} />
        <meshStandardMaterial color={skin} roughness={.8} />
      </mesh>
      <mesh position={[0, headY + .12, -.015]}>
        <sphereGeometry args={[.205, 16, 10, 0, Math.PI * 2, 0, Math.PI * .48]} />
        <meshStandardMaterial color={chef ? "#eee8dc" : "#28212a"} roughness={.95} />
      </mesh>
      {chef && (
        <group position={[0, headY + .2, 0]}>
          <mesh position={[0, .07, 0]}>
            <cylinderGeometry args={[.16, .19, .12, 16]} />
            <meshStandardMaterial color="#f4eee3" roughness={.8} />
          </mesh>
          {[-.1, 0, .1].map((x) => (
            <mesh key={x} position={[x, .14, 0]}>
              <sphereGeometry args={[.09, 10, 8]} />
              <meshStandardMaterial color="#fbf6ed" roughness={.8} />
            </mesh>
          ))}
        </group>
      )}
      <mesh position={[0, headY - .015, .192]}>
        <sphereGeometry args={[.035, 10, 8]} />
        <meshStandardMaterial color="#e5b18a" roughness={.65} />
      </mesh>
    </group>
  );
}
function Room({ selected, tour, onSelect, reduced }) {
  const orb = useRef(),
    cam = useRef({ elapsed: 0, index: 0 });
  const servicePath = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.7, 0.045, -0.4),
        new THREE.Vector3(-0.9, 0.045, 0.55),
        new THREE.Vector3(1.5, 0.045, -0.35),
        new THREE.Vector3(3.4, 0.045, -2.3),
        new THREE.Vector3(1.1, 0.045, -3.8),
        new THREE.Vector3(-1.8, 0.045, -3.6),
        new THREE.Vector3(-3.9, 0.045, -3.2),
      ]),
    [],
  );
  useFrame(({ camera }, dt) => {
    cam.current.elapsed += dt;
    if (tour && cam.current.elapsed > 4.7) {
      cam.current.elapsed = 0;
      cam.current.index = (cam.current.index + 1) % spots.length;
      onSelect(spots[cam.current.index].id);
    }
    const spot = spots.find((x) => x.id === selected) || spots[0];
    const desired = new THREE.Vector3(...spot.camera);
    if (reduced) camera.position.copy(desired);
    else camera.position.lerp(desired, 1 - Math.exp(-dt * 1.05));
    camera.lookAt(...spot.look);
    if (orb.current) {
      const t = reduced ? 0 : (performance.now() / 1000) % 9,
        phase = t / 3;
      let a, b, u;
      if (phase < 1) {
        a = [-2.7, 1.2, -0.4];
        b = [3.1, 1.25, -2];
        u = phase;
      } else if (phase < 2) {
        a = [3.1, 1.25, -2];
        b = [-3.9, 1.15, -3];
        u = phase - 1;
      } else {
        a = [-3.9, 1.15, -3];
        b = [-2.7, 1.2, -0.4];
        u = phase - 2;
      }
      orb.current.position.set(
        a[0] + (b[0] - a[0]) * u,
        a[1] + (b[1] - a[1]) * u + Math.sin(t * 3) * 0.14,
        a[2] + (b[2] - a[2]) * u,
      );
    }
  });
  return (
    <>
      <color attach="background" args={["#171713"]} />
      <fog attach="fog" args={["#171713", 12, 26]} />
      <ambientLight intensity={1.1} />
      <directionalLight
        position={[-3, 9, 4]}
        intensity={2.4}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight
        position={[3, 4, -3]}
        intensity={30}
        color="#ed9c48"
        distance={12}
      />
      <pointLight
        position={[-4, 3, -3]}
        intensity={17}
        color="#d7954d"
        distance={9}
      />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.04, 0]}
        receiveShadow
      >
        <planeGeometry args={[15, 11]} />
        <meshStandardMaterial color="#302820" roughness={0.82} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <planeGeometry args={[13.8, 9.8]} />
        <meshStandardMaterial
          color="#493a2c"
          roughness={0.42}
          metalness={0.08}
        />
      </mesh>
      <mesh>
        <tubeGeometry args={[servicePath, 100, 0.026, 8, false]} />
        <meshBasicMaterial color="#e99a42" transparent opacity={0.72} />
      </mesh>
      <mesh position={[0, 2, -5.4]}>
        <boxGeometry args={[15, 4.1, 0.2]} />
        <meshStandardMaterial color="#211f1b" roughness={0.92} />
      </mesh>
      {[-4.6, -1.5, 1.6, 4.65].map((x, i) => (
        <group key={`window-${i}`} position={[x, 2.25, -5.27]}>
          <mesh>
            <boxGeometry args={[2.25, 2.05, 0.055]} />
            <meshStandardMaterial
              color="#172c36"
              emissive="#182b35"
              emissiveIntensity={0.38}
              roughness={0.25}
            />
          </mesh>
          <mesh position={[0, 0, 0.04]}>
            <boxGeometry args={[0.035, 1.95, 0.035]} />
            <meshStandardMaterial color="#c39a58" metalness={0.55} />
          </mesh>
          <mesh position={[0, 0, 0.04]}>
            <boxGeometry args={[2.15, 0.035, 0.035]} />
            <meshStandardMaterial color="#c39a58" metalness={0.55} />
          </mesh>
          <mesh position={[0, 0.98, 0]}>
            <boxGeometry args={[2.35, 0.08, 0.12]} />
            <meshStandardMaterial color="#765039" roughness={0.5} />
          </mesh>
        </group>
      ))}
      <mesh position={[-7.5, 2, 0]}>
        <boxGeometry args={[0.2, 4.1, 11]} />
        <meshStandardMaterial color="#29241e" />
      </mesh>
      <mesh position={[7.5, 2, 0]}>
        <boxGeometry args={[0.2, 4.1, 11]} />
        <meshStandardMaterial color="#28231d" />
      </mesh>
      {[-5, -2, 1, 4].map((x, i) => (
        <group key={i} position={[x, 3.86, -0.8]}>
          <mesh>
            <cylinderGeometry args={[0.13, 0.13, 0.2, 20]} />
            <meshStandardMaterial color="#cda565" metalness={0.45} />
          </mesh>
          <mesh position={[0, -0.2, 0]}>
            <cylinderGeometry args={[0.38, 0.21, 0.28, 24, 1, true]} />
            <meshStandardMaterial
              color="#27231e"
              metalness={0.3}
              roughness={0.32}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, -0.37, 0]}>
            <sphereGeometry args={[0.085, 16, 12]} />
            <meshStandardMaterial
              color="#ffcf83"
              emissive="#ff9d42"
              emissiveIntensity={2.3}
            />
          </mesh>
          <pointLight
            position={[0, -0.38, 0]}
            color="#ffbd72"
            intensity={15}
            distance={5}
          />
        </group>
      ))}
      <TableSet position={[-2.7, 0, -0.4]} />
      <TableSet position={[-0.2, 0, -1.7]} round />
      <TableSet position={[-2.25, 0, -3.2]} round />
      <TableSet position={[1.8, 0, 0.4]} />
      <group position={[3.8, 0, -3]}>
        <mesh position={[0, 0.68, 0]} castShadow>
          <boxGeometry args={[3.2, 1.35, 1.1]} />
          <meshStandardMaterial color="#553d2c" />
        </mesh>
        <mesh position={[0, 1.39, 0.02]}>
          <boxGeometry args={[3.35, 0.1, 1.2]} />
          <meshStandardMaterial color="#c18d4f" metalness={0.2} />
        </mesh>
        <mesh position={[0, 1.65, -0.3]}>
          <boxGeometry args={[2.5, 0.35, 0.08]} />
          <meshStandardMaterial
            color="#20231c"
            emissive="#a65e25"
            emissiveIntensity={0.35}
          />
        </mesh>
      </group>
      <group position={[-4, 0, -3.2]}>
        <mesh position={[0, 0.66, 0]} castShadow>
          <boxGeometry args={[2.2, 1.3, 0.8]} />
          <meshStandardMaterial color="#593c2a" />
        </mesh>
        <mesh position={[0, 1.34, 0.02]}>
          <boxGeometry args={[2.3, 0.1, 0.9]} />
          <meshStandardMaterial color="#c19c61" />
        </mesh>
        <mesh position={[0, 2.12, -0.4]}>
          <boxGeometry args={[1.65, 0.9, 0.1]} />
          <meshStandardMaterial
            color="#20251e"
            emissive="#713f1f"
            emissiveIntensity={0.22}
          />
        </mesh>
      </group>
      <AnimatedPerson position={[-3.93, 0, -0.4]} rotation={Math.PI / 2} phase={0} reduced={reduced} />
      <AnimatedPerson position={[-1.47, 0, -0.4]} rotation={-Math.PI / 2} phase={1} reduced={reduced} />
      <AnimatedPerson position={[-1.43, 0, -1.7]} rotation={Math.PI / 2} phase={2} reduced={reduced} />
      <AnimatedPerson position={[1.03, 0, -1.7]} rotation={-Math.PI / 2} phase={1} reduced={reduced} />
      <AnimatedPerson position={[-1.02, 0, -3.2]} rotation={-Math.PI / 2} phase={0} reduced={reduced} />
      <AnimatedPerson position={[3.05, 0, -2.45]} rotation={Math.PI} kind="chef" phase={1} reduced={reduced} />
      <AnimatedPerson position={[4.35, 0, -2.55]} rotation={Math.PI} kind="chef" phase={2} reduced={reduced} />
      <AnimatedPerson position={[-4, 0, -3.82]} rotation={0} kind="cashier" phase={1} reduced={reduced} />
      {spots.map((s) => (
        <Float key={s.id} speed={1.2} floatIntensity={0.12}>
          <group
            position={s.pos}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(s.id);
            }}
          >
            <mesh>
              <sphereGeometry
                args={[selected === s.id ? 0.17 : 0.12, 20, 20]}
              />
              <meshStandardMaterial
                color={selected === s.id ? "#f5c775" : "#dda550"}
                emissive="#bf7839"
                emissiveIntensity={selected === s.id ? 1.4 : 0.75}
              />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.27, 20, 20]} />
              <meshBasicMaterial color="#f7bd67" transparent opacity={0.13} />
            </mesh>
            <Html distanceFactor={11} position={[0, 0.43, 0]}>
              <button
                className={`scene-hotspot ${selected === s.id ? "selected" : ""}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(s.id);
                }}
              >
                {s.label}
              </button>
            </Html>
          </group>
        </Float>
      ))}
      <mesh ref={orb}>
        <sphereGeometry args={[0.12, 20, 20]} />
        <meshStandardMaterial
          color="#ffe2a5"
          emissive="#f3913d"
          emissiveIntensity={3}
        />
      </mesh>
      <OrbitControls
        enablePan={false}
        minDistance={5}
        maxDistance={15}
        maxPolarAngle={Math.PI / 2.05}
        target={[-1, 0.8, -1]}
      />
    </>
  );
}

function HeroAmbient({ reduced }) {
  const dust = useRef(null);
  const halo = useRef(null);
  const positions = useMemo(() => {
    const points = new Float32Array(96 * 3);
    for (let i = 0; i < 96; i += 1) {
      points[i * 3] = Math.random() * 10 - 5;
      points[i * 3 + 1] = Math.random() * 5 - 2.5;
      points[i * 3 + 2] = Math.random() * 2 - 1;
    }
    return points;
  }, []);

  useFrame(({ clock }, delta) => {
    if (reduced) return;
    if (dust.current) dust.current.rotation.y += delta * 0.012;
    if (halo.current) {
      halo.current.rotation.z = Math.sin(clock.elapsedTime * 0.12) * 0.08;
      halo.current.rotation.x = Math.cos(clock.elapsedTime * 0.1) * 0.04;
    }
  });

  return (
    <>
      <points ref={dust}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#f2cf91"
          size={0.025}
          transparent
          opacity={0.55}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
      <group ref={halo} position={[2.2, 0.15, -1]}>
        <mesh rotation={[0.62, 0.15, 0.2]}>
          <torusGeometry args={[1.2, 0.008, 8, 120]} />
          <meshBasicMaterial color="#e4bd79" transparent opacity={0.5} />
        </mesh>
        <mesh rotation={[0.62, -0.22, -0.35]}>
          <torusGeometry args={[1.48, 0.004, 8, 120]} />
          <meshBasicMaterial color="#fff0cf" transparent opacity={0.25} />
        </mesh>
      </group>
    </>
  );
}

export default function RestaurantScene({ onStaff, onOrder }) {
  const [selected, setSelected] = useState("dining"),
    [tour, setTour] = useState(false);
  const [tables, setTables] = useState([]),
    [choosing, setChoosing] = useState(false);
  useEffect(() => {
    fetch("/api/tables/public")
      .then((r) => (r.ok ? r.json() : []))
      .then(setTables)
      .catch(() => setTables([]));
  }, []);
  const pickTable = (table) => {
    location.href = `/menu?table=${encodeURIComponent(table.number)}&qr=${encodeURIComponent(table.qrToken)}`;
  };
  const reduced = useMemo(
    () =>
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false,
    [],
  );
  const spot = spots.find((x) => x.id === selected) || spots[0];
  return (
    <main className="landing-shell">
      <header className="landing-nav">
        <a className="landing-logo" href="/">
          <i>✳</i>
          <span>
            <b>The Waterfall Restaurant</b>
            {/* <small>RESTAURANT</small> */}
          </span>
        </a>
        <div className="landing-nav-links">
          <a href="#experience">The experience</a>
          <a href="#workflow">How it works</a>
        </div>
        <button className="landing-staff" onClick={onStaff}>
          Team sign in <ArrowRightIcon />
        </button>
      </header>
      <section className="landing-hero">
        <div className="landing-copy">
          <span className="landing-kicker">
            <i /> A MORE THOUGHTFUL WAY TO DINE
          </span>
          <h1>
            Good food.
            <br />A little <em>more magic.</em>
          </h1>
          <p>
            From the first scan to the last plate, a smoother restaurant
            experience for everyone at the table.
          </p>
          <div className="landing-ctas">
            <button className="landing-order" onClick={() => setChoosing(true)}>
              Explore the menu <ArrowRightIcon />
            </button>
            <button
              className="landing-tour"
              onClick={() =>
                document
                  .getElementById("experience")
                  ?.scrollIntoView({ behavior: reduced ? "instant" : "smooth" })
              }
            >
              Take a look around <span>↓</span>
            </button>
          </div>
          <div className="landing-proof">
            <div className="proof-avatars">
              <i>R</i>
              <i>M</i>
              <i>A</i>
            </div>
            <span>
              <b>Good food brings people together</b>
              <small>A more connected dining room.</small>
            </span>
          </div>
        </div>
        <div className="landing-hero-image">
          <div className="hero-image-shade" />
          <Canvas
            className="hero-atmosphere"
            aria-hidden="true"
            camera={{ position: [0, 0, 8], fov: 48 }}
            dpr={[1, 1]}
            gl={{ alpha: true, antialias: false, powerPreference: "low-power" }}
          >
            <HeroAmbient reduced={reduced} />
          </Canvas>
          <div className="hero-image-label">
            <i /> THE WATERFALL RESTAURANT <span>·</span> INDIRANAGAR
          </div>
        </div>
        <div className="landing-vertical">
          A GOOD EVENING, WELL SERVED &nbsp; ✳ &nbsp; EST. 2024
        </div>
      </section>
      <section className="walkthrough-section" id="experience">
        <div className="walkthrough-top">
          <div>
            <span className="landing-kicker">
              <i /> ONE RESTAURANT, IN SYNC
            </span>
            <h2>
              A better view
              <br />
              of <em>the whole room.</em>
            </h2>
          </div>
          <div className="walkthrough-intro">
            <p>
              Follow an order from a guest’s table to the kitchen, then to the
              counter. Explore each part of The Waterfall Restaurant.
            </p>
            <button
              className={`play-tour ${tour ? "is-playing" : ""}`}
              onClick={() => setTour((x) => !x)}
            >
              {tour ? "Pause walkthrough" : "Play restaurant walkthrough"}
              <span>{tour ? "Ⅱ" : "▶"}</span>
            </button>
          </div>
        </div>
        <div className="scene-frame">
          <div className="scene-topline">
            <span>
              <i /> LIVE EXPERIENCE PREVIEW
            </span>
            <span>
              DRAG TO LOOK AROUND <b>↗</b>
            </span>
          </div>
          <div className="scene-canvas">
            <Canvas
              fallback={
                <div className="scene-fallback">
                  3D preview isn’t available on this device. Explore the
                  restaurant areas below.
                </div>
              }
              shadows
              camera={{ position: [-6, 4.4, 7], fov: 43 }}
              dpr={[1, 1.5]}
              gl={{ antialias: false, powerPreference: "low-power" }}
            >
              <Suspense fallback={null}>
                <Room
                  selected={selected}
                  tour={tour && !reduced}
                  onSelect={setSelected}
                  reduced={reduced}
                />
              </Suspense>
            </Canvas>
            {reduced && (
              <div className="motion-note">
                Reduced motion is on. Select a room area to explore.
              </div>
            )}
            <div className="scene-card">
              <span className="scene-card-step">
                0{spots.findIndex((x) => x.id === spot.id) + 1} <i /> 03
              </span>
              <b>{spot.label}</b>
              <p>{spot.sub}</p>
              <div className="scene-card-links">
                {spots.map((s) => (
                  <button
                    aria-label={`View ${s.label}`}
                    key={s.id}
                    onClick={() => setSelected(s.id)}
                    className={selected === s.id ? "active" : ""}
                  />
                ))}
              </div>
            </div>
            <div className="scene-order-path">
              <span className="path-dot" /> ORDER <b>ST-7A31C0</b>
              <i /> TABLE → KITCHEN → COUNTER
            </div>
          </div>
          <div className="scene-caption">
            <span>✳ &nbsp; A small peek into the experience</span>
            <span>BUILT FOR THE WAY RESTAURANTS REALLY WORK</span>
          </div>
        </div>
      </section>
      <section className="landing-workflow" id="workflow">
        <div className="workflow-title">
          <span className="landing-kicker">
            <i /> SIMPLE BY DESIGN
          </span>
          <h2>
            Every step, <em>in its place.</em>
          </h2>
        </div>
        <div className="workflow-steps">
          {[
            [
              "01",
              "A table-side hello",
              "Scan the QR. The menu already knows your table.",
              "⌗",
            ],
            [
              "02",
              "A little something",
              "Choose your favourites and send them straight to the kitchen.",
              "✳",
            ],
            [
              "03",
              "Made with care",
              "The team sees each order and keeps you in the loop.",
              "♨",
            ],
            [
              "04",
              "Settle in, then settle up",
              "Enjoy your meal. Pay at the counter when you’re ready.",
              "↗",
            ],
          ].map(([n, t, d, i]) => (
            <article key={n}>
              <span className="workflow-icon">{i}</span>
              <small>{n} / THE EXPERIENCE</small>
              <h3>{t}</h3>
              <p>{d}</p>
            </article>
          ))}
        </div>
      </section>
      <footer className="landing-footer">
        <span>✳ &nbsp; THE WATERFALL RESTAURANT</span>
        <small>GOOD FOOD TASTES BETTER TOGETHER.</small>
        <button onClick={onStaff}>
          Team sign in <ArrowRightIcon />
        </button>
      </footer>
      {choosing && (
        <div className="modal-backdrop" onClick={() => setChoosing(false)}>
          <section
            className="table-picker"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="picker-close" onClick={() => setChoosing(false)}>
              ×
            </button>
            <span className="landing-kicker">
              <i /> WELCOME TO THE WATERFALL RESTAURANT
            </span>
            <h2>Which table are you at?</h2>
            <p>
              Choose your table to open its menu. At the restaurant, scan your
              table’s QR code to do this automatically.
            </p>
            {tables.length ? (
              <div className="picker-tables">
                {tables.map((t) => (
                  <button key={t.number} onClick={() => pickTable(t)}>
                    {t.number}
                    <span>View menu →</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="picker-empty">
                Tables are not set up yet. Ask your team to add tables and print
                their QR codes.
              </p>
            )}
            <small>
              NO ACCOUNT NEEDED · PAY AT THE COUNTER AFTER YOUR MEAL
            </small>
          </section>
        </div>
      )}
    </main>
  );
}
function ArrowRightIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 10h11m-4-4 4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
