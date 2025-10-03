/**
 * Neural Network Racing Game - Main Game Engine
 * Comprehensive game loop integration with controls, UI, and system coordination
 */

class NeuralNetworkRacingGame {
    constructor(canvasId, config = {}) {
        // Canvas setup
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        
        // Game configuration (optimized for performance)
        this.config = {
            fps: 30,                    // Reduced from 60 to 30 for better performance
            timeStep: 1000 / 30,        // Adjusted time step accordingly
            populationSize: 20,         // Reduced from 50 to 20
            maxGenerations: 1000,
            simulationSpeed: 1,
            showTrails: false,          // Disabled by default for performance
            showSensors: false,         // Disabled by default for performance
            showNeuralNetwork: false,   // Disabled by default for performance
            showAnalytics: true,        // Keep analytics for monitoring
            autoEvolve: false,          // Disabled by default to prevent auto-start
            trackType: 'circuit',
            difficulty: 'medium',
            ...config
        };
        
        // Game state
        this.gameState = {
            isRunning: false,
            isPaused: false,
            currentGeneration: 0,
            simulationTime: 0,
            frameCount: 0,
            lastFrameTime: 0,
            deltaTime: 0
        };
        
        // Game systems
        this.track = null;
        this.cars = [];
        this.competition = null;
        this.analytics = null;
        this.visualizer = null;
        
        // UI elements
        this.ui = {
            controls: new Map(),
            panels: new Map(),
            buttons: new Map(),
            sliders: new Map(),
            displays: new Map()
        };
        
        // Input handling
        this.input = {
            keys: new Set(),
            mouse: { x: 0, y: 0, down: false },
            touch: { x: 0, y: 0, active: false }
        };
        
        // Camera system
        this.camera = {
            x: 0,
            y: 0,
            zoom: 1,
            target: null,
            followMode: 'best', // 'best', 'average', 'manual'
            smoothing: 0.1
        };
        
        // Performance monitoring
        this.performance = {
            fps: 60,
            frameTime: 0,
            updateTime: 0,
            renderTime: 0,
            memoryUsage: 0
        };
        
        // Event system
        this.eventListeners = new Map();
        
        this.initialize();
    }

    initialize() {
        this.setupCanvas();
        this.initializeSystems();
        this.setupUI();
        this.setupEventListeners();
        this.setupInputHandling();
        this.startGameLoop();
        
        console.log('Neural Network Racing Game initialized successfully');
    }

    setupCanvas() {
        // Set canvas size
        this.canvas.width = this.canvas.offsetWidth;
        this.canvas.height = this.canvas.offsetHeight;
        
        // Handle resize
        window.addEventListener('resize', () => {
            this.canvas.width = this.canvas.offsetWidth;
            this.canvas.height = this.canvas.offsetHeight;
        });
        
        // Set canvas style
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.imageSmoothingQuality = 'high';
    }

    initializeSystems() {
        // Initialize track
        this.track = new Track({
            type: this.config.trackType,
            difficulty: this.config.difficulty,
            width: this.canvas.width,
            height: this.canvas.height
        });
        
        // Initialize competition system
        this.competition = new CompetitionSystem({
            populationSize: this.config.populationSize,
            maxGenerations: this.config.maxGenerations
        });
        
        // Initialize analytics (optimized update interval)
        this.analytics = new PerformanceAnalytics({
            maxDataPoints: 1000,
            updateInterval: 500  // Increased from 100ms to 500ms for better performance
        });
        
        // Initialize neural network visualizer (only if canvas exists)
        const nnCanvas = document.getElementById('nnCanvas');
        if (nnCanvas) {
            this.visualizer = new NeuralNetworkVisualizer(
                nnCanvas,
                {
                    interactive: true,
                    width: 300,
                    height: 400
                }
            );
        } else {
            console.log('Neural network canvas not found, skipping visualizer');
            this.visualizer = null;
        }
        
        // Setup system connections
        this.connectSystems();
        
        // Initialize first generation
        this.initializeGeneration();
    }

    connectSystems() {
        // Connect competition to analytics
        this.competition.on('generationComplete', (data) => {
            this.analytics.emit('generationComplete', data);
            this.onGenerationComplete(data);
        });
        
        this.competition.on('carUpdate', (data) => {
            this.analytics.emit('carUpdate', data);
        });
        
        // Connect analytics to UI updates
        this.analytics.on('analyticsUpdate', (data) => {
            this.updateAnalyticsDisplay(data);
        });
        
        // Connect visualizer to best car
        this.competition.on('championFound', (data) => {
            if (data.car && data.car.brain && this.visualizer) {
                this.visualizer.setNetwork(data.car.brain);
            }
        });
    }

