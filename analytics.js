/**
 * Neural Network Racing Game - Performance Analytics Dashboard
 * Comprehensive analytics system with real-time charts and statistics
 */

class PerformanceAnalytics {
    constructor(config = {}) {
        this.config = {
            maxDataPoints: config.maxDataPoints || 1000,
            updateInterval: config.updateInterval || 100,
            chartTypes: config.chartTypes || ['line', 'bar', 'scatter', 'heatmap'],
            colors: config.colors || {
                primary: '#00d4ff',
                secondary: '#00ff88',
                accent: '#ff4757',
                background: '#1a1a1a',
                text: '#ffffff',
                grid: '#333333'
            },
            ...config
        };
        
        // Data storage
        this.data = {
            fitness: [],
            speed: [],
            distance: [],
            collisions: [],
            generations: [],
            populationStats: [],
            neuralNetworkStats: [],
            trackCompletion: [],
            learningProgress: []
        };
        
        // Real-time metrics
        this.currentMetrics = {
            generation: 0,
            bestFitness: 0,
            averageFitness: 0,
            populationSize: 0,
            aliveCount: 0,
            completionRate: 0,
            averageSpeed: 0,
            totalDistance: 0,
            mutationRate: 0,
            crossoverRate: 0
        };
        
        // Chart instances
        this.charts = new Map();
        this.chartContainers = new Map();
        
        // Statistics
        this.statistics = {
            session: {
                startTime: Date.now(),
                totalGenerations: 0,
                bestOverallFitness: 0,
                totalCars: 0,
                totalDistance: 0
            },
            performance: {
                averageGenerationTime: 0,
                improvementRate: 0,
                convergenceRate: 0,
                diversityIndex: 0
            }
        };
        
        // Event system
        this.eventListeners = new Map();
        
        this.initializeAnalytics();
    }

    initializeAnalytics() {
        this.setupEventListeners();
        this.startDataCollection();
    }

    setupEventListeners() {
        // Custom event system for analytics
        this.on('generationComplete', (data) => this.onGenerationComplete(data));
        this.on('carUpdate', (data) => this.onCarUpdate(data));
        this.on('populationUpdate', (data) => this.onPopulationUpdate(data));
        this.on('networkEvolution', (data) => this.onNetworkEvolution(data));
    }

    startDataCollection() {
        setInterval(() => {
            this.updateRealTimeMetrics();
            this.updateCharts();
        }, this.config.updateInterval);
    }

    // Event system methods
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

    // Data collection methods
    recordFitness(generation, fitness, carId = null) {
        const timestamp = Date.now();
        const record = {
            generation,
            fitness,
            carId,
            timestamp,
            sessionTime: timestamp - this.statistics.session.startTime
        };
        
        this.data.fitness.push(record);
        this.trimData('fitness');
        
        // Update best fitness
        if (fitness > this.statistics.session.bestOverallFitness) {
            this.statistics.session.bestOverallFitness = fitness;
        }
    }

    recordSpeed(carId, speed, position) {
        const timestamp = Date.now();
        const record = {
            carId,
            speed,
            position: { ...position },
            timestamp,
            generation: this.currentMetrics.generation
        };
        
        this.data.speed.push(record);
        this.trimData('speed');
    }

    recordDistance(carId, distance, checkpoints) {
        const timestamp = Date.now();
        const record = {
            carId,
            distance,
            checkpoints,
            timestamp,
            generation: this.currentMetrics.generation
        };
        
        this.data.distance.push(record);
        this.trimData('distance');
    }

    recordCollision(carId, position, type) {
        const timestamp = Date.now();
        const record = {
            carId,
            position: { ...position },
            type, // 'wall', 'car', 'obstacle'
            timestamp,
            generation: this.currentMetrics.generation
        };
        
        this.data.collisions.push(record);
        this.trimData('collisions');
    }

    recordGeneration(generationData) {
        const timestamp = Date.now();
        const record = {
            generation: generationData.generation,
            bestFitness: generationData.bestFitness,
            averageFitness: generationData.averageFitness,
            worstFitness: generationData.worstFitness,
            populationSize: generationData.populationSize,
            completionRate: generationData.completionRate,
            averageSpeed: generationData.averageSpeed,
            totalDistance: generationData.totalDistance,
            generationTime: generationData.generationTime,
            timestamp,
            sessionTime: timestamp - this.statistics.session.startTime
        };
        
        this.data.generations.push(record);
        this.trimData('generations');
        
        this.statistics.session.totalGenerations++;
        this.updatePerformanceStatistics();
    }

