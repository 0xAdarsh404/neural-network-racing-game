/**
 * Neural Network Racing Game - Procedural Track Generation
 * Advanced track generation with customizable parameters and dynamic difficulty
 */

class Track {
    constructor(config = {}) {
        // Track configuration
        this.config = {
            width: config.width || 800,
            height: config.height || 600,
            trackWidth: config.trackWidth || 100,
            complexity: config.complexity || 0.5,
            smoothness: config.smoothness || 0.8,
            checkpointCount: config.checkpointCount || 8,
            startPosition: config.startPosition || { x: 100, y: 300 },
            trackType: config.trackType || 'circuit', // 'circuit', 'sprint', 'oval'
            difficulty: config.difficulty || 'medium', // 'easy', 'medium', 'hard', 'extreme'
            ...config
        };
        
        // Track data
        this.centerLine = [];
        this.leftBorder = [];
        this.rightBorder = [];
        this.checkpoints = [];
        this.startLine = null;
        this.finishLine = null;
        
        // Visual elements
        this.decorations = [];
        this.trackSurface = [];
        this.barriers = [];
        
        // Generation parameters
        this.seed = config.seed || Math.random();
        this.noiseScale = 0.01;
        this.segments = 100;
        
        // Initialize track
        this.generateTrack();
    }

    generateTrack() {
        // Set difficulty parameters
        this.setDifficultyParameters();
        
        // Generate center line based on track type
        switch (this.config.trackType) {
            case 'oval':
                this.generateOvalTrack();
                break;
            case 'sprint':
                this.generateSprintTrack();
                break;
            case 'circuit':
            default:
                this.generateCircuitTrack();
                break;
        }
        
        // Smooth the center line
        this.smoothCenterLine();
        
        // Generate borders
        this.generateBorders();
        
        // Place checkpoints
        this.placeCheckpoints();
        
        // Add decorations and details
        this.addDecorations();
        
        // Generate track surface details
        this.generateTrackSurface();
    }

    setDifficultyParameters() {
        const difficultySettings = {
            easy: {
                trackWidth: 120,
                complexity: 0.3,
                smoothness: 0.9,
                turnSharpness: 0.5,
                elevation: 0.2
            },
            medium: {
                trackWidth: 100,
                complexity: 0.5,
                smoothness: 0.8,
                turnSharpness: 0.7,
                elevation: 0.4
            },
            hard: {
                trackWidth: 80,
                complexity: 0.7,
                smoothness: 0.6,
                turnSharpness: 0.9,
                elevation: 0.6
            },
            extreme: {
                trackWidth: 60,
                complexity: 0.9,
                smoothness: 0.4,
                turnSharpness: 1.2,
                elevation: 0.8
            }
        };
        
        const settings = difficultySettings[this.config.difficulty] || difficultySettings.medium;
        Object.assign(this.config, settings);
    }

    generateCircuitTrack() {
        const centerX = this.config.width / 2;
        const centerY = this.config.height / 2;
        const baseRadius = Math.min(this.config.width, this.config.height) * 0.3;
        
        for (let i = 0; i <= this.segments; i++) {
            const angle = (i / this.segments) * Math.PI * 2;
            
            // Add complexity with multiple frequency noise
            const noise1 = this.noise(i * 0.05 + this.seed) * this.config.complexity;
            const noise2 = this.noise(i * 0.1 + this.seed + 100) * this.config.complexity * 0.5;
            const noise3 = this.noise(i * 0.2 + this.seed + 200) * this.config.complexity * 0.25;
            
            const radiusVariation = baseRadius * (1 + noise1 + noise2 + noise3);
            
            const x = centerX + Math.cos(angle) * radiusVariation;
            const y = centerY + Math.sin(angle) * radiusVariation;
            
            this.centerLine.push({ x, y, angle, segment: i });
        }
        
        // Ensure the track loops properly
        this.centerLine[this.centerLine.length - 1] = { ...this.centerLine[0] };
    }