    initializeGeneration() {
        this.cars = [];
        
        // Get cars from competition system
        const population = this.competition.population;
        
        population.forEach((competitionCar, index) => {
            const startPos = this.track.getStartPosition(index);
            const car = new Car({
                id: competitionCar.id,
                x: startPos.x,
                y: startPos.y,
                angle: startPos.angle,
                brain: competitionCar.brain,
                color: this.generateCarColor(competitionCar),
                generation: this.competition.currentGeneration
            });
            
            this.cars.push(car);
        });
        
        this.gameState.currentGeneration = this.competition.currentGeneration;
        this.updateGenerationDisplay();
    }

    setupUI() {
        this.createControlPanel();
        this.createSettingsPanel();
        this.createAnalyticsPanel();
        this.createLeaderboardPanel();
        this.createInfoPanel();
    }

    createControlPanel() {
        const controlPanel = document.getElementById('control-panel');
        if (!controlPanel) return;
        
        // Play/Pause button
        const playPauseBtn = this.createButton('play-pause', 'Play', () => {
            this.togglePlayPause();
        });
        
        // Reset button
        const resetBtn = this.createButton('reset', 'Reset', () => {
            this.resetSimulation();
        });
        
        // Next generation button
        const nextGenBtn = this.createButton('next-generation', 'Next Generation', () => {
            this.nextGeneration();
        });
        
        // Speed control
        const speedSlider = this.createSlider('simulation-speed', 'Speed', 1, 0.1, 5, 0.1, (value) => {
            this.config.simulationSpeed = value;
        });
        
        // Population size control
        const populationSlider = this.createSlider('population-size', 'Population', 50, 10, 200, 10, (value) => {
            this.config.populationSize = value;
            this.competition.config.populationSize = value;
        });
        
        this.ui.controls.set('playPause', playPauseBtn);
        this.ui.controls.set('reset', resetBtn);
        this.ui.controls.set('nextGeneration', nextGenBtn);
        this.ui.controls.set('speed', speedSlider);
        this.ui.controls.set('population', populationSlider);
    }

    createSettingsPanel() {
        const settingsPanel = document.getElementById('settings-panel');
        if (!settingsPanel) return;
        
        // Visual settings
        const showTrailsCheckbox = this.createCheckbox('show-trails', 'Show Trails', this.config.showTrails, (checked) => {
            this.config.showTrails = checked;
        });
        
        const showSensorsCheckbox = this.createCheckbox('show-sensors', 'Show Sensors', this.config.showSensors, (checked) => {
            this.config.showSensors = checked;
        });
        
        const showNetworkCheckbox = this.createCheckbox('show-network', 'Show Neural Network', this.config.showNeuralNetwork, (checked) => {
            this.config.showNeuralNetwork = checked;
            this.toggleNeuralNetworkPanel(checked);
        });
        
        // Track settings
        const trackTypeSelect = this.createSelect('track-type', 'Track Type', 
            ['circuit', 'oval', 'sprint'], this.config.trackType, (value) => {
                this.config.trackType = value;
                this.generateNewTrack();
            });
        
        const difficultySelect = this.createSelect('difficulty', 'Difficulty', 
            ['easy', 'medium', 'hard', 'extreme'], this.config.difficulty, (value) => {
                this.config.difficulty = value;
                this.generateNewTrack();
            });
        
        // Camera settings
        const followModeSelect = this.createSelect('follow-mode', 'Camera Follow', 
            ['best', 'average', 'manual'], this.camera.followMode, (value) => {
                this.camera.followMode = value;
            });
        
        this.ui.controls.set('showTrails', showTrailsCheckbox);
        this.ui.controls.set('showSensors', showSensorsCheckbox);
        this.ui.controls.set('showNetwork', showNetworkCheckbox);
        this.ui.controls.set('trackType', trackTypeSelect);
        this.ui.controls.set('difficulty', difficultySelect);
        this.ui.controls.set('followMode', followModeSelect);
    }

    createAnalyticsPanel() {
        const analyticsPanel = document.getElementById('analytics-panel');
        if (!analyticsPanel) return;
        
        // Create analytics charts
        this.analytics.createFitnessChart('fitness-chart');
        this.analytics.createSpeedChart('speed-chart');
        this.analytics.createPopulationChart('population-chart');
        
        // Create metric displays
        this.createMetricDisplay('best-fitness', 'Best Fitness', '0');
        this.createMetricDisplay('average-fitness', 'Average Fitness', '0');
        this.createMetricDisplay('generation', 'Generation', '0');
        this.createMetricDisplay('alive-count', 'Cars Alive', '0');
        this.createMetricDisplay('completion-rate', 'Completion Rate', '0%');
    }