    recordPopulationStats(stats) {
        const timestamp = Date.now();
        const record = {
            generation: this.currentMetrics.generation,
            alive: stats.alive,
            dead: stats.dead,
            averageAge: stats.averageAge,
            diversityIndex: stats.diversityIndex,
            mutationRate: stats.mutationRate,
            crossoverRate: stats.crossoverRate,
            timestamp
        };
        
        this.data.populationStats.push(record);
        this.trimData('populationStats');
    }

    recordNeuralNetworkStats(networkStats) {
        const timestamp = Date.now();
        const record = {
            generation: this.currentMetrics.generation,
            averageComplexity: networkStats.averageComplexity,
            averageWeights: networkStats.averageWeights,
            activationDistribution: networkStats.activationDistribution,
            weightDistribution: networkStats.weightDistribution,
            timestamp
        };
        
        this.data.neuralNetworkStats.push(record);
        this.trimData('neuralNetworkStats');
    }

    // Event handlers
    onGenerationComplete(data) {
        this.recordGeneration(data);
        this.currentMetrics.generation = data.generation;
        this.emit('analyticsUpdate', this.getCurrentAnalytics());
    }

    onCarUpdate(data) {
        this.recordSpeed(data.carId, data.speed, data.position);
        this.recordDistance(data.carId, data.distance, data.checkpoints);
        
        if (data.collision) {
            this.recordCollision(data.carId, data.position, data.collision.type);
        }
    }

    onPopulationUpdate(data) {
        this.recordPopulationStats(data);
        this.currentMetrics.populationSize = data.alive + data.dead;
        this.currentMetrics.aliveCount = data.alive;
    }

    onNetworkEvolution(data) {
        this.recordNeuralNetworkStats(data);
    }

    // Chart creation and management
    createChart(containerId, type, options = {}) {
        const container = document.getElementById(containerId);
        if (!container) {
            console.error(`Container ${containerId} not found`);
            return null;
        }
        
        const canvas = document.createElement('canvas');
        canvas.width = options.width || 400;
        canvas.height = options.height || 300;
        container.appendChild(canvas);
        
        const chart = new Chart(canvas, type, options);
        this.charts.set(containerId, chart);
        this.chartContainers.set(containerId, container);
        
        return chart;
    }

    createFitnessChart(containerId) {
        return this.createChart(containerId, 'line', {
            title: 'Fitness Evolution',
            data: {
                datasets: [
                    {
                        label: 'Best Fitness',
                        color: this.config.colors.primary,
                        data: []
                    },
                    {
                        label: 'Average Fitness',
                        color: this.config.colors.secondary,
                        data: []
                    }
                ]
            },
            options: {
                responsive: true,
                scales: {
                    x: { title: 'Generation' },
                    y: { title: 'Fitness Score' }
                }
            }
        });
    }

    createSpeedChart(containerId) {
        return this.createChart(containerId, 'line', {
            title: 'Speed Analysis',
            data: {
                datasets: [
                    {
                        label: 'Average Speed',
                        color: this.config.colors.accent,
                        data: []
                    }
                ]
            },
            options: {
                responsive: true,
                scales: {
                    x: { title: 'Time' },
                    y: { title: 'Speed (units/s)' }
                }
            }
        });
    }

    createPopulationChart(containerId) {
        return this.createChart(containerId, 'bar', {
            title: 'Population Statistics',
            data: {
                datasets: [
                    {
                        label: 'Alive',
                        color: this.config.colors.secondary,
                        data: []
                    },
                    {
                        label: 'Dead',
                        color: this.config.colors.accent,
                        data: []
                    }
                ]
            },
            options: {
                responsive: true,
                scales: {
                    x: { title: 'Generation' },
                    y: { title: 'Car Count' }
                }
            }
        });
    }

    createHeatmapChart(containerId, data) {
        return this.createChart(containerId, 'heatmap', {
            title: 'Performance Heatmap',
            data: data,
            options: {
                responsive: true,
                colorScale: {
                    min: this.config.colors.accent,
                    max: this.config.colors.primary
                }
            }
        });
    }

    // Chart updating
    updateCharts() {
        this.updateFitnessChart();
        this.updateSpeedChart();
        this.updatePopulationChart();
        this.updateHeatmapChart();
    }

