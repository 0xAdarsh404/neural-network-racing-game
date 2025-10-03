/**
 * Neural Network Racing Game - Neural Network Implementation
 * Advanced neural network with genetic algorithm for self-learning AI cars
 */

class NeuralNetwork {
    constructor(inputSize = 5, hiddenSizes = [6, 4], outputSize = 4) {
        this.inputSize = inputSize;
        this.hiddenSizes = hiddenSizes;
        this.outputSize = outputSize;
        this.layers = [];
        this.fitness = 0;
        this.generation = 0;
        this.id = Math.random().toString(36).substr(2, 9);
        
        // Initialize network architecture
        this.initializeNetwork();
        
        // Performance tracking
        this.performance = {
            distance: 0,
            speed: 0,
            collisions: 0,
            timeAlive: 0,
            checkpoints: 0,
            efficiency: 0
        };
    }

    initializeNetwork() {
        const layerSizes = [this.inputSize, ...this.hiddenSizes, this.outputSize];
        
        for (let i = 0; i < layerSizes.length - 1; i++) {
            const layer = {
                weights: this.createMatrix(layerSizes[i + 1], layerSizes[i]),
                biases: this.createArray(layerSizes[i + 1]),
                activations: this.createArray(layerSizes[i + 1]),
                inputs: this.createArray(layerSizes[i])
            };
            
            // Xavier/Glorot initialization for better convergence
            this.initializeWeights(layer.weights, layerSizes[i], layerSizes[i + 1]);
            this.initializeBiases(layer.biases);
            
            this.layers.push(layer);
        }
    }

    createMatrix(rows, cols) {
        const matrix = [];
        for (let i = 0; i < rows; i++) {
            matrix[i] = new Array(cols);
        }
        return matrix;
    }

    createArray(size) {
        return new Array(size).fill(0);
    }

    initializeWeights(weights, inputSize, outputSize) {
        const limit = Math.sqrt(6 / (inputSize + outputSize)); // Xavier initialization
        
        for (let i = 0; i < weights.length; i++) {
            for (let j = 0; j < weights[i].length; j++) {
                weights[i][j] = (Math.random() * 2 - 1) * limit;
            }
        }
    }

    initializeBiases(biases) {
        for (let i = 0; i < biases.length; i++) {
            biases[i] = (Math.random() * 2 - 1) * 0.1;
        }
    }

    // Forward propagation with multiple activation functions
    predict(inputs) {
        if (inputs.length !== this.inputSize) {
            throw new Error(`Input size mismatch. Expected ${this.inputSize}, got ${inputs.length}`);
        }

        let currentInputs = [...inputs];
        
        for (let layerIndex = 0; layerIndex < this.layers.length; layerIndex++) {
            const layer = this.layers[layerIndex];
            layer.inputs = [...currentInputs];
            
            // Matrix multiplication: weights * inputs + biases
            for (let i = 0; i < layer.weights.length; i++) {
                let sum = layer.biases[i];
                for (let j = 0; j < layer.weights[i].length; j++) {
                    sum += layer.weights[i][j] * currentInputs[j];
                }
                
                // Apply activation function based on layer
                if (layerIndex === this.layers.length - 1) {
                    // Output layer: use tanh for control outputs
                    layer.activations[i] = this.tanh(sum);
                } else {
                    // Hidden layers: use ReLU for better gradient flow
                    layer.activations[i] = this.relu(sum);
                }
            }
            
            currentInputs = [...layer.activations];
        }
        
        return currentInputs;
    }

    // Activation functions
    sigmoid(x) {
        return 1 / (1 + Math.exp(-Math.max(-500, Math.min(500, x))));
    }

    tanh(x) {
        return Math.tanh(Math.max(-500, Math.min(500, x)));
    }

    relu(x) {
        return Math.max(0, x);
    }

    leakyRelu(x, alpha = 0.01) {
        return x > 0 ? x : alpha * x;
    }

    // Genetic Algorithm Methods
    mutate(mutationRate = 0.1, mutationStrength = 0.2) {
        for (let layer of this.layers) {
            // Mutate weights
            for (let i = 0; i < layer.weights.length; i++) {
                for (let j = 0; j < layer.weights[i].length; j++) {
                    if (Math.random() < mutationRate) {
                        // Add Gaussian noise
                        const noise = this.gaussianRandom() * mutationStrength;
                        layer.weights[i][j] += noise;
                        
                        // Clamp weights to prevent explosion
                        layer.weights[i][j] = Math.max(-5, Math.min(5, layer.weights[i][j]));
                    }
                }
            }
            
            // Mutate biases
            for (let i = 0; i < layer.biases.length; i++) {
                if (Math.random() < mutationRate) {
                    const noise = this.gaussianRandom() * mutationStrength * 0.5;
                    layer.biases[i] += noise;
                    layer.biases[i] = Math.max(-2, Math.min(2, layer.biases[i]));
                }
            }
        }
    }

