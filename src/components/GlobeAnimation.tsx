"use client";

import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { SIcon } from '@/components/icons/SIcon';

// Color palette
const COLORS = [
    { r: 66, g: 133, b: 244 },   // Blue
    { r: 234, g: 67, b: 53 },    // Red
    { r: 251, g: 188, b: 4 },    // Yellow
    { r: 52, g: 168, b: 83 },    // Green
];

interface Point {
    lat: number;
    lon: number;
    x: number;
    y: number;
    z: number;
}

interface Arc {
    startLat: number;
    startLon: number;
    endLat: number;
    endLon: number;
    progress: number;
    speed: number;
    maxHeight: number;
    color: { r: number, g: number, b: number };
}

export default function GlobeAnimation({ className }: { className?: string }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Animation state
    const rotationRef = useRef(0); // Static rotation
    const tiltRef = useRef(0.3); // Static tilt
    const fixedNodesRef = useRef<{ lat: number, lon: number }[]>([]); // Visible Outer Nodes
    const spawnNodesRef = useRef<{ lat: number, lon: number }[]>([]); // Hidden Center Nodes
    const allGridNodesRef = useRef<{ lat: number, lon: number }[]>([]);
    const arcsRef = useRef<Arc[]>([]);

    interface PendingSignal {
        color: { r: number, g: number, b: number };
        delay: number; // Frames to wait
    }
    const pendingSignalsRef = useRef<PendingSignal[]>([]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;
        let width = 0;
        let height = 0;
        let globeRadius = 0;

        // Initialize persistent nodes 
        // We will separate them into Visible (Outer) and Spawn (Inner) at the resize/init step?
        // Actually, we can just generate the grid, and then filtering happens in render/logic based on projection?
        // BUT, we want them static.
        // Let's generate the full grid, then classify them once we have the projection dimensions.
        // Requires 'resize' to run first.

        const initNodes = () => {
            const nodes: { lat: number, lon: number }[] = [];

            // Grid generation
            const latitudes = [-40, 0, 40];
            const longitudes = [-180, -120, -60, 0, 60, 120];

            latitudes.forEach(lat => {
                longitudes.forEach(lon => {
                    nodes.push({ lat, lon });
                });
            });

            allGridNodesRef.current = nodes;
        };

        const classifyNodes = () => {
            const outer: { lat: number, lon: number }[] = [];
            const inner: { lat: number, lon: number }[] = [];

            allGridNodesRef.current.forEach(node => {
                const p = project(node.lat, node.lon, globeRadius, tiltRef.current, rotationRef.current);
                // Check if visible (front)
                if (p.z > 0) {
                    // Check distance from center
                    const dx = p.x - width / 2;
                    const dy = p.y - height / 2;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    // Threshold: "Behind login card". Login card is central.
                    // Globe radius is ~40% of screen min dim.
                    // Login card is usually decent size.
                    // Let's say inner 50% of the globe radius is "hidden".
                    if (dist < globeRadius * 0.65) {
                        inner.push(node);
                    } else {
                        outer.push(node);
                    }
                }
            });

            fixedNodesRef.current = outer;
            spawnNodesRef.current = inner;
        };

        // Helper: Generates a set of unique segment IDs for a given path
        // Used for collision detection
        const getPathSegments = (startLat: number, startLon: number, endLat: number, endLon: number): Set<string> => {
            const segments = new Set<string>();
            const dLat = Math.abs(endLat - startLat);
            const dLon = Math.abs(endLon - startLon);
            const total = dLat + dLon;
            if (total === 0) return segments;

            // Determine if Lat first or Lon first? 
            // In getGridPathPosition (original logic):
            // It was doing Lat trip first, then Lon trip.
            // (Strictly: t goes from 0 to split (Lat moves), then split to 1 (Lon moves))
            // So path is:
            // 1. Vertical segment along 'startLon' from 'startLat' to 'endLat'
            // 2. Horizontal segment along 'endLat' from 'startLon' to 'endLon'

            // Generate vertical segments (steps of 20 deg?? Need to match grid or just range)
            // Simpler: Just define the range overlaps.
            // Let's use string keys for the major intervals.

            // Vertical leg: 
            if (startLat !== endLat) {
                const min = Math.min(startLat, endLat);
                const max = Math.max(startLat, endLat);
                // "V:lon:minLat:maxLat" - this is too broad if we cross multiple nodes, 
                // but nodes are spaced. Let's block the whole range on that longitude.
                segments.add(`V:${startLon}:${min}:${max}`);
            }

            // Horizontal leg:
            if (startLon !== endLon) {
                const min = Math.min(startLon, endLon);
                const max = Math.max(startLon, endLon);
                // "H:lat:minLon:maxLon"
                segments.add(`H:${endLat}:${min}:${max}`); // Note: it travels along 'endLat'
            }

            return segments;
        };

        const checkCollision = (seg1: Set<string>, seg2: Set<string>): boolean => {
            for (const s1 of Array.from(seg1)) {
                // Parse the range
                const [type1, common1Str, start1Str, end1Str] = s1.split(':');
                const common1 = Number(common1Str);
                const start1 = Number(start1Str);
                const end1 = Number(end1Str);

                for (const s2 of Array.from(seg2)) {
                    const [type2, common2Str, start2Str, end2Str] = s2.split(':');
                    const common2 = Number(common2Str);
                    const start2 = Number(start2Str);
                    const end2 = Number(end2Str);

                    // Only care if types match (parallel lines overlapping)
                    // If perpendicular, they cross at a point, but usually handled by timing?
                    // User said "no colored line should pass over another". 
                    // Crossing is effectively "passing over". But pure crossing at a point is brief.
                    // Overlapping along a path is bad.
                    // Let's prevent BOTH: Overlap (same segments) and Crossings?
                    // User request implies preventing "sharing the same road".
                    // So parallel overlap is the main issue.

                    if (type1 === type2) {
                        if (common1 === common2) { // Same Lat or Same Lon
                            // Check range overlap
                            const overlap = Math.max(start1, start2) < Math.min(end1, end2);
                            if (overlap) return true;
                        }
                    }
                    // If perpendicular? (Crossings)
                    // e.g. V at Lon 0 (-40 to 40) vs H at Lat 0 (-60 to 60). They cross at (0,0).
                    // Maybe that's okay? Usually "pass over" means "travel along same line".
                    // Let's stick to parallel overlap check first. If user complains about X-crossings, easy to add.
                }
            }
            return false;
        };


        // Initialize arcs (start signals) 
        const initArcs = () => {
            arcsRef.current = [];
            pendingSignalsRef.current = [];

            // Ensure we have spawn nodes and targets
            if (spawnNodesRef.current.length === 0 || fixedNodesRef.current.length === 0) return;

            // Start signals
            for (let i = 0; i < 4; i++) {
                // Push to pending for staggered start
                pendingSignalsRef.current.push({
                    color: COLORS[i % COLORS.length],
                    delay: i * 30 + Math.random() * 30
                });
            }
        };

        // Create Arc: Always Center (Spawn) -> Outer (Fixed)
        const createArcFrom = (color: { r: number, g: number, b: number }): Arc | null => {
            const sources = spawnNodesRef.current;
            const targets = fixedNodesRef.current;

            if (sources.length === 0 || targets.length === 0) return null;

            // Pick random source and target
            // Shuffle targets to find a valid path
            const startNode = sources[Math.floor(Math.random() * sources.length)];
            const shuffledTargets = [...targets].sort(() => 0.5 - Math.random());

            for (const targetNode of shuffledTargets) {
                // Must be distinct (unlikely to be same if filtered correctly, but check)
                if (startNode.lat === targetNode.lat && startNode.lon === targetNode.lon) continue;

                const propSegs = getPathSegments(startNode.lat, startNode.lon, targetNode.lat, targetNode.lon);

                let collision = false;
                for (const activeArc of arcsRef.current) {
                    const activeSegs = getPathSegments(activeArc.startLat, activeArc.startLon, activeArc.endLat, activeArc.endLon);
                    if (checkCollision(propSegs, activeSegs)) {
                        collision = true;
                        break;
                    }
                }

                if (!collision) {
                    return {
                        startLat: startNode.lat,
                        startLon: startNode.lon,
                        endLat: targetNode.lat,
                        endLon: targetNode.lon,
                        progress: 0,
                        speed: 0.001 + Math.random() * 0.001,
                        maxHeight: 1.1,
                        color: color
                    };
                }
            }
            return null;
        };

        const resize = () => {
            if (!canvas.parentElement) return;
            width = canvas.parentElement.clientWidth;
            height = canvas.parentElement.clientHeight;
            canvas.width = width;
            canvas.height = height;
            // Globe radius based on smaller dimension
            // 0.4 multiplier
            globeRadius = Math.min(width, height) * 0.4;

            // Re-classify nodes on resize since project depends on width/height/radius
            if (allGridNodesRef.current.length > 0) {
                classifyNodes();
            }
        };

        // Helper to get position along the "Snake" grid path (Manhattan distance)
        const getGridPathPosition = (t: number, arc: Arc): { lat: number, lon: number } => {
            const dLat = Math.abs(arc.endLat - arc.startLat);
            const dLon = Math.abs(arc.endLon - arc.startLon);
            const total = dLat + dLon;

            // If total distance is 0, just return start
            if (total === 0) return { lat: arc.startLat, lon: arc.startLon };

            const split = dLat / total;

            if (t <= split) {
                // Moving Latitude (Vertical along grid) first
                // map t [0..split] -> [0..1]
                const subT = total === dLat ? t : (t / split);
                // Safety check for div by zero if dLat is 0 handled by logic but let's be safe
                const safeSubT = isNaN(subT) ? 0 : subT;
                return {
                    lat: arc.startLat + (arc.endLat - arc.startLat) * safeSubT,
                    lon: arc.startLon
                };
            } else {
                // Moving Longitude (Horizontal along grid) second
                // map t [split..1] -> [0..1]
                const subT = (t - split) / (1 - split);
                const safeSubT = isNaN(subT) ? 0 : subT;
                return {
                    lat: arc.endLat,
                    lon: arc.startLon + (arc.endLon - arc.startLon) * safeSubT
                };
            }
        };

        // Helper: 3D to 2D projection
        const project = (lat: number, lon: number, radius: number, rotX: number, rotY: number): Point => {
            const phi = (90 - lat) * (Math.PI / 180);
            const theta = (lon + 180) * (Math.PI / 180);

            // Spherical to Cartesian
            let x = -(radius * Math.sin(phi) * Math.cos(theta));
            let z = (radius * Math.sin(phi) * Math.sin(theta));
            let y = (radius * Math.cos(phi));

            // Y-axis Rotation (Globe spin)
            let tempX = x * Math.cos(rotY) - z * Math.sin(rotY);
            let tempZ = x * Math.sin(rotY) + z * Math.cos(rotY);
            x = tempX;
            z = tempZ;

            // X-axis Rotation (Tilt)
            let tempY = y * Math.cos(rotX) - z * Math.sin(rotX);
            tempZ = y * Math.sin(rotX) + z * Math.cos(rotX);
            y = tempY;
            z = tempZ;

            return {
                x: width / 2 + x, // Center on screen
                y: height / 2 + y,
                z: z, // Depth for occlusion
                lat,
                lon
            };
        };

        const drawGlobe = () => {
            ctx.clearRect(0, 0, width, height);

            const rotY = rotationRef.current;
            const rotX = tiltRef.current;

            const strokeColor = `rgba(255, 255, 255, 0.15)`; // White wireframe

            // Draw Lat/Lon lines
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = 1;

            // Latitudes
            for (let lat = -80; lat <= 80; lat += 20) {
                ctx.beginPath();
                let firstPoint: Point | null = null;
                let isBehind = false;

                for (let lon = -180; lon <= 180; lon += 5) {
                    const p = project(lat, lon, globeRadius, rotX, rotY);
                    if (p.z > 0) {
                        if (!firstPoint) {
                            firstPoint = p;
                            ctx.moveTo(p.x, p.y);
                        } else if (isBehind) {
                            ctx.moveTo(p.x, p.y); // Jump if we were behind
                        } else {
                            ctx.lineTo(p.x, p.y);
                        }
                        isBehind = false;
                    } else {
                        isBehind = true;
                    }
                }
                ctx.stroke();
            }

            // Longitudes
            for (let lon = -180; lon < 180; lon += 20) {
                ctx.beginPath();
                let firstPoint: Point | null = null;
                let isBehind = false;

                for (let lat = -90; lat <= 90; lat += 5) {
                    const p = project(lat, lon, globeRadius, rotX, rotY);
                    if (p.z > 0) {
                        if (!firstPoint) {
                            firstPoint = p;
                            ctx.moveTo(p.x, p.y);
                        } else if (isBehind) {
                            ctx.moveTo(p.x, p.y);
                        } else {
                            ctx.lineTo(p.x, p.y);
                        }
                        isBehind = false;
                    } else {
                        isBehind = true;
                    }
                }
                ctx.stroke();
            }

            // Process Pending Signals
            for (let i = pendingSignalsRef.current.length - 1; i >= 0; i--) {
                const signal = pendingSignalsRef.current[i];
                signal.delay--;

                if (signal.delay <= 0) {
                    // Try to launch from random Spawn Node to random Outer Node
                    const newArc = createArcFrom(signal.color);
                    if (newArc) {
                        arcsRef.current.push(newArc);
                        pendingSignalsRef.current.splice(i, 1);
                    } else {
                        // Wait and try again
                        signal.delay = 10;
                    }
                }
            }


            // Update and Draw Arcs
            // Filter out finished arcs first? No, we need to draw them till they disappear?
            // Actually our loop handles removing/respawning logic inside. 
            // We need to change the respawn logic to "move to pending".

            const activeArcs: Arc[] = [];

            arcsRef.current.forEach((arc) => {
                if (arc.progress >= 1) {
                    // Finished!
                    // Add to pending with random delay AND random new start (undefined node)
                    pendingSignalsRef.current.push({
                        color: arc.color,
                        delay: 60 + Math.random() * 60
                    });
                    return; // Don't add to activeArcs, it's removed
                }

                arc.progress += arc.speed;
                // ... draw arc (same code as before) ...
                const activeColor = `rgba(${arc.color.r}, ${arc.color.g}, ${arc.color.b}, 1)`;

                // Draw the path so far
                const numSegments = 200; // Increase resolution for smoother tail
                const currentSegments = Math.floor(numSegments * arc.progress);
                const tailLength = 0.4;
                const startT = Math.max(0, arc.progress - tailLength);
                const startSegment = Math.floor(numSegments * startT);

                // Calculate target 2D position for clipping
                const targetP = project(arc.endLat, arc.endLon, globeRadius, rotX, rotY);
                const clipRadius = 16; // 12px node radius + padding

                ctx.beginPath();
                ctx.strokeStyle = activeColor;
                ctx.lineWidth = 2;
                ctx.shadowBlur = 10;
                ctx.shadowColor = activeColor;

                let started = false;

                for (let i = startSegment; i <= currentSegments; i++) {
                    const t = i / numSegments;

                    // Get grid path position (Snake movement)
                    const { lat, lon } = getGridPathPosition(t, arc);

                    // Flattened to surface
                    const heightFactor = 1.0;

                    const p = project(lat, lon, globeRadius * heightFactor, rotX, rotY);

                    // Clipping: Stops line before it hits the node
                    // But we must allow it to start? 
                    // Since motion is Start->End, and Start is center (invisible), we only clip End.
                    // Check distance to target
                    const distToTarget = Math.sqrt(Math.pow(p.x - targetP.x, 2) + Math.pow(p.y - targetP.y, 2));

                    if (distToTarget < clipRadius) {
                        // Stop drawing if we enter the exclusion zone
                        break;
                    }

                    if (p.z > -globeRadius * 0.5) {
                        if (p.z > 0) {
                            if (!started) {
                                ctx.moveTo(p.x, p.y);
                                started = true;
                            } else {
                                ctx.lineTo(p.x, p.y);
                            }
                        } else {
                            // If z becomes negative, we break the line
                            started = false;
                        }
                    }
                }
                ctx.stroke();
                ctx.shadowBlur = 0; // Reset shadow for next items


                // Draw head of the arc
                const t = arc.progress;
                const { lat, lon } = getGridPathPosition(t, arc);
                const h = 1.0; // Matches line height
                const head = project(lat, lon, globeRadius * h, rotX, rotY);
                const headDist = Math.sqrt(Math.pow(head.x - targetP.x, 2) + Math.pow(head.y - targetP.y, 2));

                if (head.z > 0 && headDist >= clipRadius) {
                    drawCaret(ctx, head.x, head.y, 8, activeColor);
                }

                activeArcs.push(arc);
            });

            arcsRef.current = activeArcs; // Update ref

            // RESET SHADOW before drawing nodes to ensure they are pure white
            ctx.shadowBlur = 0;
            ctx.shadowColor = 'transparent';

            // Draw Persistent Nodes ON TOP of the arcs so they stay white
            fixedNodesRef.current.forEach(node => {
                const p = project(node.lat, node.lon, globeRadius, rotX, rotY);
                if (p.z > 0) {
                    drawSIcon(ctx, p.x, p.y, 12, "#FFFFFF");
                }
            });

        };

        const drawSIcon = (ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) => {
            // Fill background to hide wireframe behind
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fillStyle = "#050505"; // Match background color
            ctx.fill();

            // Circle border
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Text S
            ctx.fillStyle = color;
            ctx.font = `500 ${radius * 1.4}px Georgia, serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("S", x, y + radius * 0.1);
        };

        // Draw the "arrow" or caret head of the line
        const drawCaret = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) => {
            // Just a small glowing circle for the head
            ctx.beginPath();
            ctx.arc(x, y, 2.5, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
            ctx.shadowBlur = 10;
            ctx.shadowColor = color;
        };


        const loop = () => {
            // removed rotationRef.current += 0.002; (Auto rotation disabled)

            drawGlobe();
            animationFrameId = requestAnimationFrame(loop);
        };

        window.addEventListener('resize', resize);

        resize(); // 1. Calculate dimensions & Classify Nodes
        initNodes(); // 2. Generate Grid
        classifyNodes(); // 3. Classify based on new grid
        initArcs(); // 4. Create init signals
        loop(); // 5. Start loop

        return () => {
            window.removeEventListener('resize', resize);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <div
            ref={containerRef}
            className={cn("fixed inset-0 z-0 overflow-hidden flex items-center justify-center bg-[#050505]", className)}
        >
            <canvas ref={canvasRef} className="absolute inset-0 block w-full h-full" />
        </div>
    );
}
