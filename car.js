/**
 * Neural Network Racing Game - AI Car Physics Engine
 * Advanced car physics with collision detection, sensor systems, and neural network integration
 */

class Car {
    constructor(x, y, width = 30, height = 15, color = '#00d4ff') {
        // Position and dimensions
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color;
        
        // Physics properties
        this.angle = 0; // Rotation angle in radians
        this.speed = 0;
        this.maxSpeed = 8;
        this.acceleration = 0.2;
        this.friction = 0.05;
        this.turnSpeed = 0.03;
        this.velocity = { x: 0, y: 0 };
        
        // Car state
        this.damaged = false;
        this.alive = true;
        this.distanceTraveled = 0;
        this.lastPosition = { x: x, y: y };
        
        // Neural network integration
        this.brain = new NeuralNetwork(5, [6, 4], 4);
        this.sensors = new SensorArray(this, 5, 150);
        
        // Performance tracking
        this.performance = {
            startTime: Date.now(),
            checkpointsReached: 0,
            collisions: 0,
            maxSpeed: 0,
            totalDistance: 0,
            efficiency: 0,
            survivalTime: 0
        };
        
        // Visual properties
        this.trail = [];
        this.maxTrailLength = 50;
        this.glowIntensity = 0;
        
        // Control inputs (for manual control or AI output)
        this.controls = {
            forward: false,
            backward: false,
            left: false,
            right: false
        };
    }

    update(roadBorders, traffic = [], checkpoints = []) {
        if (!this.damaged && this.alive) {
            this.move();
            this.updateSensors(roadBorders, traffic);
            this.updatePerformance();
            this.updateTrail();
            
            // AI decision making
            if (this.brain) {
                this.makeAIDecision();
            }
            
            // Check collisions
            this.checkCollisions(roadBorders, traffic);
            
            // Check checkpoint progress
            this.checkCheckpoints(checkpoints);
        }
        
        // Update brain performance data
        if (this.brain) {
            this.brain.performance = {
                distance: this.performance.totalDistance,
                speed: this.speed,
                collisions: this.performance.collisions,
                timeAlive: this.performance.survivalTime,
                checkpoints: this.performance.checkpointsReached,
                efficiency: this.performance.efficiency
            };
        }
    }

    move() {
        // Handle acceleration
        if (this.controls.forward) {
            this.speed += this.acceleration;
        }
        if (this.controls.backward) {
            this.speed -= this.acceleration;
        }
        
        // Apply speed limits
        this.speed = Math.max(-this.maxSpeed / 2, Math.min(this.maxSpeed, this.speed));
        
        // Handle turning (only when moving)
        if (Math.abs(this.speed) > 0.1) {
            if (this.controls.left) {
                this.angle -= this.turnSpeed * (this.speed / this.maxSpeed);
            }
            if (this.controls.right) {
                this.angle += this.turnSpeed * (this.speed / this.maxSpeed);
            }
        }
        
        // Apply friction
        this.speed *= (1 - this.friction);
        
        // Update velocity based on angle and speed
        this.velocity.x = Math.cos(this.angle) * this.speed;
        this.velocity.y = Math.sin(this.angle) * this.speed;
        
        // Update position
        this.x += this.velocity.x;
        this.y += this.velocity.y;
        
        // Track maximum speed
        this.performance.maxSpeed = Math.max(this.performance.maxSpeed, Math.abs(this.speed));
    }

    makeAIDecision() {
        // Prepare sensor inputs for neural network
        const sensorInputs = this.sensors.readings.map(reading => 
            reading === null ? 0 : 1 - reading
        );
        
        // Get neural network output
        const outputs = this.brain.predict(sensorInputs);
        
        // Convert outputs to control inputs
        this.controls.forward = outputs[0] > 0.5;
        this.controls.backward = outputs[1] > 0.5;
        this.controls.left = outputs[2] > 0.5;
        this.controls.right = outputs[3] > 0.5;
        
        // Prevent conflicting controls
        if (this.controls.forward && this.controls.backward) {
            this.controls.backward = false;
        }
        if (this.controls.left && this.controls.right) {
            if (Math.random() > 0.5) {
                this.controls.left = false;
            } else {
                this.controls.right = false;
            }
        }
    }

