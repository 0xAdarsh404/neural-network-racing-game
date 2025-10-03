/**
 * Neural Network Racing Game - Real-time Neural Network Visualization
 * Advanced visualization system for neural networks with interactive features
 */

class NeuralNetworkVisualizer {
    constructor(canvas, config = {}) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        
        // Configuration
        this.config = {
            width: config.width || 400,
            height: config.height || 300,
            nodeRadius: config.nodeRadius || 8,
            layerSpacing: config.layerSpacing || 80,
            nodeSpacing: config.nodeSpacing || 25,
            connectionOpacity: config.connectionOpacity || 0.6,
            animationSpeed: config.animationSpeed || 0.1,
            showWeights: config.showWeights || true,
            showActivations: config.showActivations || true,
            showBias: config.showBias || false,
            colorScheme: config.colorScheme || 'neon',
            ...config
        };
        
        // Visual state
        this.animationFrame = null;
        this.hoveredNode = null;
        this.selectedNode = null;
        this.zoom = 1;
        this.offset = { x: 0, y: 0 };
        
        // Animation data
        this.activationAnimations = new Map();
        this.weightAnimations = new Map();
        this.pulseAnimations = new Map();
        
        // Color schemes
        this.colorSchemes = {
            neon: {
                background: '#0a0a0a',
                positive: '#00ff88',
                negative: '#ff4757',
                neutral: '#ffffff',
                activation: '#00d4ff',
                connection: '#666666',
                highlight: '#ffd700'
            },
            classic: {
                background: '#f8f9fa',
                positive: '#28a745',
                negative: '#dc3545',
                neutral: '#6c757d',
                activation: '#007bff',
                connection: '#adb5bd',
                highlight: '#ffc107'
            },
            dark: {
                background: '#1a1a1a',
                positive: '#4caf50',
                negative: '#f44336',
                neutral: '#9e9e9e',
                activation: '#2196f3',
                connection: '#424242',
                highlight: '#ff9800'
            }
        };
        
        this.colors = this.colorSchemes[this.config.colorScheme];
        