    generateOvalTrack() {
        const centerX = this.config.width / 2;
        const centerY = this.config.height / 2;
        const radiusX = this.config.width * 0.35;
        const radiusY = this.config.height * 0.25;
        
        for (let i = 0; i <= this.segments; i++) {
            const angle = (i / this.segments) * Math.PI * 2;
            
            // Create oval shape with banking in turns
            const x = centerX + Math.cos(angle) * radiusX;
            const y = centerY + Math.sin(angle) * radiusY;
            
            // Add slight variations for realism
            const noise = this.noise(i * 0.1 + this.seed) * this.config.complexity * 0.3;
            
            this.centerLine.push({
                x: x + noise * 20,
                y: y + noise * 15,
                angle,
                segment: i,
                banking: Math.abs(Math.sin(angle * 2)) * 0.1 // Banking in turns
            });
        }
        
        this.centerLine[this.centerLine.length - 1] = { ...this.centerLine[0] };
    }

    generateSprintTrack() {
        const startX = 50;
        const startY = this.config.height / 2;
        const endX = this.config.width - 50;
        
        // Create a winding path from start to finish
        for (let i = 0; i <= this.segments; i++) {
            const progress = i / this.segments;
            
            // Base path
            const x = startX + (endX - startX) * progress;
            
            // Add sinusoidal variations
            const frequency1 = 3 + this.config.complexity * 2;
            const frequency2 = 7 + this.config.complexity * 3;
            const amplitude = this.config.height * 0.2 * this.config.complexity;
            
            const y = startY + 
                Math.sin(progress * Math.PI * frequency1) * amplitude * 0.7 +
                Math.sin(progress * Math.PI * frequency2) * amplitude * 0.3;
            
            // Add noise for natural variation
            const noise = this.noise(i * 0.1 + this.seed) * this.config.complexity;
            
            this.centerLine.push({
                x: x + noise * 30,
                y: y + noise * 20,
                segment: i,
                progress
            });
        }
    }

    smoothCenterLine() {
        if (this.centerLine.length < 3) return;
        
        const smoothed = [...this.centerLine];
        const iterations = Math.floor(this.config.smoothness * 5);
        
        for (let iter = 0; iter < iterations; iter++) {
            for (let i = 1; i < smoothed.length - 1; i++) {
                const prev = smoothed[i - 1];
                const curr = smoothed[i];
                const next = smoothed[i + 1];
                
                // Apply smoothing filter
                const factor = 0.3;
                smoothed[i] = {
                    ...curr,
                    x: curr.x + (prev.x + next.x - 2 * curr.x) * factor,
                    y: curr.y + (prev.y + next.y - 2 * curr.y) * factor
                };
            }
        }
        
        this.centerLine = smoothed;
    }

    generateBorders() {
        this.leftBorder = [];
        this.rightBorder = [];
        
        for (let i = 0; i < this.centerLine.length; i++) {
            const current = this.centerLine[i];
            const next = this.centerLine[(i + 1) % this.centerLine.length];
            
            // Calculate direction vector
            const dx = next.x - current.x;
            const dy = next.y - current.y;
            const length = Math.sqrt(dx * dx + dy * dy);
            
            if (length > 0) {
                // Normalize direction
                const dirX = dx / length;
                const dirY = dy / length;
                
                // Calculate perpendicular (normal) vector
                const normalX = -dirY;
                const normalY = dirX;
                
                // Variable track width for interesting sections
                let trackWidth = this.config.trackWidth;
                
                // Add width variations based on track features
                if (this.config.trackType === 'circuit') {
                    const widthNoise = this.noise(i * 0.05 + this.seed + 500) * 0.3;
                    trackWidth *= (1 + widthNoise);
                }
                
                const halfWidth = trackWidth / 2;
                
                // Calculate border points
                const leftPoint = {
                    x: current.x + normalX * halfWidth,
                    y: current.y + normalY * halfWidth
                };
                
                const rightPoint = {
                    x: current.x - normalX * halfWidth,
                    y: current.y - normalY * halfWidth
                };
                
                this.leftBorder.push(leftPoint);
                this.rightBorder.push(rightPoint);
            }
        }
    }

    placeCheckpoints() {
        this.checkpoints = [];
        const checkpointInterval = Math.floor(this.centerLine.length / this.config.checkpointCount);
        
        for (let i = 0; i < this.config.checkpointCount; i++) {
            const index = (i * checkpointInterval) % this.centerLine.length;
            const point = this.centerLine[index];
            
            if (point) {
                this.checkpoints.push({
                    x: point.x,
                    y: point.y,
                    radius: this.config.trackWidth * 0.8,
                    index: i,
                    reached: false,
                    angle: point.angle || 0
                });
            }
        }
        
        // Set start and finish lines
        if (this.centerLine.length > 0) {
            const startPoint = this.centerLine[0];
            this.startLine = {
                x: startPoint.x,
                y: startPoint.y,
                width: this.config.trackWidth,
                angle: startPoint.angle || 0
            };
            
            if (this.config.trackType === 'circuit') {
                this.finishLine = { ...this.startLine };
            } else {
                const finishPoint = this.centerLine[this.centerLine.length - 1];
                this.finishLine = {
                    x: finishPoint.x,
                    y: finishPoint.y,
                    width: this.config.trackWidth,
                    angle: finishPoint.angle || 0
                };
            }
        }
    }