    createLeaderboardPanel() {
        const leaderboardPanel = document.getElementById('leaderboard-panel');
        if (!leaderboardPanel) return;
        
        const leaderboardList = document.createElement('div');
        leaderboardList.id = 'leaderboard-list';
        leaderboardList.className = 'leaderboard-list';
        leaderboardPanel.appendChild(leaderboardList);
        
        this.ui.displays.set('leaderboard', leaderboardList);
    }

    createInfoPanel() {
        const infoPanel = document.getElementById('info-panel');
        if (!infoPanel) return;
        
        // Performance metrics
        this.createMetricDisplay('fps', 'FPS', '60');
        this.createMetricDisplay('frame-time', 'Frame Time', '16ms');
        this.createMetricDisplay('cars-active', 'Active Cars', '0');
        this.createMetricDisplay('simulation-time', 'Simulation Time', '0s');
    }

    // UI Helper Methods
    createButton(id, text, onClick) {
        const button = document.createElement('button');
        button.id = id;
        button.textContent = text;
        button.className = 'control-button';
        button.addEventListener('click', onClick);
        return button;
    }

    createSlider(id, label, value, min, max, step, onChange) {
        const container = document.createElement('div');
        container.className = 'slider-container';
        
        const labelElement = document.createElement('label');
        labelElement.textContent = label;
        labelElement.htmlFor = id;
        
        const slider = document.createElement('input');
        slider.type = 'range';
        slider.id = id;
        slider.min = min;
        slider.max = max;
        slider.step = step;
        slider.value = value;
        slider.className = 'control-slider';
        
        const valueDisplay = document.createElement('span');
        valueDisplay.textContent = value;
        valueDisplay.className = 'slider-value';
        
        slider.addEventListener('input', (e) => {
            const newValue = parseFloat(e.target.value);
            valueDisplay.textContent = newValue;
            onChange(newValue);
        });
        
        container.appendChild(labelElement);
        container.appendChild(slider);
        container.appendChild(valueDisplay);
        
        return container;
    }

    createCheckbox(id, label, checked, onChange) {
        const container = document.createElement('div');
        container.className = 'checkbox-container';
        
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = id;
        checkbox.checked = checked;
        checkbox.className = 'control-checkbox';
        
        const labelElement = document.createElement('label');
        labelElement.textContent = label;
        labelElement.htmlFor = id;
        
        checkbox.addEventListener('change', (e) => {
            onChange(e.target.checked);
        });
        
        container.appendChild(checkbox);
        container.appendChild(labelElement);
        
        return container;
    }

    createSelect(id, label, options, selected, onChange) {
        const container = document.createElement('div');
        container.className = 'select-container';
        
        const labelElement = document.createElement('label');
        labelElement.textContent = label;
        labelElement.htmlFor = id;
        
        const select = document.createElement('select');
        select.id = id;
        select.className = 'control-select';
        
        options.forEach(option => {
            const optionElement = document.createElement('option');
            optionElement.value = option;
            optionElement.textContent = option.charAt(0).toUpperCase() + option.slice(1);
            if (option === selected) {
                optionElement.selected = true;
            }
            select.appendChild(optionElement);
        });
        
        select.addEventListener('change', (e) => {
            onChange(e.target.value);
        });
        
        container.appendChild(labelElement);
        container.appendChild(select);
        
        return container;
    }

    createMetricDisplay(id, label, initialValue) {
        const container = document.createElement('div');
        container.className = 'metric-display';
        
        const labelElement = document.createElement('div');
        labelElement.className = 'metric-label';
        labelElement.textContent = label;
        
        const valueElement = document.createElement('div');
        valueElement.className = 'metric-value';
        valueElement.id = `${id}-value`;
        valueElement.textContent = initialValue;
        
        container.appendChild(labelElement);
        container.appendChild(valueElement);
        
        this.ui.displays.set(id, valueElement);
        
        return container;
    }