        // Setup canvas
        this.setupCanvas();
        this.setupEventListeners();
    }

    setupCanvas() {
        this.canvas.width = this.config.width;
        this.canvas.height = this.config.height;
        this.canvas.style.background = this.colors.background;
    }

    setupEventListeners() {
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        this.canvas.addEventListener('wheel', (e) => this.handleWheel(e));
    }

    handleMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left - this.offset.x) / this.zoom;
        const y = (e.clientY - rect.top - this.offset.y) / this.zoom;
        
        this.hoveredNode = this.getNodeAt(x, y);
    }

    handleClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left - this.offset.x) / this.zoom;
        const y = (e.clientY - rect.top - this.offset.y) / this.zoom;
        
        this.selectedNode = this.getNodeAt(x, y);
    }

    handleWheel(e) {
        e.preventDefault();
        const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
        this.zoom = Math.max(0.5, Math.min(3, this.zoom * zoomFactor));
    }

    getNodeAt(x, y) {
        if (!this.currentNetwork) return null;
        
        const positions = this.calculateNodePositions(this.currentNetwork);
        
        for (let layerIndex = 0; layerIndex < positions.length; layerIndex++) {
            for (let nodeIndex = 0; nodeIndex < positions[layerIndex].length; nodeIndex++) {
                const pos = positions[layerIndex][nodeIndex];
                const distance = Math.sqrt((x - pos.x) ** 2 + (y - pos.y) ** 2);
                
                if (distance <= this.config.nodeRadius) {
                    return { layer: layerIndex, node: nodeIndex, position: pos };
                }
            }
        }
        
        return null;
    }

    calculateNodePositions(network) {
        const positions = [];
        const totalWidth = this.config.width - 40;
        const totalHeight = this.config.height - 40;
        
        const layerCount = network.layers.length;
        const layerWidth = totalWidth / (layerCount - 1);
        
        for (let layerIndex = 0; layerIndex < layerCount; layerIndex++) {
            const layer = network.layers[layerIndex];
            const nodeCount = layer.nodeCount;
            const layerPositions = [];
            
            const startY = (totalHeight - (nodeCount - 1) * this.config.nodeSpacing) / 2 + 20;
            const x = 20 + layerIndex * layerWidth;
            
            for (let nodeIndex = 0; nodeIndex < nodeCount; nodeIndex++) {
                const y = startY + nodeIndex * this.config.nodeSpacing;
                layerPositions.push({ x, y });
            }
            
            positions.push(layerPositions);
        }
        
        return positions;
    }

    visualize(network, inputs = null, outputs = null) {
        this.currentNetwork = network;
        this.currentInputs = inputs;
        this.currentOutputs = outputs;
        
        if (network) {
            this.updateAnimations(network);
        }
        
        this.render();
    }

    updateAnimations(network) {
        // Update activation animations
        if (network.lastActivations) {
            for (let layerIndex = 0; layerIndex < network.lastActivations.length; layerIndex++) {
                const activations = network.lastActivations[layerIndex];
                
                for (let nodeIndex = 0; nodeIndex < activations.length; nodeIndex++) {
                    const key = `${layerIndex}-${nodeIndex}`;
                    const currentValue = activations[nodeIndex];
                    
                    if (!this.activationAnimations.has(key)) {
                        this.activationAnimations.set(key, {
                            current: currentValue,
                            target: currentValue,
                            velocity: 0
                        });
                    } else {
                        const animation = this.activationAnimations.get(key);
                        animation.target = currentValue;
                    }
                }
            }
        }
        
        // Update weight animations
        for (let layerIndex = 0; layerIndex < network.layers.length - 1; layerIndex++) {
            const weights = network.layers[layerIndex + 1].weights;
            
            for (let i = 0; i < weights.length; i++) {
                for (let j = 0; j < weights[i].length; j++) {
                    const key = `${layerIndex}-${i}-${j}`;
                    const currentWeight = weights[i][j];
                    
                    if (!this.weightAnimations.has(key)) {
                        this.weightAnimations.set(key, {
                            current: currentWeight,
                            target: currentWeight,
                            velocity: 0
                        });
                    } else {
                        const animation = this.weightAnimations.get(key);
                        animation.target = currentWeight;
                    }
                }
            }
        }
    }

    animateValues() {
        // Animate activations
        for (let [key, animation] of this.activationAnimations) {
            const diff = animation.target - animation.current;
            animation.velocity += diff * 0.1;
            animation.velocity *= 0.8;
            animation.current += animation.velocity;
        }
        
        // Animate weights
        for (let [key, animation] of this.weightAnimations) {
            const diff = animation.target - animation.current;
            animation.velocity += diff * 0.05;
            animation.velocity *= 0.9;
            animation.current += animation.velocity;
        }
        
        // Update pulse animations
        const time = Date.now() * 0.001;
        for (let [key, pulse] of this.pulseAnimations) {
            pulse.phase = (time * pulse.frequency) % (Math.PI * 2);
            pulse.intensity = Math.sin(pulse.phase) * 0.5 + 0.5;
        }
    }

    render() {
        this.ctx.save();
        
        // Clear canvas
        this.ctx.fillStyle = this.colors.background;
        this.ctx.fillRect(0, 0, this.config.width, this.config.height);
        
        // Apply zoom and offset
        this.ctx.scale(this.zoom, this.zoom);
        this.ctx.translate(this.offset.x, this.offset.y);
        
        if (this.currentNetwork) {
            const positions = this.calculateNodePositions(this.currentNetwork);
            
            // Draw connections first (behind nodes)
            this.drawConnections(positions);
            
            // Draw nodes
            this.drawNodes(positions);
            
            // Draw labels and information
            this.drawLabels(positions);
            
            // Draw hover/selection effects
            this.drawInteractionEffects(positions);
        }
        
        this.ctx.restore();
        
        // Draw UI elements (not affected by zoom)
        this.drawUI();
        
        // Animate values for next frame
        this.animateValues();
    }

    drawConnections(positions) {
        if (!this.config.showWeights || !this.currentNetwork) return;
        
        this.ctx.save();
        
        for (let layerIndex = 0; layerIndex < positions.length - 1; layerIndex++) {
            const currentLayer = positions[layerIndex];
            const nextLayer = positions[layerIndex + 1];
            const weights = this.currentNetwork.layers[layerIndex + 1].weights;
            
            for (let i = 0; i < nextLayer.length; i++) {
                for (let j = 0; j < currentLayer.length; j++) {
                    const weight = weights[i][j];
                    const animKey = `${layerIndex}-${i}-${j}`;
                    const animatedWeight = this.weightAnimations.get(animKey)?.current || weight;
                    
                    // Calculate connection properties
                    const strength = Math.abs(animatedWeight);
                    const isPositive = animatedWeight > 0;
                    
                    // Set connection style
                    this.ctx.strokeStyle = isPositive ? this.colors.positive : this.colors.negative;
                    this.ctx.globalAlpha = Math.min(strength * 2, 1) * this.config.connectionOpacity;
                    this.ctx.lineWidth = Math.max(0.5, strength * 3);
                    
                    // Draw connection
                    this.ctx.beginPath();
                    this.ctx.moveTo(currentLayer[j].x, currentLayer[j].y);
                    this.ctx.lineTo(nextLayer[i].x, nextLayer[i].y);
                    this.ctx.stroke();
                    
                    // Draw weight value if connection is strong enough
                    if (strength > 0.5 && this.zoom > 1.5) {
                        const midX = (currentLayer[j].x + nextLayer[i].x) / 2;
                        const midY = (currentLayer[j].y + nextLayer[i].y) / 2;
                        
                        this.ctx.fillStyle = this.colors.neutral;
                        this.ctx.font = '8px Orbitron';
                        this.ctx.textAlign = 'center';
                        this.ctx.globalAlpha = 0.8;
                        this.ctx.fillText(animatedWeight.toFixed(2), midX, midY);
                    }
                }
            }
        }
        
        this.ctx.restore();
    }

    drawNodes(positions) {
        if (!this.currentNetwork) return;
        
        this.ctx.save();
        
        for (let layerIndex = 0; layerIndex < positions.length; layerIndex++) {
            const layerPositions = positions[layerIndex];
            const activations = this.currentNetwork.lastActivations?.[layerIndex] || [];
            
            for (let nodeIndex = 0; nodeIndex < layerPositions.length; nodeIndex++) {
                const pos = layerPositions[nodeIndex];
                const activation = activations[nodeIndex] || 0;
                const animKey = `${layerIndex}-${nodeIndex}`;
                const animatedActivation = this.activationAnimations.get(animKey)?.current || activation;
                
                // Calculate node appearance
                const intensity = Math.abs(animatedActivation);
                const isActive = animatedActivation > 0.1;
                
                // Draw node background
                this.ctx.beginPath();
                this.ctx.arc(pos.x, pos.y, this.config.nodeRadius, 0, Math.PI * 2);
                
                // Node fill based on activation
                if (this.config.showActivations) {
                    const alpha = Math.min(intensity * 2, 1);
                    this.ctx.fillStyle = this.getActivationColor(animatedActivation, alpha);
                } else {
                    this.ctx.fillStyle = this.colors.neutral;
                }
                
                this.ctx.fill();
                
                // Node border
                this.ctx.strokeStyle = isActive ? this.colors.activation : this.colors.neutral;
                this.ctx.lineWidth = isActive ? 2 : 1;
                this.ctx.stroke();
                
                // Activation glow effect
                if (isActive && this.config.showActivations) {
                    this.ctx.save();
                    this.ctx.globalAlpha = intensity * 0.3;
                    this.ctx.shadowColor = this.colors.activation;
                    this.ctx.shadowBlur = 10;
                    this.ctx.beginPath();
                    this.ctx.arc(pos.x, pos.y, this.config.nodeRadius + 2, 0, Math.PI * 2);
                    this.ctx.stroke();
                    this.ctx.restore();
                }
                
                // Draw activation value
                if (this.zoom > 1.2 && this.config.showActivations) {
                    this.ctx.fillStyle = this.colors.background;
                    this.ctx.font = '8px Orbitron';
                    this.ctx.textAlign = 'center';
                    this.ctx.fillText(animatedActivation.toFixed(2), pos.x, pos.y + 2);
                }
            }
        }
        
        this.ctx.restore();
    }

    getActivationColor(activation, alpha = 1) {
        const intensity = Math.abs(activation);
        
        if (activation > 0) {
            // Positive activation - green to blue gradient
            const r = Math.floor(0 * intensity);
            const g = Math.floor(255 * intensity);
            const b = Math.floor(136 + (255 - 136) * intensity);
            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
        } else {
            // Negative activation - red gradient
            const r = Math.floor(255 * intensity);
            const g = Math.floor(71 * intensity);
            const b = Math.floor(87 * intensity);
            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
        }
    }

    drawLabels(positions) {
        if (!this.currentNetwork || this.zoom < 0.8) return;
        
        this.ctx.save();
        this.ctx.fillStyle = this.colors.neutral;
        this.ctx.font = '12px Orbitron';
        this.ctx.textAlign = 'center';
        
        // Layer labels
        const layerNames = ['Input', ...Array(positions.length - 2).fill(0).map((_, i) => `Hidden ${i + 1}`), 'Output'];
        
        for (let layerIndex = 0; layerIndex < positions.length; layerIndex++) {
            const layerPositions = positions[layerIndex];
            if (layerPositions.length > 0) {
                const x = layerPositions[0].x;
                const y = layerPositions[0].y - this.config.nodeRadius - 20;
                this.ctx.fillText(layerNames[layerIndex], x, y);
            }
        }
        
        // Input/Output labels
        if (this.currentInputs && positions[0]) {
            const inputLabels = ['Speed', 'Angle', 'Distance L', 'Distance R', 'Distance F'];
            for (let i = 0; i < Math.min(this.currentInputs.length, inputLabels.length); i++) {
                if (positions[0][i]) {
                    const pos = positions[0][i];
                    this.ctx.font = '10px Orbitron';
                    this.ctx.textAlign = 'right';
                    this.ctx.fillText(inputLabels[i], pos.x - this.config.nodeRadius - 5, pos.y + 3);
                }
            }
        }
        
        if (this.currentOutputs && positions[positions.length - 1]) {
            const outputLabels = ['Accelerate', 'Brake', 'Turn Left', 'Turn Right'];
            const outputLayer = positions[positions.length - 1];
            for (let i = 0; i < Math.min(this.currentOutputs.length, outputLabels.length); i++) {
                if (outputLayer[i]) {
                    const pos = outputLayer[i];
                    this.ctx.font = '10px Orbitron';
                    this.ctx.textAlign = 'left';
                    this.ctx.fillText(outputLabels[i], pos.x + this.config.nodeRadius + 5, pos.y + 3);
                }
            }
        }
        
        this.ctx.restore();
    }

    drawInteractionEffects(positions) {
        this.ctx.save();
        
        // Hover effect
        if (this.hoveredNode) {
            const pos = this.hoveredNode.position;
            this.ctx.strokeStyle = this.colors.highlight;
            this.ctx.lineWidth = 3;
            this.ctx.beginPath();
            this.ctx.arc(pos.x, pos.y, this.config.nodeRadius + 3, 0, Math.PI * 2);
            this.ctx.stroke();
        }
        
        // Selection effect
        if (this.selectedNode) {
            const pos = this.selectedNode.position;
            this.ctx.strokeStyle = this.colors.highlight;
            this.ctx.lineWidth = 2;
            this.ctx.setLineDash([5, 5]);
            this.ctx.beginPath();
            this.ctx.arc(pos.x, pos.y, this.config.nodeRadius + 6, 0, Math.PI * 2);
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        }
        
        this.ctx.restore();
    }

    drawUI() {
        this.ctx.save();
        
        // Network information panel
        if (this.currentNetwork) {
            const info = this.getNetworkInfo();
            this.drawInfoPanel(info);
        }
        
        // Node details panel
        if (this.selectedNode) {
            this.drawNodeDetails();
        }
        
        // Controls
        this.drawControls();
        
        this.ctx.restore();
    }

    getNetworkInfo() {
        const network = this.currentNetwork;
        const totalNodes = network.layers.reduce((sum, layer) => sum + layer.nodeCount, 0);
        const totalConnections = network.layers.slice(1).reduce((sum, layer, index) => {
            return sum + layer.nodeCount * network.layers[index].nodeCount;
        }, 0);
        
        return {
            layers: network.layers.length,
            nodes: totalNodes,
            connections: totalConnections,
            complexity: network.getComplexity?.() || 'N/A',
            fitness: network.fitness || 0
        };
    }

    drawInfoPanel(info) {
        const panelX = 10;
        const panelY = 10;
        const panelWidth = 180;
        const panelHeight = 120;
        
        // Panel background
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(panelX, panelY, panelWidth, panelHeight);
        
        // Panel border
        this.ctx.strokeStyle = this.colors.activation;
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(panelX, panelY, panelWidth, panelHeight);
        
        // Panel content
        this.ctx.fillStyle = this.colors.neutral;
        this.ctx.font = '12px Orbitron';
        this.ctx.textAlign = 'left';
        
        const lines = [
            'Neural Network Info',
            `Layers: ${info.layers}`,
            `Nodes: ${info.nodes}`,
            `Connections: ${info.connections}`,
            `Complexity: ${info.complexity}`,
            `Fitness: ${info.fitness.toFixed(2)}`
        ];
        
        lines.forEach((line, index) => {
            const y = panelY + 20 + index * 16;
            if (index === 0) {
                this.ctx.fillStyle = this.colors.activation;
                this.ctx.font = 'bold 12px Orbitron';
            } else {
                this.ctx.fillStyle = this.colors.neutral;
                this.ctx.font = '11px Orbitron';
            }
            this.ctx.fillText(line, panelX + 10, y);
        });
    }

    drawNodeDetails() {
        const node = this.selectedNode;
        const panelX = this.config.width - 200;
        const panelY = 10;
        const panelWidth = 180;
        const panelHeight = 100;
        
        // Panel background
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(panelX, panelY, panelWidth, panelHeight);
        
        // Panel border
        this.ctx.strokeStyle = this.colors.highlight;
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(panelX, panelY, panelWidth, panelHeight);
        
        // Panel content
        this.ctx.fillStyle = this.colors.neutral;
        this.ctx.font = '11px Orbitron';
        this.ctx.textAlign = 'left';
        
        const activation = this.currentNetwork.lastActivations?.[node.layer]?.[node.node] || 0;
        const bias = this.currentNetwork.layers[node.layer]?.biases?.[node.node] || 0;
        
        const lines = [
            'Node Details',
            `Layer: ${node.layer}`,
            `Node: ${node.node}`,
            `Activation: ${activation.toFixed(3)}`,
            `Bias: ${bias.toFixed(3)}`
        ];
        
        lines.forEach((line, index) => {
            const y = panelY + 20 + index * 16;
            if (index === 0) {
                this.ctx.fillStyle = this.colors.highlight;
                this.ctx.font = 'bold 11px Orbitron';
            } else {
                this.ctx.fillStyle = this.colors.neutral;
                this.ctx.font = '10px Orbitron';
            }
            this.ctx.fillText(line, panelX + 10, y);
        });
    }

    drawControls() {
        const controlsY = this.config.height - 30;
        
        this.ctx.fillStyle = this.colors.neutral;
        this.ctx.font = '10px Orbitron';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(
            'Mouse: Hover/Click nodes | Wheel: Zoom | Drag: Pan',
            this.config.width / 2,
            controlsY
        );
    }

    // Animation control methods
    startAnimation() {
        if (this.animationFrame) return;
        
        const animate = () => {
            this.render();
            this.animationFrame = requestAnimationFrame(animate);
        };
        
        animate();
    }

    stopAnimation() {
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
            this.animationFrame = null;
        }
    }

    // Configuration methods
    setColorScheme(scheme) {
        if (this.colorSchemes[scheme]) {
            this.config.colorScheme = scheme;
            this.colors = this.colorSchemes[scheme];
            this.canvas.style.background = this.colors.background;
        }
    }

    toggleWeights() {
        this.config.showWeights = !this.config.showWeights;
    }

    toggleActivations() {
        this.config.showActivations = !this.config.showActivations;
    }

    toggleBias() {
        this.config.showBias = !this.config.showBias;
    }

    // Utility methods
    reset() {
        this.hoveredNode = null;
        this.selectedNode = null;
        this.zoom = 1;
        this.offset = { x: 0, y: 0 };
        this.activationAnimations.clear();
        this.weightAnimations.clear();
        this.pulseAnimations.clear();
    }

    exportImage() {
        return this.canvas.toDataURL('image/png');
    }

    // Static factory method
    static create(canvasId, config = {}) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            throw new Error(`Canvas with id '${canvasId}' not found`);
        }
        return new NeuralNetworkVisualizer(canvas, config);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { NeuralNetworkVisualizer };
}