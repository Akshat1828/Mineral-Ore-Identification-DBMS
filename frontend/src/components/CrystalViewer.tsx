/*
Core file role:
- Purpose: 3D mineral specimen renderer.
- Behavior: Maps crystal-system category to Three.js geometry and applies optical material settings.
- Cross references: src/app/page.tsx, src/components/CompareSection.tsx, src/types/mineral.ts.
*/

"use client";

import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, Float, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
interface CrystalProps {
    color?: string;
    roughness?: number;
    transmission?: number;
    thickness?: number;
    ior?: number;
    geometryType?: 'triclinic' | 'monoclinic' | 'orthorhombic' | 'tetragonal' | 'hexagonal' | 'trigonal' | 'cubic' | 'amorphous' | 'unknown';
}

function CrystalMesh({
    color = "#8b5cf6",
    roughness = 0.05,
    transmission = 1.0,
    thickness = 2.0,
    ior = 1.5,
    geometryType = 'unknown',
}: CrystalProps) {
    const meshRef = useRef<THREE.Mesh>(null);

    useFrame((state, delta) => {
        if (meshRef.current) {
            meshRef.current.rotation.y += delta * 0.2;
            meshRef.current.rotation.x += delta * 0.05;
        }
    });

    // All geometries use reliable built-in Three.js primitives with procedural scaling
    // This provides a visual representation of the mineral's crystal system (symmetry group)
    const geometry = useMemo(() => {
        switch (geometryType) {
            case 'triclinic': {
                // Triclinic: Lowest symmetry, no axes of symmetry. Represented by asymm icosahedron
                const g = new THREE.IcosahedronGeometry(1.3, 0);
                g.scale(0.8, 1.3, 1.0);
                return g;
            }
            case 'monoclinic': {
                // Monoclinic: One 2-fold axis. Represented by elongated skewed dodecahedron
                const g = new THREE.DodecahedronGeometry(1.2, 0);
                g.scale(0.7, 1.5, 0.9);
                return g;
            }
            case 'orthorhombic': {
                // Orthorhombic: Three mutually perpendicular 2-fold axes. Stretched octahedron
                const g = new THREE.OctahedronGeometry(1.3, 0);
                g.scale(1.0, 1.5, 0.7);
                return g;
            }
            case 'tetragonal': {
                // Tetragonal: One 4-fold axis. Tall octahedron with equal horizontal axes
                const g = new THREE.OctahedronGeometry(1.2, 0);
                g.scale(1.0, 1.8, 1.0);
                return g;
            }
            case 'hexagonal': {
                // Hexagonal: One 6-fold axis. Classic hexagonal prism (e.g. Quartz/Beryl)
                const g = new THREE.CylinderGeometry(1.0, 1.0, 2.4, 6);
                return g;
            }
            case 'trigonal': {
                // Trigonal: One 3-fold axis. Rhombohedral approximation
                const g = new THREE.OctahedronGeometry(1.4, 0);
                g.scale(1.0, 1.2, 0.85);
                return g;
            }
            case 'cubic': {
                // Cubic: High symmetry (Diamond, Garnet). Perfect Octahedron
                return new THREE.OctahedronGeometry(1.5, 0);
            }
            case 'amorphous': {
                // Amorphous (Non-crystalline): Glassy blobs like Obsidian or Opal
                return new THREE.IcosahedronGeometry(1.4, 2);
            }
            default: {
                // Fallback for unknown structures
                return new THREE.DodecahedronGeometry(1.4, 0);
            }
        }
    }, [geometryType]);

    const isColorless = color === '#ffffff' || color.toLowerCase() === 'white';

    return (
        <Float floatIntensity={2} rotationIntensity={0.8} speed={2}>
            <mesh ref={meshRef} geometry={geometry} castShadow receiveShadow>
                <meshPhysicalMaterial
                    color={color}
                    metalness={0.0}
                    roughness={isColorless ? 0.0 : roughness}
                    transmission={isColorless ? 1.0 : transmission} // Optical transparency
                    thickness={thickness}
                    ior={ior} // Refractive Index mapping
                    envMapIntensity={2.0}
                    clearcoat={isColorless ? 1.0 : 0.5}
                    clearcoatRoughness={0.0}
                    attenuationColor={color}
                    attenuationDistance={isColorless ? 10 : 2}
                    flatShading={true}
                    side={THREE.DoubleSide}
                />
            </mesh>
        </Float>
    );
}

export default function CrystalViewer({ properties }: { properties?: CrystalProps }) {
    return (
        <div className="w-full h-full relative">
            <Canvas camera={{ position: [0, 0, 5], fov: 45 }}>
                <ambientLight intensity={0.5} />
                <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} intensity={1} castShadow />

                <OrbitControls
                    enableZoom={false}
                    enablePan={false}
                    enableDamping={true}
                    dampingFactor={0.05}
                    minPolarAngle={Math.PI / 4}
                    maxPolarAngle={Math.PI - Math.PI / 4}
                />

                <CrystalMesh {...properties} />

                <Environment preset="city" />
                <ContactShadows position={[0, -2, 0]} opacity={0.5} scale={10} blur={2} far={4} color="#000000" />
            </Canvas>
            <div className="absolute inset-x-0 bottom-4 text-center pointer-events-none text-white/50 text-sm">
                Drag to rotate
            </div>
        </div>
    );
}