    updateFitnessChart() {
        const chart = this.charts.get('fitness-chart');
        if (!chart) return;
        
        const generationData = this.data.generations.slice(-50); // Last 50 generations
        
        const bestFitnessData = generationData.map(d => ({
            x: d.generation,
            y: d.bestFitness
        }));
        
        const avgFitnessData = generationData.map(d => ({
            x: d.generation,
            y: d.averageFitness
        }));
        
        chart.updateData([bestFitnessData, avgFitnessData]);
    }

    updateSpeedChart() {
        const chart = this.charts.get('speed-chart');
        if (!chart) return;
        
        const speedData = this.data.speed.slice(-100); // Last 100 speed records
        const avgSpeedByTime = this.calculateAverageSpeedByTime(speedData);
        
        chart.updateData([avgSpeedByTime]);
    }

    updatePopulationChart() {
        const chart = this.charts.get('population-chart');
        if (!chart) return;
        
        const populationData = this.data.populationStats.slice(-20); // Last 20 generations
        
        const aliveData = populationData.map(d => ({
            x: d.generation,
            y: d.alive
        }));
        
        const deadData = populationData.map(d => ({
            x: d.generation,
            y: d.dead
        }));
        
        chart.updateData([aliveData, deadData]);
    }

    updateHeatmapChart() {
        const chart = this.charts.get('heatmap-chart');
        if (!chart) return;
        
        const heatmapData = this.generatePerformanceHeatmap();
        chart.updateData(heatmapData);
    }

    // Data analysis methods
    calculateAverageSpeedByTime(speedData) {
        const timeGroups = new Map();
        
        speedData.forEach(record => {
            const timeKey = Math.floor(record.timestamp / 1000) * 1000; // Group by second
            if (!timeGroups.has(timeKey)) {
                timeGroups.set(timeKey, []);
            }
            timeGroups.get(timeKey).push(record.speed);
        });
        
        return Array.from(timeGroups.entries()).map(([time, speeds]) => ({
            x: time,
            y: speeds.reduce((sum, speed) => sum + speed, 0) / speeds.length
        }));
    }

    generatePerformanceHeatmap() {
        const generations = this.data.generations.slice(-10); // Last 10 generations
        const metrics = ['bestFitness', 'averageFitness', 'completionRate', 'averageSpeed'];
        
        const heatmapData = [];
        
        generations.forEach((gen, genIndex) => {
            metrics.forEach((metric, metricIndex) => {
                heatmapData.push({
                    x: genIndex,
                    y: metricIndex,
                    value: this.normalizeMetric(gen[metric], metric)
                });
            });
        });
        
        return heatmapData;
    }

    normalizeMetric(value, metric) {
        // Normalize different metrics to 0-1 scale for heatmap
        const ranges = {
            bestFitness: [0, 1000],
            averageFitness: [0, 500],
            completionRate: [0, 1],
            averageSpeed: [0, 100]
        };
        
        const [min, max] = ranges[metric] || [0, 1];
        return Math.max(0, Math.min(1, (value - min) / (max - min)));
    }

    // Statistics calculation
    updatePerformanceStatistics() {
        this.calculateAverageGenerationTime();
        this.calculateImprovementRate();
        this.calculateConvergenceRate();
        this.calculateDiversityIndex();
    }

    calculateAverageGenerationTime() {
        const recentGenerations = this.data.generations.slice(-10);
        if (recentGenerations.length === 0) return;
        
        const totalTime = recentGenerations.reduce((sum, gen) => sum + (gen.generationTime || 0), 0);
        this.statistics.performance.averageGenerationTime = totalTime / recentGenerations.length;
    }

    calculateImprovementRate() {
        const recentGenerations = this.data.generations.slice(-20);
        if (recentGenerations.length < 2) return;
        
        const firstFitness = recentGenerations[0].bestFitness;
        const lastFitness = recentGenerations[recentGenerations.length - 1].bestFitness;
        const generationSpan = recentGenerations.length - 1;
        
        this.statistics.performance.improvementRate = (lastFitness - firstFitness) / generationSpan;
    }

    calculateConvergenceRate() {
        const recentGenerations = this.data.generations.slice(-10);
        if (recentGenerations.length < 2) return;
        
        const fitnessVariances = recentGenerations.map(gen => {
            return Math.abs(gen.bestFitness - gen.averageFitness);
        });
        
        const avgVariance = fitnessVariances.reduce((sum, v) => sum + v, 0) / fitnessVariances.length;
        this.statistics.performance.convergenceRate = 1 / (1 + avgVariance); // Higher = more converged
    }