    addDecorations() {
        this.decorations = [];
        
        // Add trackside objects
        for (let i = 0; i < this.centerLine.length; i += 10) {
            const point = this.centerLine[i];
            const leftBorder = this.leftBorder[i];
            const rightBorder = this.rightBorder[i];
            
            // Check if borders exist before using them
            if (leftBorder && Math.random() < 0.3) {
                // Add barriers
                this.decorations.push({
                    type: 'barrier',
                    x: leftBorder.x + (Math.random() - 0.5) * 20,
                    y: leftBorder.y + (Math.random() - 0.5) * 20,
                    width: 15,
                    height: 8,
                    color: '#ff6b35'
                });
            }
            
            if (rightBorder && Math.random() < 0.2) {
                // Add trees/obstacles
                this.decorations.push({
                    type: 'tree',
                    x: rightBorder.x + (Math.random() - 0.5) * 30,
                    y: rightBorder.y + (Math.random() - 0.5) * 30,
                    radius: 8 + Math.random() * 12,
                    color: '#2d5a27'
                });
            }
        }
    }

    generateTrackSurface() {
        this.trackSurface = [];
        
        // Generate track surface details like tire marks, cracks, etc.
        for (let i = 0; i < this.centerLine.length; i += 5) {
            const point = this.centerLine[i];
            
            // Add tire marks
            if (Math.random() < 0.4) {
                this.trackSurface.push({
                    type: 'tire_mark',
                    x: point.x + (Math.random() - 0.5) * this.config.trackWidth * 0.8,
                    y: point.y + (Math.random() - 0.5) * this.config.trackWidth * 0.8,
                    length: 20 + Math.random() * 30,
                    width: 2 + Math.random() * 3,
                    opacity: 0.3 + Math.random() * 0.4
                });
            }
            
            // Add surface cracks
            if (Math.random() < 0.1) {
                this.trackSurface.push({
                    type: 'crack',
                    x: point.x + (Math.random() - 0.5) * this.config.trackWidth * 0.6,
                    y: point.y + (Math.random() - 0.5) * this.config.trackWidth * 0.6,
                    length: 10 + Math.random() * 20,
                    angle: Math.random() * Math.PI * 2
                });
            }
        }
    }

    // Simple noise function for procedural generation
    noise(x) {
        const intX = Math.floor(x);
        const fracX = x - intX;
        
        const a = this.hash(intX);
        const b = this.hash(intX + 1);
        
        return this.lerp(a, b, this.smoothstep(fracX));
    }

    hash(x) {
        x = ((x >> 16) ^ x) * 0x45d9f3b;
        x = ((x >> 16) ^ x) * 0x45d9f3b;
        x = (x >> 16) ^ x;
        return (x % 1000) / 1000 - 0.5;
    }

    lerp(a, b, t) {
        return a + t * (b - a);
    }

    smoothstep(t) {
        return t * t * (3 - 2 * t);
    }

    // Get track borders for collision detection
    getBorders() {
        const borders = [];
        
        // Left border
        for (let i = 0; i < this.leftBorder.length - 1; i++) {
            borders.push([this.leftBorder[i], this.leftBorder[i + 1]]);
        }
        
        // Right border
        for (let i = 0; i < this.rightBorder.length - 1; i++) {
            borders.push([this.rightBorder[i], this.rightBorder[i + 1]]);
        }
        
        // Close the loop for circuit tracks
        if (this.config.trackType === 'circuit') {
            borders.push([this.leftBorder[this.leftBorder.length - 1], this.leftBorder[0]]);
            borders.push([this.rightBorder[this.rightBorder.length - 1], this.rightBorder[0]]);
        }
        
        return borders;
    }