    updateSensors(roadBorders, traffic) {
        this.sensors.update(roadBorders, traffic);
    }

    updatePerformance() {
        // Calculate distance traveled
        const dx = this.x - this.lastPosition.x;
        const dy = this.y - this.lastPosition.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        this.distanceTraveled += distance;
        this.performance.totalDistance += distance;
        
        // Update survival time
        this.performance.survivalTime = (Date.now() - this.performance.startTime) / 1000;
        
        // Calculate efficiency (distance per time)
        if (this.performance.survivalTime > 0) {
            this.performance.efficiency = this.performance.totalDistance / this.performance.survivalTime;
        }
        
        this.lastPosition = { x: this.x, y: this.y };
    }

    updateTrail() {
        // Add current position to trail
        this.trail.push({ x: this.x, y: this.y, alpha: 1.0 });
        
        // Remove old trail points
        if (this.trail.length > this.maxTrailLength) {
            this.trail.shift();
        }
        
        // Fade trail
        for (let i = 0; i < this.trail.length; i++) {
            this.trail[i].alpha = i / this.trail.length;
        }
    }

    checkCollisions(roadBorders, traffic) {
        // Check collision with road borders
        for (let border of roadBorders) {
            if (this.intersects(border)) {
                this.damage();
                this.performance.collisions++;
                return;
            }
        }
        
        // Check collision with other cars
        for (let car of traffic) {
            if (car !== this && this.intersectsWithCar(car)) {
                this.damage();
                this.performance.collisions++;
                return;
            }
        }
    }

    checkCheckpoints(checkpoints) {
        for (let i = 0; i < checkpoints.length; i++) {
            const checkpoint = checkpoints[i];
            if (!checkpoint.reached && this.intersectsWithCheckpoint(checkpoint)) {
                checkpoint.reached = true;
                this.performance.checkpointsReached++;
                this.glowIntensity = 1.0; // Visual feedback
            }
        }
    }

    intersects(border) {
        const corners = this.getCorners();
        for (let corner of corners) {
            if (this.pointIntersectsLine(corner, border)) {
                return true;
            }
        }
        return false;
    }

    intersectsWithCar(otherCar) {
        const corners1 = this.getCorners();
        const corners2 = otherCar.getCorners();
        
        // Simple bounding box collision detection
        const minX1 = Math.min(...corners1.map(c => c.x));
        const maxX1 = Math.max(...corners1.map(c => c.x));
        const minY1 = Math.min(...corners1.map(c => c.y));
        const maxY1 = Math.max(...corners1.map(c => c.y));
        
        const minX2 = Math.min(...corners2.map(c => c.x));
        const maxX2 = Math.max(...corners2.map(c => c.x));
        const minY2 = Math.min(...corners2.map(c => c.y));
        const maxY2 = Math.max(...corners2.map(c => c.y));
        
        return !(maxX1 < minX2 || maxX2 < minX1 || maxY1 < minY2 || maxY2 < minY1);
    }

