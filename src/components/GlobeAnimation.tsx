"use client";

import React, { useMemo, useState, useEffect } from "react";

interface GlobeAnimationProps {
    className?: string;
}

export default function GlobeAnimation({ className = "" }: GlobeAnimationProps) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // --- GRID GENERATION ---
    // We create HTML elements that will be positioned in 3D space
    const numMeridians = 12; // 12 full circles = 24 semi-circle lines visually
    const numParallels = 7; // North/South pairs
    const radius = 450;

    const meridians = useMemo(() => {
        const els = [];
        for (let i = 0; i < numMeridians; i++) {
            const angle = (i * 180) / numMeridians;
            els.push(
                <div
                    key={`meridian-${i}`}
                    className="absolute inset-0 rounded-full border border-white/20 pointer-events-none"
                    style={{
                        transform: `rotateY(${angle}deg)`,
                    }}
                />
            );
        }
        return els;
    }, []);

    const parallels = useMemo(() => {
        const els = [];
        // Equator
        els.push(
            <div
                key="equator"
                className="absolute rounded-full border border-white/25 pointer-events-none"
                style={{
                    width: radius * 2,
                    height: radius * 2,
                    left: '50%',
                    top: '50%',
                    transform: 'translate(-50%, -50%) rotateX(90deg)',
                }}
            />
        );

        for (let i = 1; i <= numParallels; i++) {
            // Angle from equator (0 to 90)
            const angle = (i * 90) / (numParallels + 1);
            const radAngle = (angle * Math.PI) / 180;

            const circleRadius = radius * Math.cos(radAngle);
            const yOffset = radius * Math.sin(radAngle);

            // North
            els.push(
                <div
                    key={`north-${i}`}
                    className="absolute rounded-full border border-white/20 pointer-events-none"
                    style={{
                        width: circleRadius * 2,
                        height: circleRadius * 2,
                        left: '50%',
                        top: '50%',
                        transform: `translate(-50%, -50%) translateY(${-yOffset}px) rotateX(90deg)`,
                    }}
                />
            );

            // South
            els.push(
                <div
                    key={`south-${i}`}
                    className="absolute rounded-full border border-white/20 pointer-events-none"
                    style={{
                        width: circleRadius * 2,
                        height: circleRadius * 2,
                        left: '50%',
                        top: '50%',
                        transform: `translate(-50%, -50%) translateY(${yOffset}px) rotateX(90deg)`,
                    }}
                />
            );
        }
        return els;
    }, []);

    if (!mounted) return null;

    return (
        <div className={`fixed inset-0 flex items-center justify-center overflow-hidden pointer-events-none bg-black ${className}`} style={{ zIndex: 0 }}>
            {/* 
                CSS 3D Scene Container 
                Perspective gives the 3D depth. 
             */}
            <div
                className="relative flex items-center justify-center"
                style={{
                    perspective: '1200px', // Camera distance
                    width: '100%',
                    height: '100%',
                }}
            >
                {/* 
                   Tilted Axis Wrapper
                   Stays static, just provides the 23.5deg tilt.
                */}
                <div
                    className="relative flex items-center justify-center"
                    style={{
                        transformStyle: 'preserve-3d',
                        transform: 'rotateZ(23.5deg)',
                        width: radius * 2,
                        height: radius * 2,
                    }}
                >
                    {/* 
                       Spinning Globe Wrapper
                       Rotates infinitely around the Y axis (which is now tilted).
                       Uses raw CSS keyframes injection for simplicity or inline style.
                    */}
                    <div
                        className="absolute inset-0"
                        style={{
                            transformStyle: 'preserve-3d',
                            animation: 'spinGlobe 120s linear infinite', // Very slow, fluid spin
                        }}
                    >
                        {/* 
                           Inner Glow (Pseudo-core)
                           Optional: Adds some density to the center
                        */}
                        <div className="absolute inset-0 rounded-full bg-white/5 blur-3xl transform scale-75" style={{ transformStyle: 'preserve-3d' }} />

                        {meridians}
                        {parallels}

                        {/* Outer Glow Halo (Static inside the spin group? No, should be outside) */}
                    </div>

                    {/* Fixed Outer Halo (Doesn't Spin, but Tilts with Axis) */}
                    <div className="absolute inset-0 rounded-full border border-white/20 opacity-50" />
                </div>
            </div>

            {/* Global Styles for Keyframes */}
            <style jsx global>{`
                @keyframes spinGlobe {
                    from { transform: rotateY(0deg); }
                    to { transform: rotateY(360deg); }
                }
             `}</style>

            {/* Radial Gradient Overlay for "Fade to Black" edges */}
            <div className="absolute inset-0 bg-radial-gradient from-transparent via-transparent to-black pointer-events-none" />
        </div>
    );
}
