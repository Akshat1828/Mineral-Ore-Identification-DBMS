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

    // All geometries use reliable built-in Three.js primitives with scaling
    const geometry = useMemo(() => {
        switch (geometryType) {
            case 'triclinic': {
                // Asymmetric: icosahedron (20 faces, irregular-looking)
                const g = new THREE.IcosahedronGeometry(1.3, 0);
                g.scale(0.8, 1.3, 1.0);
                return g;
            }
            case 'monoclinic': {
                // Prismatic with oblique habit: elongated dodecahedron
                const g = new THREE.DodecahedronGeometry(1.2, 0);
                g.scale(0.7, 1.5, 0.9);
                return g;
            }
            case 'orthorhombic': {
                // Dipyramidal: stretched octahedron (3 unequal axes)
                const g = new THREE.OctahedronGeometry(1.3, 0);
                g.scale(1.0, 1.5, 0.7);
                return g;
            }
            case 'tetragonal': {
                // Bipyramidal: tall octahedron (2 equal short + 1 long axis)
                const g = new THREE.OctahedronGeometry(1.2, 0);
                g.scale(1.0, 1.8, 1.0);
                return g;
            }
            case 'hexagonal': {
                // Classic hex prism (quartz, beryl, emerald)
                const g = new THREE.CylinderGeometry(1.0, 1.0, 2.4, 6);
                return g;
            }
            case 'trigonal': {
                // Rhombohedral: slightly squished octahedron
                const g = new THREE.OctahedronGeometry(1.4, 0);
                g.scale(1.0, 1.2, 0.85);
                return g;
            }
            case 'cubic': {
                // Perfect octahedron — the classic diamond/garnet habit
                return new THREE.OctahedronGeometry(1.5, 0);
            }
            case 'amorphous': {
                // No crystal structure — smooth rounded blob (obsidian, opal)
                return new THREE.IcosahedronGeometry(1.4, 2);
            }
            default: {
                // Unknown/fallback: dodecahedron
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
                    transmission={isColorless ? 1.0 : transmission}
                    thickness={thickness}
                    ior={ior}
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