    crossover(partner, crossoverRate = 0.5) {
        const child = new NeuralNetwork(this.inputSize, this.hiddenSizes, this.outputSize);
        
        for (let layerIndex = 0; layerIndex < this.layers.length; layerIndex++) {
            const layer1 = this.layers[layerIndex];
            const layer2 = partner.layers[layerIndex];
            const childLayer = child.layers[layerIndex];
            
            // Crossover weights
            for (let i = 0; i < layer1.weights.length; i++) {
                for (let j = 0; j < layer1.weights[i].length; j++) {
                    if (Math.random() < crossoverRate) {
                        childLayer.weights[i][j] = layer1.weights[i][j];
                    } else {
                        childLayer.weights[i][j] = layer2.weights[i][j];
                    }
                }
            }
            
            // Crossover biases
            for (let i = 0; i < layer1.biases.length; i++) {
                if (Math.random() < crossoverRate) {
                    childLayer.biases[i] = layer1.biases[i];
                } else {
                    childLayer.biases[i] = layer2.biases[i];
                }
            }
        }
        
        child.generation = Math.max(this.generation, partner.generation) + 1;
        return child;
    }

    // Utility function for Gaussian random numbers
    gaussianRandom() {
        let u = 0, v = 0;
        while(u === 0) u = Math.random(); // Converting [0,1) to (0,1)
        while(v === 0) v = Math.random();
        return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    }

    // Fitness calculation with multiple factors
    calculateFitness() {
        const {distance, speed, collisions, timeAlive, checkpoints, efficiency} = this.performance;
        
        // Multi-objective fitness function
        let fitness = 0;
        
        // Distance traveled (primary objective)
        fitness += distance * 10;
        
        // Checkpoints reached (major bonus)
        fitness += checkpoints * 1000;
        
        // Time alive bonus (survival)
        fitness += timeAlive * 2;
        
        // Speed bonus (efficiency)
        fitness += speed * 5;
        
        // Collision penalty
        fitness -= collisions * 100;
        
        // Efficiency bonus (distance per time)
        if (timeAlive > 0) {
            fitness += (distance / timeAlive) * 50;
        }
        
        // Prevent negative fitness
        this.fitness = Math.max(0, fitness);
        return this.fitness;
    }

    // Deep copy for creating offspring
    copy() {
        const copy = new NeuralNetwork(this.inputSize, this.hiddenSizes, this.outputSize);
        
        for (let layerIndex = 0; layerIndex < this.layers.length; layerIndex++) {
            const originalLayer = this.layers[layerIndex];
            const copyLayer = copy.layers[layerIndex];
            
            // Copy weights
            for (let i = 0; i < originalLayer.weights.length; i++) {
                for (let j = 0; j < originalLayer.weights[i].length; j++) {
                    copyLayer.weights[i][j] = originalLayer.weights[i][j];
                }
            }
            
            // Copy biases
            for (let i = 0; i < originalLayer.biases.length; i++) {
                copyLayer.biases[i] = originalLayer.biases[i];
            }
        }
        
        copy.fitness = this.fitness;
        copy.generation = this.generation;
        copy.performance = {...this.performance};
        
        return copy;
    }

    // Serialize network for saving/loading
    serialize() {
        return {
            inputSize: this.inputSize,
            hiddenSizes: this.hiddenSizes,
            outputSize: this.outputSize,
            layers: this.layers.map(layer => ({
                weights: layer.weights,
                biases: layer.biases
            })),
            fitness: this.fitness,
            generation: this.generation,
            performance: this.performance,
            id: this.id
        };
    }

    // Load network from serialized data
    static deserialize(data) {
        const network = new NeuralNetwork(data.inputSize, data.hiddenSizes, data.outputSize);
        
        for (let i = 0; i < data.layers.length; i++) {
            network.layers[i].weights = data.layers[i].weights;
            network.layers[i].biases = data.layers[i].biases;
        }
        
        network.fitness = data.fitness || 0;
        network.generation = data.generation || 0;
        network.performance = data.performance || {};
        network.id = data.id || network.id;
        
        return network;
    }

    // Get network complexity metrics
    getComplexity() {
        let totalWeights = 0;
        let totalBiases = 0;
        
        for (let layer of this.layers) {
            totalWeights += layer.weights.length * layer.weights[0].length;
            totalBiases += layer.biases.length;
        }
        
        return {
            totalParameters: totalWeights + totalBiases,
            totalWeights,
            totalBiases,
            layers: this.layers.length,
            architecture: [this.inputSize, ...this.hiddenSizes, this.outputSize]
        };
    }

    // Get layer activations for visualization
    getLayerActivations() {
        return this.layers.map((layer, index) => ({
            layerIndex: index,
            activations: [...layer.activations],
            inputs: [...layer.inputs],
            size: layer.activations.length
        }));
    }