    // Get starting position and angle for cars
    getStartPosition(index = 0) {
        if (this.centerLine.length === 0) {
            return { x: 100, y: 300, angle: 0 };
        }
        
        const startPoint = this.centerLine[0];
        const nextPoint = this.centerLine[1] || startPoint;
        
        // Calculate starting angle
        const dx = nextPoint.x - startPoint.x;
        const dy = nextPoint.y - startPoint.y;
        const angle = Math.atan2(dy, dx);
        
        // Offset cars in grid formation
        const gridOffset = (index % 2) * 40 - 20;
        const rowOffset = Math.floor(index / 2) * -60;
        
        const offsetX = Math.cos(angle + Math.PI / 2) * gridOffset + Math.cos(angle) * rowOffset;
        const offsetY = Math.sin(angle + Math.PI / 2) * gridOffset + Math.sin(angle) * rowOffset;
        
        return {
            x: startPoint.x + offsetX,
            y: startPoint.y + offsetY,
            angle: angle
        };
    }

    // Reset checkpoints
    resetCheckpoints() {
        for (let checkpoint of this.checkpoints) {
            checkpoint.reached = false;
        }
    }

    // Draw the track
    draw(ctx) {
        this.drawTrackSurface(ctx);
        this.drawTrackBorders(ctx);
        this.drawCenterLine(ctx);
        this.drawCheckpoints(ctx);
        this.drawStartFinishLine(ctx);
        this.drawDecorations(ctx);
    }

    drawTrackSurface(ctx) {
        // Draw track surface
        if (this.centerLine.length < 2) return;
        
        ctx.save();
        ctx.fillStyle = '#2a2a2a';
        ctx.strokeStyle = '#1a1a1a';
        ctx.lineWidth = 1;
        
        // Draw track surface as a filled polygon
        ctx.beginPath();
        
        // Draw left border
        for (let i = 0; i < this.leftBorder.length; i++) {
            const point = this.leftBorder[i];
            if (i === 0) {
                ctx.moveTo(point.x, point.y);
            } else {
                ctx.lineTo(point.x, point.y);
            }
        }
        
        // Draw right border (in reverse)
        for (let i = this.rightBorder.length - 1; i >= 0; i--) {
            const point = this.rightBorder[i];
            ctx.lineTo(point.x, point.y);
        }
        
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Draw surface details
        for (let detail of this.trackSurface) {
            this.drawSurfaceDetail(ctx, detail);
        }
        
        ctx.restore();
    }

    drawSurfaceDetail(ctx, detail) {
        ctx.save();
        
        switch (detail.type) {
            case 'tire_mark':
                ctx.globalAlpha = detail.opacity;
                ctx.strokeStyle = '#1a1a1a';
                ctx.lineWidth = detail.width;
                ctx.beginPath();
                ctx.moveTo(detail.x, detail.y);
                ctx.lineTo(detail.x + detail.length, detail.y);
                ctx.stroke();
                break;
                
            case 'crack':
                ctx.globalAlpha = 0.6;
                ctx.strokeStyle = '#0a0a0a';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(detail.x, detail.y);
                ctx.lineTo(
                    detail.x + Math.cos(detail.angle) * detail.length,
                    detail.y + Math.sin(detail.angle) * detail.length
                );
                ctx.stroke();
                break;
        }
        
        ctx.restore();
    }

    drawTrackBorders(ctx) {
        ctx.save();
        ctx.strokeStyle = '#ff4757';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#ff4757';
        ctx.shadowBlur = 5;
        
        // Draw left border
        this.drawBorderLine(ctx, this.leftBorder);
        
        // Draw right border
        this.drawBorderLine(ctx, this.rightBorder);
        
        ctx.restore();
    }

    drawBorderLine(ctx, border) {
        if (border.length < 2) return;
        
        ctx.beginPath();
        ctx.moveTo(border[0].x, border[0].y);
        
        for (let i = 1; i < border.length; i++) {
            ctx.lineTo(border[i].x, border[i].y);
        }
        
        // Close the loop for circuit tracks
        if (this.config.trackType === 'circuit') {
            ctx.closePath();
        }
        
        ctx.stroke();
    }