    intersectsWithCheckpoint(checkpoint) {
        const corners = this.getCorners();
        for (let corner of corners) {
            const dx = corner.x - checkpoint.x;
            const dy = corner.y - checkpoint.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < checkpoint.radius) {
                return true;
            }
        }
        return false;
    }

    getCorners() {
        const cos = Math.cos(this.angle);
        const sin = Math.sin(this.angle);
        const halfWidth = this.width / 2;
        const halfHeight = this.height / 2;
        
        const corners = [
            { x: -halfWidth, y: -halfHeight },
            { x: halfWidth, y: -halfHeight },
            { x: halfWidth, y: halfHeight },
            { x: -halfWidth, y: halfHeight }
        ];
        
        return corners.map(corner => ({
            x: this.x + corner.x * cos - corner.y * sin,
            y: this.y + corner.x * sin + corner.y * cos
        }));
    }

    pointIntersectsLine(point, line) {
        // Check if point is on line segment using cross product
        const { x: px, y: py } = point;
        const { x: x1, y: y1 } = line[0];
        const { x: x2, y: y2 } = line[1];
        
        const crossProduct = (py - y1) * (x2 - x1) - (px - x1) * (y2 - y1);
        const tolerance = 5; // Collision tolerance
        
        if (Math.abs(crossProduct) > tolerance) return false;
        
        const dotProduct = (px - x1) * (x2 - x1) + (py - y1) * (y2 - y1);
        const squaredLength = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
        
        return dotProduct >= 0 && dotProduct <= squaredLength;
    }

    damage() {
        this.damaged = true;
        this.alive = false;
        this.color = '#ff4757';
        this.speed = 0;
    }

    reset(x, y, angle = 0) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.speed = 0;
        this.velocity = { x: 0, y: 0 };
        this.damaged = false;
        this.alive = true;
        this.color = '#00d4ff';
        this.trail = [];
        this.glowIntensity = 0;
        
        // Reset performance
        this.performance = {
            startTime: Date.now(),
            checkpointsReached: 0,
            collisions: 0,
            maxSpeed: 0,
            totalDistance: 0,
            efficiency: 0,
            survivalTime: 0
        };
        
        this.distanceTraveled = 0;
        this.lastPosition = { x: x, y: y };
        
        // Reset controls
        this.controls = {
            forward: false,
            backward: false,
            left: false,
            right: false
        };
    }

    draw(ctx, showSensors = true, showTrail = true) {
        // Draw trail
        if (showTrail && this.trail.length > 1) {
            ctx.save();
            for (let i = 1; i < this.trail.length; i++) {
                const point = this.trail[i];
                const prevPoint = this.trail[i - 1];
                
                ctx.globalAlpha = point.alpha * 0.5;
                ctx.strokeStyle = this.color;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(prevPoint.x, prevPoint.y);
                ctx.lineTo(point.x, point.y);
                ctx.stroke();
            }
            ctx.restore();
        }
        
        // Draw sensors
        if (showSensors && this.sensors && this.alive) {
            this.sensors.draw(ctx);
        }
        
        // Draw car body
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        
        // Glow effect
        if (this.glowIntensity > 0) {
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 20 * this.glowIntensity;
            this.glowIntensity *= 0.95; // Fade glow
        }
        
        // Car body
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        
        // Car details
        if (!this.damaged) {
            // Front indicator
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(this.width / 2 - 3, -2, 3, 4);
            
            // Side windows
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.fillRect(-this.width / 4, -this.height / 2 + 2, this.width / 2, 3);
            ctx.fillRect(-this.width / 4, this.height / 2 - 5, this.width / 2, 3);
        }
        
        ctx.restore();
        
        // Draw performance indicators
        if (this.alive) {
            this.drawPerformanceIndicators(ctx);
        }
    }

    drawPerformanceIndicators(ctx) {
        // Speed indicator
        const speedBarWidth = 30;
        const speedBarHeight = 4;
        const speedRatio = Math.abs(this.speed) / this.maxSpeed;
        
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(this.x - speedBarWidth / 2, this.y - this.height / 2 - 10, speedBarWidth, speedBarHeight);
        
        ctx.fillStyle = `hsl(${120 * speedRatio}, 100%, 50%)`;
        ctx.fillRect(this.x - speedBarWidth / 2, this.y - this.height / 2 - 10, speedBarWidth * speedRatio, speedBarHeight);
        ctx.restore();
    }

    // Get car state for neural network input
    getState() {
        return {
            position: { x: this.x, y: this.y },
            angle: this.angle,
            speed: this.speed,
            velocity: this.velocity,
            sensors: this.sensors.readings,
            performance: this.performance,
            alive: this.alive
        };
    }

    // Set manual controls (for human player)
    setControls(forward, backward, left, right) {
        this.controls.forward = forward;
        this.controls.backward = backward;
        this.controls.left = left;
        this.controls.right = right;
    }
}