    // Get weight statistics for analysis
    getWeightStatistics() {
        const stats = [];
        
        for (let layerIndex = 0; layerIndex < this.layers.length; layerIndex++) {
            const layer = this.layers[layerIndex];
            const weights = layer.weights.flat();
            
            const mean = weights.reduce((sum, w) => sum + w, 0) / weights.length;
            const variance = weights.reduce((sum, w) => sum + Math.pow(w - mean, 2), 0) / weights.length;
            const stdDev = Math.sqrt(variance);
            const min = Math.min(...weights);
            const max = Math.max(...weights);
            
            stats.push({
                layer: layerIndex,
                mean: mean.toFixed(4),
                stdDev: stdDev.toFixed(4),
                min: min.toFixed(4),
                max: max.toFixed(4),
                count: weights.length
            });
        }
        
        return stats;
    }
}

// Population management for genetic algorithm
class Population {
    constructor(size = 50, networkConfig = {}) {
        this.size = size;
        this.networks = [];
        this.generation = 0;
        this.bestFitness = 0;
        this.averageFitness = 0;
        this.config = {
            mutationRate: 0.1,
            mutationStrength: 0.2,
            crossoverRate: 0.5,
            elitismRate: 0.1,
            ...networkConfig
        };
        
        this.statistics = {
            generationHistory: [],
            fitnessHistory: [],
            diversityHistory: []
        };
        
        this.initializePopulation();
    }

    initializePopulation() {
        this.networks = [];
        for (let i = 0; i < this.size; i++) {
            const network = new NeuralNetwork(
                this.config.inputSize || 5,
                this.config.hiddenSizes || [6, 4],
                this.config.outputSize || 4
            );
            network.generation = this.generation;
            this.networks.push(network);
        }
    }

    evolve() {
        // Calculate fitness for all networks
        this.calculatePopulationFitness();
        
        // Sort by fitness (descending)
        this.networks.sort((a, b) => b.fitness - a.fitness);
        
        // Update statistics
        this.updateStatistics();
        
        // Create next generation
        const newGeneration = [];
        const eliteCount = Math.floor(this.size * this.config.elitismRate);
        
        // Keep elite individuals
        for (let i = 0; i < eliteCount; i++) {
            newGeneration.push(this.networks[i].copy());
        }
        
        // Generate offspring through crossover and mutation
        while (newGeneration.length < this.size) {
            const parent1 = this.selectParent();
            const parent2 = this.selectParent();
            
            const child = parent1.crossover(parent2, this.config.crossoverRate);
            child.mutate(this.config.mutationRate, this.config.mutationStrength);
            child.generation = this.generation + 1;
            
            newGeneration.push(child);
        }
        
        this.networks = newGeneration;
        this.generation++;
        
        return this.getBestNetwork();
    }

    selectParent() {
        // Tournament selection
        const tournamentSize = 3;
        let best = this.networks[Math.floor(Math.random() * this.networks.length)];
        
        for (let i = 1; i < tournamentSize; i++) {
            const candidate = this.networks[Math.floor(Math.random() * this.networks.length)];
            if (candidate.fitness > best.fitness) {
                best = candidate;
            }
        }
        
        return best;
    }

    calculatePopulationFitness() {
        for (let network of this.networks) {
            network.calculateFitness();
        }
    }

    updateStatistics() {
        const fitnesses = this.networks.map(n => n.fitness);
        this.bestFitness = Math.max(...fitnesses);
        this.averageFitness = fitnesses.reduce((sum, f) => sum + f, 0) / fitnesses.length;
        
        // Calculate diversity (standard deviation of fitness)
        const variance = fitnesses.reduce((sum, f) => sum + Math.pow(f - this.averageFitness, 2), 0) / fitnesses.length;
        const diversity = Math.sqrt(variance);
        
        this.statistics.generationHistory.push(this.generation);
        this.statistics.fitnessHistory.push({
            best: this.bestFitness,
            average: this.averageFitness,
            worst: Math.min(...fitnesses)
        });
        this.statistics.diversityHistory.push(diversity);
        
        // Keep only last 100 generations for performance
        if (this.statistics.generationHistory.length > 100) {
            this.statistics.generationHistory.shift();
            this.statistics.fitnessHistory.shift();
            this.statistics.diversityHistory.shift();
        }
    }

    getBestNetwork() {
        return this.networks.reduce((best, current) => 
            current.fitness > best.fitness ? current : best
        );
    }

    getTopNetworks(count = 5) {
        return this.networks
            .sort((a, b) => b.fitness - a.fitness)
            .slice(0, count);
    }

    getStatistics() {
        return {
            generation: this.generation,
            populationSize: this.size,
            bestFitness: this.bestFitness,
            averageFitness: this.averageFitness,
            diversity: this.statistics.diversityHistory[this.statistics.diversityHistory.length - 1] || 0,
            history: this.statistics
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { NeuralNetwork, Population };
}