    drawCenterLine(ctx) {
        if (this.centerLine.length < 2) return;
        
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 10]);
        
        ctx.beginPath();
        ctx.moveTo(this.centerLine[0].x, this.centerLine[0].y);
        
        for (let i = 1; i < this.centerLine.length; i++) {
            ctx.lineTo(this.centerLine[i].x, this.centerLine[i].y);
        }
        
        if (this.config.trackType === 'circuit') {
            ctx.closePath();
        }
        
        ctx.stroke();
        ctx.restore();
    }

    drawCheckpoints(ctx) {
        ctx.save();
        
        for (let i = 0; i < this.checkpoints.length; i++) {
            const checkpoint = this.checkpoints[i];
            
            // Checkpoint circle
            ctx.beginPath();
            ctx.arc(checkpoint.x, checkpoint.y, checkpoint.radius, 0, Math.PI * 2);
            
            if (checkpoint.reached) {
                ctx.fillStyle = 'rgba(0, 255, 136, 0.3)';
                ctx.strokeStyle = '#00ff88';
            } else {
                ctx.fillStyle = 'rgba(0, 212, 255, 0.2)';
                ctx.strokeStyle = '#00d4ff';
            }
            
            ctx.lineWidth = 2;
            ctx.fill();
            ctx.stroke();
            
            // Checkpoint number
            ctx.fillStyle = '#ffffff';
            ctx.font = '14px Orbitron';
            ctx.textAlign = 'center';
            ctx.fillText((i + 1).toString(), checkpoint.x, checkpoint.y + 5);
        }
        
        ctx.restore();
    }

    drawStartFinishLine(ctx) {
        if (!this.startLine) return;
        
        ctx.save();
        
        // Start/Finish line
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.setLineDash([]);
        
        const line = this.startLine;
        const halfWidth = line.width / 2;
        const angle = line.angle + Math.PI / 2;
        
        const x1 = line.x + Math.cos(angle) * halfWidth;
        const y1 = line.y + Math.sin(angle) * halfWidth;
        const x2 = line.x - Math.cos(angle) * halfWidth;
        const y2 = line.y - Math.sin(angle) * halfWidth;
        
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        
        // Checkered pattern
        ctx.fillStyle = '#000000';
        const segments = 8;
        const segmentLength = line.width / segments;
        
        for (let i = 0; i < segments; i += 2) {
            const startX = x1 + (x2 - x1) * (i / segments);
            const startY = y1 + (y2 - y1) * (i / segments);
            const endX = x1 + (x2 - x1) * ((i + 1) / segments);
            const endY = y1 + (y2 - y1) * ((i + 1) / segments);
            
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(endX, endY);
            ctx.lineWidth = 6;
            ctx.stroke();
        }
        
        ctx.restore();
    }

    drawDecorations(ctx) {
        ctx.save();
        
        for (let decoration of this.decorations) {
            switch (decoration.type) {
                case 'barrier':
                    ctx.fillStyle = decoration.color;
                    ctx.fillRect(
                        decoration.x - decoration.width / 2,
                        decoration.y - decoration.height / 2,
                        decoration.width,
                        decoration.height
                    );
                    break;
                    
                case 'tree':
                    ctx.fillStyle = decoration.color;
                    ctx.beginPath();
                    ctx.arc(decoration.x, decoration.y, decoration.radius, 0, Math.PI * 2);
                    ctx.fill();
                    break;
            }
        }
        
        ctx.restore();
    }

    // Get track information for AI analysis
    getTrackInfo() {
        return {
            type: this.config.trackType,
            difficulty: this.config.difficulty,
            length: this.centerLine.length,
            width: this.config.trackWidth,
            checkpoints: this.checkpoints.length,
            complexity: this.config.complexity,
            borders: this.getBorders().length
        };
    }
}

// Track generator utility
class TrackGenerator {
    static generateRandomTrack(difficulty = 'medium') {
        const configs = {
            easy: {
                trackType: 'oval',
                difficulty: 'easy',
                complexity: 0.2,
                checkpointCount: 6
            },
            medium: {
                trackType: 'circuit',
                difficulty: 'medium',
                complexity: 0.5,
                checkpointCount: 8
            },
            hard: {
                trackType: 'circuit',
                difficulty: 'hard',
                complexity: 0.8,
                checkpointCount: 10
            },
            extreme: {
                trackType: 'sprint',
                difficulty: 'extreme',
                complexity: 1.0,
                checkpointCount: 12
            }
        };
        
        const config = configs[difficulty] || configs.medium;
        config.seed = Math.random();
        
        return new Track(config);
    }
    
    static generateCustomTrack(options) {
        return new Track(options);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Track, TrackGenerator };
}