    calculateDiversityIndex() {
        const recentPopulation = this.data.populationStats.slice(-1)[0];
        if (recentPopulation) {
            this.statistics.performance.diversityIndex = recentPopulation.diversityIndex || 0;
        }
    }

    // Real-time metrics
    updateRealTimeMetrics() {
        const latestGeneration = this.data.generations.slice(-1)[0];
        if (latestGeneration) {
            this.currentMetrics.bestFitness = latestGeneration.bestFitness;
            this.currentMetrics.averageFitness = latestGeneration.averageFitness;
            this.currentMetrics.completionRate = latestGeneration.completionRate;
            this.currentMetrics.averageSpeed = latestGeneration.averageSpeed;
            this.currentMetrics.totalDistance = latestGeneration.totalDistance;
        }
        
        const latestPopulation = this.data.populationStats.slice(-1)[0];
        if (latestPopulation) {
            this.currentMetrics.mutationRate = latestPopulation.mutationRate;
            this.currentMetrics.crossoverRate = latestPopulation.crossoverRate;
        }
    }

    // Data management
    trimData(dataType) {
        if (this.data[dataType].length > this.config.maxDataPoints) {
            this.data[dataType] = this.data[dataType].slice(-this.config.maxDataPoints);
        }
    }

    clearData() {
        Object.keys(this.data).forEach(key => {
            this.data[key] = [];
        });
        
        this.statistics.session = {
            startTime: Date.now(),
            totalGenerations: 0,
            bestOverallFitness: 0,
            totalCars: 0,
            totalDistance: 0
        };
    }

    // Export and reporting
    exportData(format = 'json') {
        const exportData = {
            data: this.data,
            statistics: this.statistics,
            currentMetrics: this.currentMetrics,
            timestamp: Date.now()
        };
        
        switch (format) {
            case 'json':
                return JSON.stringify(exportData, null, 2);
            case 'csv':
                return this.convertToCSV(exportData);
            default:
                return exportData;
        }
    }

    convertToCSV(data) {
        // Convert generation data to CSV format
        const headers = ['Generation', 'Best Fitness', 'Average Fitness', 'Completion Rate', 'Average Speed'];
        const rows = data.data.generations.map(gen => [
            gen.generation,
            gen.bestFitness,
            gen.averageFitness,
            gen.completionRate,
            gen.averageSpeed
        ]);
        
        return [headers, ...rows].map(row => row.join(',')).join('\n');
    }

    generateReport() {
        const sessionDuration = Date.now() - this.statistics.session.startTime;
        const sessionHours = sessionDuration / (1000 * 60 * 60);
        
        return {
            summary: {
                sessionDuration: sessionHours,
                totalGenerations: this.statistics.session.totalGenerations,
                bestFitness: this.statistics.session.bestOverallFitness,
                averageGenerationTime: this.statistics.performance.averageGenerationTime,
                improvementRate: this.statistics.performance.improvementRate
            },
            currentState: this.currentMetrics,
            performance: this.statistics.performance,
            recommendations: this.generateRecommendations()
        };
    }

    generateRecommendations() {
        const recommendations = [];
        
        if (this.statistics.performance.improvementRate < 0.1) {
            recommendations.push('Consider increasing mutation rate to improve exploration');
        }
        
        if (this.statistics.performance.convergenceRate > 0.9) {
            recommendations.push('Population may be converging too quickly - increase diversity');
        }
        
        if (this.currentMetrics.completionRate < 0.1) {
            recommendations.push('Track may be too difficult - consider adjusting difficulty');
        }
        
        if (this.statistics.performance.averageGenerationTime > 10000) {
            recommendations.push('Consider optimizing simulation performance');
        }
        
        return recommendations;
    }

    // Getter methods
    getCurrentAnalytics() {
        return {
            metrics: this.currentMetrics,
            statistics: this.statistics,
            recentData: {
                fitness: this.data.fitness.slice(-10),
                generations: this.data.generations.slice(-5),
                population: this.data.populationStats.slice(-5)
            }
        };
    }

    getChartData(chartType) {
        switch (chartType) {
            case 'fitness':
                return this.data.generations.map(g => ({
                    x: g.generation,
                    best: g.bestFitness,
                    average: g.averageFitness
                }));
            case 'population':
                return this.data.populationStats.map(p => ({
                    x: p.generation,
                    alive: p.alive,
                    dead: p.dead
                }));
            default:
                return [];
        }
    }
}

