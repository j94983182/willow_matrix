"use client";

import { useEffect, useRef } from "react";

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    color: string;
    friction: number;
    ease: number;
}

export default function InteractiveBackground() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const particlesRef = useRef<Particle[]>([]);
    const mouseRef = useRef({ x: 0, y: 0, active: false });
    const gravityRef = useRef(0); // Strength of pull
    const lastMousePos = useRef({ x: 0, y: 0 });
    const animationFrameRef = useRef<number>();
    const timeRef = useRef(0); // Track time for subtle animations

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const initParticles = () => {
            // Reset canvas size refs
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;

            const particles: Particle[] = [];
            const count = Math.floor((window.innerWidth * window.innerHeight) / 2000); // More particles

            for (let i = 0; i < count; i++) {
                // Mix of purple and blue particles for enhanced visual effect
                const useBlue = Math.random() > 0.5;
                const color = useBlue
                    ? `rgba(98, 206, 243, ${Math.random() * 0.3 + 0.1})`  // Blue with higher opacity
                    : `rgba(157, 78, 221, ${Math.random() * 0.3 + 0.1})`; // Purple with higher opacity

                particles.push({
                    x: Math.random() * window.innerWidth,
                    y: Math.random() * window.innerHeight,
                    vx: (Math.random() - 0.5) * 0.5,
                    vy: (Math.random() - 0.5) * 0.5,
                    radius: Math.random() * 1.2 + 0.3,
                    color: color,
                    friction: 0.96,
                    ease: Math.random() * 0.1 + 0.05,
                });
            }
            particlesRef.current = particles;
        };

        const resizeCanvas = () => {
            initParticles();
        };

        const handleMouseMove = (e: MouseEvent) => {
            mouseRef.current = { x: e.clientX, y: e.clientY, active: true };
            const distMoved = Math.hypot(e.clientX - lastMousePos.current.x, e.clientY - lastMousePos.current.y);
            if (distMoved > 5) {
                gravityRef.current = Math.max(0, gravityRef.current - 0.5);
            }
            lastMousePos.current = { x: e.clientX, y: e.clientY };
        };

        const handleMouseLeave = () => {
            mouseRef.current.active = false;
            gravityRef.current = 0;
        };

        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height); // Fully clear for crisp, subtle look

            timeRef.current += 0.016; // ~60fps increment
            const centerX = canvas.width / 2;
            const centerY = canvas.height / 2;

            // Accumulate gravity if active
            if (mouseRef.current.active) {
                gravityRef.current = Math.min(gravityRef.current + 0.05, 5);
            } else {
                gravityRef.current = Math.max(gravityRef.current - 0.1, 0);
            }

            // Draw connecting lines between nearby particles (optimized with spatial sampling)
            const lineDistance = 130;
            const sampleRate = Math.max(1, Math.floor(particlesRef.current.length / 50)); // Limit to ~50 particles checking
            const linePulse = 0.5 + 0.3 * Math.sin(timeRef.current * 0.5); // Subtle pulsing effect

            for (let i = 0; i < particlesRef.current.length; i += sampleRate) {
                const p1 = particlesRef.current[i];

                for (let j = i + 1; j < particlesRef.current.length; j += sampleRate) {
                    const p2 = particlesRef.current[j];
                    const dx = p1.x - p2.x;
                    const dy = p1.y - p2.y;
                    const distSq = dx * dx + dy * dy;
                    const lineDistSq = lineDistance * lineDistance;

                    if (distSq < lineDistSq) {
                        const dist = Math.sqrt(distSq);
                        const opacity = 0.08 * (1 - dist / lineDistance) * linePulse;
                        ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
                        ctx.lineWidth = 0.4;
                        ctx.beginPath();
                        ctx.moveTo(p1.x, p1.y);
                        ctx.lineTo(p2.x, p2.y);
                        ctx.stroke();
                    }
                }
            }

            particlesRef.current.forEach(p => {
                // 1. BASE ORBIT (Visible rotation around screen center)
                const dxC = centerX - p.x;
                const dyC = centerY - p.y;
                const angleC = Math.atan2(dyC, dxC);
                const distCenter = Math.sqrt(dxC * dxC + dyC * dyC);

                // Tangential force for orbit - stronger for more visible circulation
                const orbitalForce = 0.15;
                p.vx += Math.cos(angleC + Math.PI / 2) * orbitalForce;
                p.vy += Math.sin(angleC + Math.PI / 2) * orbitalForce;

                // Centripetal force to keep them in orbit around center
                const pullCenter = 0.001 * distCenter;
                p.vx += Math.cos(angleC) * pullCenter;
                p.vy += Math.sin(angleC) * pullCenter;


                // 2. MOUSE INTERACTION (Global attraction - all particles affected)
                if (mouseRef.current.active) {
                    const dx = mouseRef.current.x - p.x;
                    const dy = mouseRef.current.y - p.y;
                    const distSq = dx * dx + dy * dy;
                    const angle = Math.atan2(dy, dx);

                    // Force decreases with distance but affects all particles
                    const force = (gravityRef.current * 800) / (distSq + 5000);

                    // Radial Pull - attracts particles toward mouse
                    p.vx += Math.cos(angle) * force;
                    p.vy += Math.sin(angle) * force;

                    // Tangential Spin - creates vortex effect
                    const spinForce = force * 1.5;
                    p.vx += Math.cos(angle + Math.PI / 2) * spinForce;
                    p.vy += Math.sin(angle + Math.PI / 2) * spinForce;
                }

                p.vx *= p.friction;
                p.vy *= p.friction;

                p.x += p.vx;
                p.y += p.vy;

                // Soft Wrap logic
                if (p.x < -50) p.x = canvas.width + 50;
                if (p.x > canvas.width + 50) p.x = -50;
                if (p.y < -50) p.y = canvas.height + 50;
                if (p.y > canvas.height + 50) p.y = -50;

                // Add glow effect for particles near mouse (only when close)
                if (mouseRef.current.active) {
                    const dx = mouseRef.current.x - p.x;
                    const dy = mouseRef.current.y - p.y;
                    const distSq = dx * dx + dy * dy;

                    if (distSq < 40000) { // 200² - increased radius for more visibility
                        const dist = Math.sqrt(distSq);
                        const glowIntensity = Math.max(0, 1 - (dist / 200));
                        ctx.shadowBlur = 20 * glowIntensity;
                        ctx.shadowColor = `rgba(157, 78, 221, ${0.8 * glowIntensity})`;
                    } else {
                        ctx.shadowBlur = 0;
                    }
                } else {
                    ctx.shadowBlur = 0;
                }

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fillStyle = p.color;
                ctx.fill();
            });

            animationFrameRef.current = requestAnimationFrame(animate);
        };

        // Init
        initParticles();
        window.addEventListener("resize", resizeCanvas);
        window.addEventListener("mousemove", handleMouseMove);
        window.addEventListener("mouseleave", handleMouseLeave);
        animate();

        return () => {
            window.removeEventListener("resize", resizeCanvas);
            window.removeEventListener("mousemove", handleMouseMove);
            window.removeEventListener("mouseleave", handleMouseLeave);
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 pointer-events-none z-40"
        />
    );
}