// Sensor system for AI cars
class SensorArray {
    constructor(car, rayCount = 5, rayLength = 150) {
        this.car = car;
        this.rayCount = rayCount;
        this.rayLength = rayLength;
        this.rays = [];
        this.readings = [];
        
        // Sensor configuration
        this.raySpread = Math.PI / 2; // 90 degrees spread
        this.rayAngles = [];
        
        // Calculate ray angles
        for (let i = 0; i < this.rayCount; i++) {
            const rayAngle = this.raySpread / 2 - (this.raySpread / (this.rayCount - 1)) * i;
            this.rayAngles.push(rayAngle);
        }
    }

    update(roadBorders, traffic) {
        this.castRays();
        this.readings = [];
        
        for (let ray of this.rays) {
            this.readings.push(this.getReading(ray, roadBorders, traffic));
        }
    }

    castRays() {
        this.rays = [];
        
        for (let i = 0; i < this.rayCount; i++) {
            const rayAngle = this.car.angle + this.rayAngles[i];
            
            const start = {
                x: this.car.x,
                y: this.car.y
            };
            
            const end = {
                x: this.car.x + Math.cos(rayAngle) * this.rayLength,
                y: this.car.y + Math.sin(rayAngle) * this.rayLength
            };
            
            this.rays.push([start, end]);
        }
    }

    getReading(ray, roadBorders, traffic) {
        let touches = [];
        
        // Check intersections with road borders
        for (let border of roadBorders) {
            const touch = this.getIntersection(ray[0], ray[1], border[0], border[1]);
            if (touch) {
                touches.push(touch);
            }
        }
        
        // Check intersections with other cars
        for (let car of traffic) {
            if (car !== this.car && car.alive) {
                const carCorners = car.getCorners();
                for (let i = 0; i < carCorners.length; i++) {
                    const corner1 = carCorners[i];
                    const corner2 = carCorners[(i + 1) % carCorners.length];
                    
                    const touch = this.getIntersection(ray[0], ray[1], corner1, corner2);
                    if (touch) {
                        touches.push(touch);
                    }
                }
            }
        }
        
        if (touches.length === 0) {
            return null;
        }
        
        // Find closest intersection
        const offsets = touches.map(touch => touch.offset);
        const minOffset = Math.min(...offsets);
        return minOffset;
    }

    getIntersection(A, B, C, D) {
        const tTop = (D.x - C.x) * (A.y - C.y) - (D.y - C.y) * (A.x - C.x);
        const uTop = (C.y - A.y) * (A.x - B.x) - (C.x - A.x) * (A.y - B.y);
        const bottom = (D.y - C.y) * (B.x - A.x) - (D.x - C.x) * (B.y - A.y);
        
        if (bottom !== 0) {
            const t = tTop / bottom;
            const u = uTop / bottom;
            
            if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
                return {
                    x: A.x + t * (B.x - A.x),
                    y: A.y + t * (B.y - A.y),
                    offset: t
                };
            }
        }
        
        return null;
    }

    draw(ctx) {
        for (let i = 0; i < this.rays.length; i++) {
            let end = this.rays[i][1];
            
            if (this.readings[i]) {
                end = {
                    x: this.rays[i][0].x + (this.rays[i][1].x - this.rays[i][0].x) * this.readings[i],
                    y: this.rays[i][0].y + (this.rays[i][1].y - this.rays[i][0].y) * this.readings[i]
                };
            }
            
            // Draw ray
            ctx.save();
            ctx.beginPath();
            ctx.lineWidth = 2;
            ctx.strokeStyle = this.readings[i] ? '#ff6b35' : '#00d4ff';
            ctx.globalAlpha = 0.7;
            
            ctx.moveTo(this.rays[i][0].x, this.rays[i][0].y);
            ctx.lineTo(end.x, end.y);
            ctx.stroke();
            
            // Draw hit point
            if (this.readings[i]) {
                ctx.fillStyle = '#ff4757';
                ctx.beginPath();
                ctx.arc(end.x, end.y, 3, 0, Math.PI * 2);
                ctx.fill();
            }
            
            ctx.restore();
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Car, SensorArray };
}