// Simple Chart class for visualization
class Chart {
    constructor(canvas, type, options = {}) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.type = type;
        this.options = options;
        this.data = options.data || { datasets: [] };
        
        this.colors = options.colors || {
            primary: '#00d4ff',
            secondary: '#00ff88',
            accent: '#ff4757',
            background: '#1a1a1a',
            text: '#ffffff',
            grid: '#333333'
        };
        
        this.margins = { top: 40, right: 40, bottom: 60, left: 60 };
        this.chartArea = {
            x: this.margins.left,
            y: this.margins.top,
            width: this.canvas.width - this.margins.left - this.margins.right,
            height: this.canvas.height - this.margins.top - this.margins.bottom
        };
        
        this.render();
    }

    updateData(newData) {
        if (Array.isArray(newData)) {
            newData.forEach((dataset, index) => {
                if (this.data.datasets[index]) {
                    this.data.datasets[index].data = dataset;
                }
            });
        } else {
            this.data = newData;
        }
        this.render();
    }

    render() {
        this.clear();
        this.drawBackground();
        this.drawGrid();
        this.drawAxes();
        this.drawData();
        this.drawTitle();
        this.drawLegend();
    }

    clear() {
        this.ctx.fillStyle = this.colors.background;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    drawBackground() {
        this.ctx.fillStyle = this.colors.background;
        this.ctx.fillRect(
            this.chartArea.x,
            this.chartArea.y,
            this.chartArea.width,
            this.chartArea.height
        );
    }

    drawGrid() {
        this.ctx.strokeStyle = this.colors.grid;
        this.ctx.lineWidth = 1;
        this.ctx.setLineDash([2, 2]);
        
        // Vertical grid lines
        for (let i = 0; i <= 10; i++) {
            const x = this.chartArea.x + (this.chartArea.width / 10) * i;
            this.ctx.beginPath();
            this.ctx.moveTo(x, this.chartArea.y);
            this.ctx.lineTo(x, this.chartArea.y + this.chartArea.height);
            this.ctx.stroke();
        }
        
        // Horizontal grid lines
        for (let i = 0; i <= 10; i++) {
            const y = this.chartArea.y + (this.chartArea.height / 10) * i;
            this.ctx.beginPath();
            this.ctx.moveTo(this.chartArea.x, y);
            this.ctx.lineTo(this.chartArea.x + this.chartArea.width, y);
            this.ctx.stroke();
        }
        
        this.ctx.setLineDash([]);
    }

    drawAxes() {
        this.ctx.strokeStyle = this.colors.text;
        this.ctx.lineWidth = 2;
        
        // X-axis
        this.ctx.beginPath();
        this.ctx.moveTo(this.chartArea.x, this.chartArea.y + this.chartArea.height);
        this.ctx.lineTo(this.chartArea.x + this.chartArea.width, this.chartArea.y + this.chartArea.height);
        this.ctx.stroke();
        
        // Y-axis
        this.ctx.beginPath();
        this.ctx.moveTo(this.chartArea.x, this.chartArea.y);
        this.ctx.lineTo(this.chartArea.x, this.chartArea.y + this.chartArea.height);
        this.ctx.stroke();
    }

    drawData() {
        if (!this.data.datasets || this.data.datasets.length === 0) return;
        
        switch (this.type) {
            case 'line':
                this.drawLineChart();
                break;
            case 'bar':
                this.drawBarChart();
                break;
            case 'scatter':
                this.drawScatterChart();
                break;
            case 'heatmap':
                this.drawHeatmap();
                break;
        }
    }

    drawLineChart() {
        this.data.datasets.forEach((dataset, index) => {
            if (!dataset.data || dataset.data.length === 0) return;
            
            this.ctx.strokeStyle = dataset.color || this.colors.primary;
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            
            const xRange = this.getDataRange(dataset.data, 'x');
            const yRange = this.getDataRange(dataset.data, 'y');
            
            dataset.data.forEach((point, pointIndex) => {
                const x = this.chartArea.x + (point.x - xRange.min) / (xRange.max - xRange.min) * this.chartArea.width;
                const y = this.chartArea.y + this.chartArea.height - (point.y - yRange.min) / (yRange.max - yRange.min) * this.chartArea.height;
                
                if (pointIndex === 0) {
                    this.ctx.moveTo(x, y);
                } else {
                    this.ctx.lineTo(x, y);
                }
            });
            
            this.ctx.stroke();
        });
    }

    drawBarChart() {
        this.data.datasets.forEach((dataset, datasetIndex) => {
            if (!dataset.data || dataset.data.length === 0) return;
            
            this.ctx.fillStyle = dataset.color || this.colors.primary;
            
            const barWidth = this.chartArea.width / dataset.data.length / this.data.datasets.length;
            const yRange = this.getDataRange(dataset.data, 'y');
            
            dataset.data.forEach((point, pointIndex) => {
                const x = this.chartArea.x + pointIndex * (this.chartArea.width / dataset.data.length) + datasetIndex * barWidth;
                const height = (point.y - yRange.min) / (yRange.max - yRange.min) * this.chartArea.height;
                const y = this.chartArea.y + this.chartArea.height - height;
                
                this.ctx.fillRect(x, y, barWidth * 0.8, height);
            });
        });
    }

    drawScatterChart() {
        this.data.datasets.forEach(dataset => {
            if (!dataset.data || dataset.data.length === 0) return;
            
            this.ctx.fillStyle = dataset.color || this.colors.primary;
            
            const xRange = this.getDataRange(dataset.data, 'x');
            const yRange = this.getDataRange(dataset.data, 'y');
            
            dataset.data.forEach(point => {
                const x = this.chartArea.x + (point.x - xRange.min) / (xRange.max - xRange.min) * this.chartArea.width;
                const y = this.chartArea.y + this.chartArea.height - (point.y - yRange.min) / (yRange.max - yRange.min) * this.chartArea.height;
                
                this.ctx.beginPath();
                this.ctx.arc(x, y, 3, 0, Math.PI * 2);
                this.ctx.fill();
            });
        });
    }

    drawHeatmap() {
        if (!this.data || !Array.isArray(this.data)) return;
        
        const xValues = [...new Set(this.data.map(d => d.x))].sort((a, b) => a - b);
        const yValues = [...new Set(this.data.map(d => d.y))].sort((a, b) => a - b);
        
        const cellWidth = this.chartArea.width / xValues.length;
        const cellHeight = this.chartArea.height / yValues.length;
        
        this.data.forEach(point => {
            const xIndex = xValues.indexOf(point.x);
            const yIndex = yValues.indexOf(point.y);
            
            const x = this.chartArea.x + xIndex * cellWidth;
            const y = this.chartArea.y + yIndex * cellHeight;
            
            const intensity = Math.max(0, Math.min(1, point.value));
            const color = this.interpolateColor(this.colors.accent, this.colors.primary, intensity);
            
            this.ctx.fillStyle = color;
            this.ctx.fillRect(x, y, cellWidth, cellHeight);
        });
    }

    drawTitle() {
        if (!this.options.title) return;
        
        this.ctx.fillStyle = this.colors.text;
        this.ctx.font = 'bold 16px Orbitron';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(this.options.title, this.canvas.width / 2, 25);
    }

    drawLegend() {
        if (!this.data.datasets || this.data.datasets.length <= 1) return;
        
        const legendY = this.canvas.height - 20;
        let legendX = this.chartArea.x;
        
        this.ctx.font = '12px Orbitron';
        this.ctx.textAlign = 'left';
        
        this.data.datasets.forEach(dataset => {
            // Draw color box
            this.ctx.fillStyle = dataset.color || this.colors.primary;
            this.ctx.fillRect(legendX, legendY - 10, 15, 10);
            
            // Draw label
            this.ctx.fillStyle = this.colors.text;
            this.ctx.fillText(dataset.label || 'Dataset', legendX + 20, legendY - 2);
            
            legendX += this.ctx.measureText(dataset.label || 'Dataset').width + 50;
        });
    }

    getDataRange(data, axis) {
        const values = data.map(point => point[axis]).filter(val => val !== undefined && val !== null);
        return {
            min: Math.min(...values),
            max: Math.max(...values)
        };
    }

    interpolateColor(color1, color2, factor) {
        // Simple color interpolation (assumes hex colors)
        const c1 = this.hexToRgb(color1);
        const c2 = this.hexToRgb(color2);
        
        const r = Math.round(c1.r + (c2.r - c1.r) * factor);
        const g = Math.round(c1.g + (c2.g - c1.g) * factor);
        const b = Math.round(c1.b + (c2.b - c1.b) * factor);
        
        return `rgb(${r}, ${g}, ${b})`;
    }

    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : { r: 0, g: 0, b: 0 };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { PerformanceAnalytics, Chart };
}