    setupEventListeners() {
        // Window events
        window.addEventListener('beforeunload', () => {
            this.saveGameState();
        });
        
        // Visibility change
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.pause();
            } else {
                this.resume();
            }
        });
        
        // Custom game events
        this.on('generationComplete', (data) => {
            this.updateLeaderboard();
            this.updateMetrics();
        });
        
        this.on('carCrashed', (car) => {
            this.handleCarCrash(car);
        });
        
        this.on('trackCompleted', (car) => {
            this.handleTrackCompletion(car);
        });
    }

    setupInputHandling() {
        // Keyboard input
        document.addEventListener('keydown', (e) => {
            this.input.keys.add(e.code);
            this.handleKeyDown(e);
        });
        
        document.addEventListener('keyup', (e) => {
            this.input.keys.delete(e.code);
            this.handleKeyUp(e);
        });
        
        // Mouse input
        this.canvas.addEventListener('mousedown', (e) => {
            this.input.mouse.down = true;
            this.updateMousePosition(e);
            this.handleMouseDown(e);
        });
        
        this.canvas.addEventListener('mouseup', (e) => {
            this.input.mouse.down = false;
            this.handleMouseUp(e);
        });
        
        this.canvas.addEventListener('mousemove', (e) => {
            this.updateMousePosition(e);
            this.handleMouseMove(e);
        });
        
        this.canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            this.handleWheel(e);
        });
        
        // Touch input
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.input.touch.active = true;
            this.updateTouchPosition(e);
            this.handleTouchStart(e);
        });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.input.touch.active = false;
            this.handleTouchEnd(e);
        });
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            this.updateTouchPosition(e);
            this.handleTouchMove(e);
        });
    }

    // Input Handlers
    handleKeyDown(e) {
        switch (e.code) {
            case 'Space':
                e.preventDefault();
                this.togglePlayPause();
                break;
            case 'KeyR':
                if (e.ctrlKey) {
                    e.preventDefault();
                    this.resetSimulation();
                }
                break;
            case 'KeyN':
                if (e.ctrlKey) {
                    e.preventDefault();
                    this.nextGeneration();
                }
                break;
            case 'KeyS':
                if (e.ctrlKey) {
                    e.preventDefault();
                    this.saveGameState();
                }
                break;
            case 'KeyL':
                if (e.ctrlKey) {
                    e.preventDefault();
                    this.loadGameState();
                }
                break;
        }
    }

    handleKeyUp(e) {
        // Handle key release events
    }

    updateMousePosition(e) {
        const rect = this.canvas.getBoundingClientRect();
        this.input.mouse.x = e.clientX - rect.left;
        this.input.mouse.y = e.clientY - rect.top;
    }

    handleMouseDown(e) {
        if (this.camera.followMode === 'manual') {
            this.camera.dragging = true;
            this.camera.lastMouseX = this.input.mouse.x;
            this.camera.lastMouseY = this.input.mouse.y;
        }
    }

    handleMouseUp(e) {
        this.camera.dragging = false;
    }

    handleMouseMove(e) {
        if (this.camera.dragging && this.camera.followMode === 'manual') {
            const deltaX = this.input.mouse.x - this.camera.lastMouseX;
            const deltaY = this.input.mouse.y - this.camera.lastMouseY;
            
            this.camera.x -= deltaX / this.camera.zoom;
            this.camera.y -= deltaY / this.camera.zoom;
            
            this.camera.lastMouseX = this.input.mouse.x;
            this.camera.lastMouseY = this.input.mouse.y;
        }
    }

    handleWheel(e) {
        const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
        this.camera.zoom = Math.max(0.1, Math.min(5, this.camera.zoom * zoomFactor));
    }

    updateTouchPosition(e) {
        if (e.touches.length > 0) {
            const rect = this.canvas.getBoundingClientRect();
            this.input.touch.x = e.touches[0].clientX - rect.left;
            this.input.touch.y = e.touches[0].clientY - rect.top;
        }
    }

    handleTouchStart(e) {
        this.handleMouseDown({ clientX: this.input.touch.x, clientY: this.input.touch.y });
    }

    handleTouchEnd(e) {
        this.handleMouseUp(e);
    }

    handleTouchMove(e) {
        this.handleMouseMove({ clientX: this.input.touch.x, clientY: this.input.touch.y });
    }

    // Game Loop
    startGameLoop() {
        this.gameState.lastFrameTime = performance.now();
        this.gameLoop();
    }

    gameLoop() {
        const currentTime = performance.now();
        this.gameState.deltaTime = currentTime - this.gameState.lastFrameTime;
        this.gameState.lastFrameTime = currentTime;
        
        // Performance monitoring
        const frameStart = performance.now();
        
        if (this.gameState.isRunning && !this.gameState.isPaused) {
            this.update(this.gameState.deltaTime * this.config.simulationSpeed);
        }
        
        this.render();
        
        // Update performance metrics
        const frameEnd = performance.now();
        this.performance.frameTime = frameEnd - frameStart;
        this.performance.fps = 1000 / this.gameState.deltaTime;
        
        this.updatePerformanceDisplay();
        
        this.gameState.frameCount++;
        
        requestAnimationFrame(() => this.gameLoop());
    }

    update(deltaTime) {
        this.gameState.simulationTime += deltaTime;
        
        // Update cars
        const updateStart = performance.now();
        this.updateCars(deltaTime);
        this.performance.updateTime = performance.now() - updateStart;
        
        // Update camera
        this.updateCamera();
        
        // Check generation completion
        this.checkGenerationCompletion();
        
        // Update analytics
        this.updateAnalytics();
        
        // Update neural network visualization
        this.updateVisualization();
    }

    updateCars(deltaTime) {
        const aliveCars = this.cars.filter(car => car.alive);
        
        aliveCars.forEach(car => {
            // Update car AI
            if (car.brain) {
                const sensorInputs = car.sensors.getInputs();
                const carInputs = [
                    car.speed / 100, // Normalized speed
                    car.angle / (Math.PI * 2), // Normalized angle
                    car.x / this.canvas.width, // Normalized position
                    car.y / this.canvas.height
                ];
                
                const inputs = [...sensorInputs, ...carInputs];
                const outputs = car.brain.feedForward(inputs);
                
                // Apply outputs to car controls
                car.controls = {
                    forward: outputs[0] > 0.5,
                    backward: outputs[1] > 0.5,
                    left: outputs[2] > 0.5,
                    right: outputs[3] > 0.5
                };
            }
            
            // Update car physics
            car.update(deltaTime, this.track);
            
            // Update car sensors
            car.sensors.update(this.track.borders, this.cars);
            
            // Check collisions
            if (car.checkCollision(this.track.borders)) {
                car.crash();
                this.emit('carCrashed', car);
            }
            
            // Check track completion
            if (car.checkTrackCompletion(this.track.checkpoints)) {
                this.emit('trackCompleted', car);
            }
            
            // Update analytics data
            this.analytics.emit('carUpdate', {
                carId: car.id,
                speed: car.speed,
                position: { x: car.x, y: car.y },
                distance: car.distanceTraveled,
                checkpoints: car.checkpointsReached,
                collision: car.damaged ? { type: 'wall' } : null
            });
        });
    }

    updateCamera() {
        if (this.camera.followMode === 'manual') return;
        
        let targetX = 0, targetY = 0;
        
        switch (this.camera.followMode) {
            case 'best':
                const bestCar = this.getBestCar();
                if (bestCar) {
                    targetX = bestCar.x;
                    targetY = bestCar.y;
                }
                break;
                
            case 'average':
                const aliveCars = this.cars.filter(car => car.alive);
                if (aliveCars.length > 0) {
                    targetX = aliveCars.reduce((sum, car) => sum + car.x, 0) / aliveCars.length;
                    targetY = aliveCars.reduce((sum, car) => sum + car.y, 0) / aliveCars.length;
                }
                break;
        }
        
        // Smooth camera movement
        this.camera.x += (targetX - this.camera.x - this.canvas.width / 2) * this.camera.smoothing;
        this.camera.y += (targetY - this.camera.y - this.canvas.height / 2) * this.camera.smoothing;
    }

    checkGenerationCompletion() {
        const aliveCars = this.cars.filter(car => car.alive);
        
        if (aliveCars.length === 0 || this.shouldEndGeneration()) {
            if (this.config.autoEvolve) {
                this.nextGeneration();
            }
        }
    }

    shouldEndGeneration() {
        // End generation if all cars are stuck or time limit reached
        const timeLimit = 30000; // 30 seconds
        const stuckThreshold = 5000; // 5 seconds without progress
        
        if (this.gameState.simulationTime > timeLimit) return true;
        
        const aliveCars = this.cars.filter(car => car.alive);
        const stuckCars = aliveCars.filter(car => 
            this.gameState.simulationTime - car.lastProgressTime > stuckThreshold
        );
        
        return stuckCars.length === aliveCars.length;
    }

    updateAnalytics() {
        // Update real-time metrics
        const aliveCars = this.cars.filter(car => car.alive);
        const bestCar = this.getBestCar();
        
        this.analytics.currentMetrics.aliveCount = aliveCars.length;
        this.analytics.currentMetrics.generation = this.gameState.currentGeneration;
        
        if (bestCar) {
            this.analytics.currentMetrics.bestFitness = this.competition.calculateCarFitness(bestCar);
        }
        
        // Calculate average fitness
        if (this.cars.length > 0) {
            const totalFitness = this.cars.reduce((sum, car) => 
                sum + this.competition.calculateCarFitness(car), 0);
            this.analytics.currentMetrics.averageFitness = totalFitness / this.cars.length;
        }
        
        // Calculate completion rate
        const completedCars = this.cars.filter(car => car.trackCompleted).length;
        this.analytics.currentMetrics.completionRate = completedCars / this.cars.length;
    }

    updateVisualization() {
        const bestCar = this.getBestCar();
        if (bestCar && bestCar.brain && this.config.showNeuralNetwork && this.visualizer) {
            this.visualizer.setNetwork(bestCar.brain);
            this.visualizer.update();
        }
    }

    render() {
        const renderStart = performance.now();
        
        // Clear canvas
        this.ctx.fillStyle = '#0a0a0a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Save context for camera transform
        this.ctx.save();
        
        // Apply camera transform
        this.ctx.translate(-this.camera.x, -this.camera.y);
        this.ctx.scale(this.camera.zoom, this.camera.zoom);
        
        // Render track
        if (this.track) {
            this.track.draw(this.ctx);
        }
        
        // Render cars
        this.renderCars();
        
        // Restore context
        this.ctx.restore();
        
        // Render UI overlay
        this.renderUI();
        
        this.performance.renderTime = performance.now() - renderStart;
    }

    renderCars() {
        // Render dead cars first (behind alive cars)
        const deadCars = this.cars.filter(car => !car.alive);
        const aliveCars = this.cars.filter(car => car.alive);
        
        deadCars.forEach(car => {
            this.renderCar(car, 0.3); // Reduced opacity for dead cars
        });
        
        aliveCars.forEach(car => {
            this.renderCar(car, 1.0);
        });
        
        // Highlight best car
        const bestCar = this.getBestCar();
        if (bestCar && bestCar.alive) {
            this.renderCarHighlight(bestCar);
        }
    }

    renderCar(car, opacity = 1.0) {
        this.ctx.save();
        this.ctx.globalAlpha = opacity;
        
        // Render car trail
        if (this.config.showTrails && car.trail && car.trail.length > 1) {
            this.renderCarTrail(car);
        }
        
        // Render car sensors
        if (this.config.showSensors && car.sensors && car.alive) {
            car.sensors.draw(this.ctx);
        }
        
        // Render car body
        car.draw(this.ctx);
        
        this.ctx.restore();
    }

    renderCarTrail(car) {
        if (car.trail.length < 2) return;
        
        this.ctx.strokeStyle = car.color || '#00d4ff';
        this.ctx.lineWidth = 2;
        this.ctx.globalAlpha = 0.3;
        
        this.ctx.beginPath();
        this.ctx.moveTo(car.trail[0].x, car.trail[0].y);
        
        for (let i = 1; i < car.trail.length; i++) {
            this.ctx.lineTo(car.trail[i].x, car.trail[i].y);
        }
        
        this.ctx.stroke();
    }

    renderCarHighlight(car) {
        this.ctx.save();
        
        // Glowing effect for best car
        this.ctx.shadowColor = '#00ff88';
        this.ctx.shadowBlur = 20;
        this.ctx.strokeStyle = '#00ff88';
        this.ctx.lineWidth = 3;
        
        this.ctx.beginPath();
        this.ctx.arc(car.x, car.y, 25, 0, Math.PI * 2);
        this.ctx.stroke();
        
        this.ctx.restore();
    }

    renderUI() {
        // Render performance info
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '14px Orbitron';
        this.ctx.fillText(`FPS: ${Math.round(this.performance.fps)}`, 10, 25);
        this.ctx.fillText(`Frame: ${this.performance.frameTime.toFixed(1)}ms`, 10, 45);
        this.ctx.fillText(`Generation: ${this.gameState.currentGeneration}`, 10, 65);
        this.ctx.fillText(`Alive: ${this.cars.filter(car => car.alive).length}`, 10, 85);
        
        // Render minimap
        this.renderMinimap();
    }

    renderMinimap() {
        const minimapSize = 150;
        const minimapX = this.canvas.width - minimapSize - 10;
        const minimapY = 10;
        
        this.ctx.save();
        
        // Minimap background
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(minimapX, minimapY, minimapSize, minimapSize);
        
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(minimapX, minimapY, minimapSize, minimapSize);
        
        // Scale for minimap
        const scaleX = minimapSize / this.canvas.width;
        const scaleY = minimapSize / this.canvas.height;
        
        this.ctx.translate(minimapX, minimapY);
        this.ctx.scale(scaleX, scaleY);
        
        // Draw track outline
        if (this.track) {
            this.ctx.strokeStyle = '#666';
            this.ctx.lineWidth = 2 / Math.min(scaleX, scaleY);
            this.track.draw(this.ctx);
        }
        
        // Draw cars
        this.cars.forEach(car => {
            if (car.alive) {
                this.ctx.fillStyle = car.color || '#00d4ff';
                this.ctx.fillRect(car.x - 2, car.y - 2, 4, 4);
            }
        });
        
        // Draw camera view
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 1 / Math.min(scaleX, scaleY);
        this.ctx.strokeRect(
            this.camera.x,
            this.camera.y,
            this.canvas.width / this.camera.zoom,
            this.canvas.height / this.camera.zoom
        );
        
        this.ctx.restore();
    }

    // Game Control Methods
    togglePlayPause() {
        if (this.gameState.isRunning) {
            this.pause();
        } else {
            this.play();
        }
    }

    play() {
        this.gameState.isRunning = true;
        this.gameState.isPaused = false;
        this.competition.start();
        this.updatePlayPauseButton('Pause');
        this.emit('gameStarted', {});
    }

    pause() {
        this.gameState.isPaused = true;
        this.competition.pause();
        this.updatePlayPauseButton('Play');
        this.emit('gamePaused', {});
    }

    resume() {
        this.gameState.isPaused = false;
        this.competition.resume();
        this.updatePlayPauseButton('Pause');
        this.emit('gameResumed', {});
    }

    resetSimulation() {
        this.gameState.isRunning = false;
        this.gameState.isPaused = false;
        this.gameState.simulationTime = 0;
        this.gameState.currentGeneration = 0;
        
        this.competition.reset();
        this.analytics.clearData();
        this.initializeGeneration();
        
        this.updatePlayPauseButton('Play');
        this.emit('gameReset', {});
    }

    nextGeneration() {
        // Calculate fitness for current generation
        this.cars.forEach(car => {
            car.fitness = this.competition.calculateCarFitness(car);
        });
        
        // Update competition population with current cars
        this.competition.population = this.cars.map(car => ({
            id: car.id,
            brain: car.brain,
            fitness: car.fitness,
            generation: car.generation,
            species: car.species
        }));
        
        // Evolve to next generation
        this.competition.evolvePopulation();
        
        // Initialize new generation
        this.initializeGeneration();
        
        // Reset simulation time
        this.gameState.simulationTime = 0;
        
        this.emit('generationComplete', {
            generation: this.gameState.currentGeneration,
            bestFitness: Math.max(...this.cars.map(car => car.fitness || 0))
        });
    }

    generateNewTrack() {
        this.track = new Track({
            type: this.config.trackType,
            difficulty: this.config.difficulty,
            width: this.canvas.width,
            height: this.canvas.height
        });
        
        // Reset car positions
        this.cars.forEach((car, index) => {
            const startPos = this.track.getStartPosition(index);
            car.x = startPos.x;
            car.y = startPos.y;
            car.angle = startPos.angle;
            car.reset();
        });
    }

    // Utility Methods
    getBestCar() {
        return this.cars.reduce((best, car) => {
            const carFitness = this.competition.calculateCarFitness(car);
            const bestFitness = best ? this.competition.calculateCarFitness(best) : 0;
            return carFitness > bestFitness ? car : best;
        }, null);
    }

    generateCarColor(competitionCar) {
        // Generate color based on species or performance
        const hue = (competitionCar.species || 0) * 137.508; // Golden angle
        return `hsl(${hue % 360}, 70%, 60%)`;
    }

    // UI Update Methods
    updatePlayPauseButton(text) {
        const button = this.ui.controls.get('playPause');
        if (button) {
            button.textContent = text;
        }
    }

    updateGenerationDisplay() {
        const display = this.ui.displays.get('generation');
        if (display) {
            display.textContent = this.gameState.currentGeneration;
        }
    }

    updateMetrics() {
        // Update metric displays
        const metrics = this.analytics.currentMetrics;
        
        this.updateDisplay('best-fitness', Math.round(metrics.bestFitness));
        this.updateDisplay('average-fitness', Math.round(metrics.averageFitness));
        this.updateDisplay('alive-count', metrics.aliveCount);
        this.updateDisplay('completion-rate', `${Math.round(metrics.completionRate * 100)}%`);
    }

    updatePerformanceDisplay() {
        this.updateDisplay('fps', Math.round(this.performance.fps));
        this.updateDisplay('frame-time', `${this.performance.frameTime.toFixed(1)}ms`);
        this.updateDisplay('cars-active', this.cars.filter(car => car.alive).length);
        this.updateDisplay('simulation-time', `${Math.round(this.gameState.simulationTime / 1000)}s`);
    }

    updateDisplay(id, value) {
        const display = this.ui.displays.get(id);
        if (display) {
            display.textContent = value;
        }
    }

    updateLeaderboard() {
        const leaderboard = this.competition.getLeaderboard(10);
        const leaderboardElement = this.ui.displays.get('leaderboard');
        
        if (leaderboardElement) {
            leaderboardElement.innerHTML = '';
            
            leaderboard.forEach(entry => {
                const entryElement = document.createElement('div');
                entryElement.className = 'leaderboard-entry';
                entryElement.innerHTML = `
                    <span class="rank">#${entry.rank}</span>
                    <span class="fitness">${Math.round(entry.fitness)}</span>
                    <span class="generation">Gen ${entry.generation}</span>
                `;
                leaderboardElement.appendChild(entryElement);
            });
        }
    }

    updateAnalyticsDisplay(data) {
        // Update analytics charts and displays
        this.analytics.updateCharts();
    }

    toggleNeuralNetworkPanel(show) {
        const panel = document.getElementById('neural-network-panel');
        if (panel) {
            panel.style.display = show ? 'block' : 'none';
        }
    }

    // Event System
    on(event, callback) {
        if (!this.eventListeners.has(event)) {
            this.eventListeners.set(event, []);
        }
        this.eventListeners.get(event).push(callback);
    }

    emit(event, data) {
        if (this.eventListeners.has(event)) {
            this.eventListeners.get(event).forEach(callback => callback(data));
        }
    }

    // Save/Load System
    saveGameState() {
        const gameState = {
            generation: this.gameState.currentGeneration,
            population: this.competition.population.map(car => ({
                id: car.id,
                brain: car.brain ? car.brain.serialize() : null,
                fitness: car.fitness,
                generation: car.generation
            })),
            config: this.config,
            statistics: this.competition.statistics,
            timestamp: Date.now()
        };
        
        localStorage.setItem('neuralRacingGameState', JSON.stringify(gameState));
        console.log('Game state saved');
    }

    loadGameState() {
        const savedState = localStorage.getItem('neuralRacingGameState');
        if (savedState) {
            try {
                const gameState = JSON.parse(savedState);
                
                // Restore configuration
                this.config = { ...this.config, ...gameState.config };
                
                // Restore generation
                this.gameState.currentGeneration = gameState.generation;
                
                // Restore population
                this.competition.population = gameState.population.map(carData => ({
                    id: carData.id,
                    brain: carData.brain ? NeuralNetwork.deserialize(carData.brain) : null,
                    fitness: carData.fitness,
                    generation: carData.generation
                }));
                
                // Restore statistics
                this.competition.statistics = gameState.statistics;
                
                // Reinitialize generation
                this.initializeGeneration();
                
                console.log('Game state loaded');
            } catch (error) {
                console.error('Failed to load game state:', error);
            }
        }
    }

    // Event Handlers
    onGenerationComplete(data) {
        this.updateLeaderboard();
        this.updateMetrics();
        
        // Auto-save every 10 generations
        if (data.generation % 10 === 0) {
            this.saveGameState();
        }
    }

    handleCarCrash(car) {
        // Handle car crash event
        car.alive = false;
    }

    handleTrackCompletion(car) {
        // Handle track completion event
        car.trackCompleted = true;
        car.completionTime = this.gameState.simulationTime;
    }
}

// Initialize game when DOM is loaded (but don't start automatically)
document.addEventListener('DOMContentLoaded', () => {
    window.game = new NeuralNetworkRacingGame('gameCanvas', {
        populationSize: 20,  // Reduced from 50 to 20 for better performance
        showTrails: false,   // Disabled trails to reduce rendering load
        showSensors: false,  // Disabled sensors visualization to reduce rendering load
        showNeuralNetwork: false,  // Disabled neural network visualization to reduce rendering load
        autoEvolve: false,   // Changed to false to prevent auto-start
        fps: 30             // Reduced FPS from 60 to 30 for better performance
    });
    
    // Add a message to indicate the game is ready
    console.log('Neural Network Racing Game initialized with optimized settings!');
    console.log('Population: 20 cars, Visual effects: disabled for better performance');
    console.log('Click the "Start Evolution" button to begin.');
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = NeuralNetworkRacingGame;
}