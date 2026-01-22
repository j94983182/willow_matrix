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
            const count = Math.floor((window.innerWidth * window.innerHeight) / 3000);

            for (let i = 0; i < count; i++) {
                particles.push({
                    x: Math.random() * window.innerWidth,
                    y: Math.random() * window.innerHeight,
                    vx: (Math.random() - 0.5) * 0.5,
                    vy: (Math.random() - 0.5) * 0.5,
                    radius: Math.random() * 1.2 + 0.3, // Smaller size
                    color: `rgba(255, 255, 255, ${Math.random() * 0.2 + 0.05})`, // Much more subtle opacity
                    friction: 0.96, // Slight increase in friction for smoother orbits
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

            const centerX = canvas.width / 2;
            const centerY = canvas.height / 2;

            // Accumulate gravity if active
            if (mouseRef.current.active) {
                gravityRef.current = Math.min(gravityRef.current + 0.05, 5);
            } else {
                gravityRef.current = Math.max(gravityRef.current - 0.1, 0);
            }

            particlesRef.current.forEach(p => {
                // 1. BASE ORBIT (Gentle rotation around screen center)
                const dxC = centerX - p.x;
                const dyC = centerY - p.y;
                const angleC = Math.atan2(dyC, dxC);

                // Tangential force for orbit
                const orbitalForce = 0.05;
                p.vx += Math.cos(angleC + Math.PI / 2) * orbitalForce * 0.5;
                p.vy += Math.sin(angleC + Math.PI / 2) * orbitalForce * 0.5;

                // Slight centripetal force to keep them from flying off due to friction vs inertia
                const distCenter = Math.sqrt(dxC * dxC + dyC * dyC);
                const pullCenter = 0.0005 * distCenter; // Stronger pull further out
                p.vx += Math.cos(angleC) * pullCenter;
                p.vy += Math.sin(angleC) * pullCenter;


                // 2. MOUSE INTERACTION (Vortex override)
                if (mouseRef.current.active) {
                    const dx = mouseRef.current.x - p.x;
                    const dy = mouseRef.current.y - p.y;
                    const distSq = dx * dx + dy * dy;

                    const force = (gravityRef.current * 1000) / (distSq + 2000);
                    const angle = Math.atan2(dy, dx);

                    // Radial Pull
                    p.vx += Math.cos(angle) * force;
                    p.vy += Math.sin(angle) * force;

                    // Tangential Spin
                    const spinForce = force * 2;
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
            className="fixed inset-0 pointer-events-none z-0 bg-black"
        />
    );
}
