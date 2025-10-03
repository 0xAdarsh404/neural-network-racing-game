/**
 * Neural Network Racing Game - Multi-AI Competition System
 * Advanced competition system with population management, evolution tracking, and tournament modes
 */

class CompetitionSystem {
    constructor(config = {}) {
        this.config = {
            populationSize: config.populationSize || 50,
            elitePercentage: config.elitePercentage || 0.2,
            mutationRate: config.mutationRate || 0.1,
            crossoverRate: config.crossoverRate || 0.8,
            maxGenerations: config.maxGenerations || 1000,
            fitnessThreshold: config.fitnessThreshold || 1000,
            tournamentSize: config.tournamentSize || 5,
            speciesThreshold: config.speciesThreshold || 3.0,
            stagnationThreshold: config.stagnationThreshold || 15,
            adaptiveMutation: config.adaptiveMutation || true,
            competitionModes: config.competitionModes || ['evolution', 'tournament', 'championship'],
            ...config
        };
        
        // Competition state
        this.currentGeneration = 0;
        this.currentMode = 'evolution';
        this.isRunning = false;
        this.isPaused = false;
        
        // Population management
        this.population = [];
        this.species = [];
        this.champions = [];
        this.hallOfFame = [];
        
        // Evolution tracking
        this.evolutionHistory = [];
        this.fitnessHistory = [];
        this.diversityHistory = [];
        this.performanceMetrics = {
            bestFitness: 0,
            averageFitness: 0,
            worstFitness: 0,
            fitnessStdDev: 0,
            improvementRate: 0,
            stagnationCount: 0,
            speciesCount: 0,
            extinctionEvents: 0
        };
        
        // Tournament system
        this.tournaments = [];
        this.currentTournament = null;
        this.tournamentHistory = [];
        
        // Championship system
        this.championships = [];
        this.currentChampionship = null;
        this.seasonStats = {};
        
        // Event system
        this.eventListeners = new Map();
        
        // Statistics
        this.statistics = {
            totalGenerations: 0,
            totalCompetitions: 0,
            totalEvolutions: 0,
            averageGenerationTime: 0,
            bestOverallFitness: 0,
            mostSuccessfulSpecies: null,
            longestStagnation: 0,
            fastestImprovement: 0
        };
        
        this.initializeCompetition();
    }

    initializeCompetition() {
        this.setupEventListeners();
        this.initializePopulation();
    }

    setupEventListeners() {
        this.on('generationComplete', (data) => this.onGenerationComplete(data));
        this.on('speciesEvolved', (data) => this.onSpeciesEvolved(data));
        this.on('championFound', (data) => this.onChampionFound(data));
        this.on('extinctionEvent', (data) => this.onExtinctionEvent(data));
        this.on('tournamentComplete', (data) => this.onTournamentComplete(data));
    }

    // Population Management
    initializePopulation() {
        this.population = [];
        
        for (let i = 0; i < this.config.populationSize; i++) {
            const car = this.createRandomCar(i);
            this.population.push(car);
        }
        
        this.speciate();
        this.emit('populationInitialized', {
            size: this.population.length,
            species: this.species.length
        });
    }

    createRandomCar(id) {
        // Create a car with random neural network
        const networkConfig = {
            inputSize: 8, // Sensor inputs + speed/angle
            hiddenLayers: [16, 12, 8],
            outputSize: 4, // Forward, backward, left, right
            activationFunction: 'tanh'
        };
        
        const car = new Car({
            id: id,
            x: 100,
            y: 100,
            brain: new NeuralNetwork(networkConfig),
            generation: this.currentGeneration,
            species: null,
            fitness: 0,
            age: 0,
            parents: null,
            mutations: 0,
            crossovers: 0
        });
        
        return car;
    }

    // Evolution System
    evolvePopulation() {
        if (!this.isRunning) return;
        
        const startTime = Date.now();
        
        // Calculate fitness for all cars
        this.calculatePopulationFitness();
        
        // Update performance metrics
        this.updatePerformanceMetrics();
        
        // Check for stagnation
        this.checkStagnation();
        
        // Speciate population
        this.speciate();
        
        // Evolve each species
        this.evolveSpecies();
        
        // Create new generation
        const newPopulation = this.createNewGeneration();
        
        // Replace old population
        this.population = newPopulation;
        this.currentGeneration++;
        
        // Update statistics
        this.updateStatistics(Date.now() - startTime);
        
        // Record evolution history
        this.recordEvolution();
        
        this.emit('generationComplete', {
            generation: this.currentGeneration,
            population: this.population,
            species: this.species,
            metrics: this.performanceMetrics
        });
    }

    calculatePopulationFitness() {
        this.population.forEach(car => {
            car.fitness = this.calculateCarFitness(car);
        });
        
        // Sort by fitness (descending)
        this.population.sort((a, b) => b.fitness - a.fitness);
    }

    calculateCarFitness(car) {
        let fitness = 0;
        
        // Distance traveled
        fitness += car.distanceTraveled * 10;
        
        // Checkpoints reached
        fitness += car.checkpointsReached * 100;
        
        // Speed bonus
        fitness += car.averageSpeed * 5;
        
        // Survival time
        fitness += car.survivalTime * 2;
        
        // Penalty for collisions
        fitness -= car.collisionCount * 50;
        
        // Bonus for track completion
        if (car.trackCompleted) {
            fitness += 1000;
            fitness += (10000 / car.completionTime); // Time bonus
        }
        
        // Smooth driving bonus
        fitness += this.calculateSmoothDrivingBonus(car);
        
        // Efficiency bonus
        fitness += this.calculateEfficiencyBonus(car);
        
        return Math.max(0, fitness);
    }

    calculateSmoothDrivingBonus(car) {
        if (!car.movementHistory || car.movementHistory.length < 10) return 0;
        
        let smoothness = 0;
        const history = car.movementHistory;
        
        for (let i = 1; i < history.length; i++) {
            const angleChange = Math.abs(history[i].angle - history[i-1].angle);
            const speedChange = Math.abs(history[i].speed - history[i-1].speed);
            
            smoothness += Math.max(0, 10 - angleChange - speedChange);
        }
        
        return smoothness / history.length;
    }

    calculateEfficiencyBonus(car) {
        if (car.distanceTraveled === 0) return 0;
        
        const efficiency = car.distanceTraveled / (car.totalInputChanges + 1);
        return efficiency * 10;
    }

    // Speciation System
    speciate() {
        this.species = [];
        
        this.population.forEach(car => {
            let assigned = false;
            
            // Try to assign to existing species
            for (let species of this.species) {
                if (this.isCompatible(car, species.representative)) {
                    species.members.push(car);
                    car.species = species.id;
                    assigned = true;
                    break;
                }
            }
            
            // Create new species if not compatible
            if (!assigned) {
                const newSpecies = {
                    id: this.species.length,
                    representative: car,
                    members: [car],
                    age: 0,
                    bestFitness: car.fitness,
                    averageFitness: car.fitness,
                    stagnationCount: 0,
                    extinctionRisk: false
                };
                
                this.species.push(newSpecies);
                car.species = newSpecies.id;
            }
        });
        
        // Update species statistics
        this.updateSpeciesStatistics();
        
        // Remove empty species
        this.species = this.species.filter(species => species.members.length > 0);
    }

    isCompatible(car1, car2) {
        if (!car1.brain || !car2.brain) return false;
        
        const distance = this.calculateGeneticDistance(car1.brain, car2.brain);
        return distance < this.config.speciesThreshold;
    }

    calculateGeneticDistance(network1, network2) {
        let distance = 0;
        
        // Compare network structures
        if (network1.layers.length !== network2.layers.length) {
            distance += 2.0;
        }
        
        // Compare weights
        let weightDifferences = 0;
        let totalWeights = 0;
        
        for (let i = 0; i < Math.min(network1.layers.length, network2.layers.length); i++) {
            const layer1 = network1.layers[i];
            const layer2 = network2.layers[i];
            
            if (layer1.weights && layer2.weights) {
                for (let j = 0; j < Math.min(layer1.weights.length, layer2.weights.length); j++) {
                    for (let k = 0; k < Math.min(layer1.weights[j].length, layer2.weights[j].length); k++) {
                        weightDifferences += Math.abs(layer1.weights[j][k] - layer2.weights[j][k]);
                        totalWeights++;
                    }
                }
            }
        }
        
        if (totalWeights > 0) {
            distance += weightDifferences / totalWeights;
        }
        
        return distance;
    }

    updateSpeciesStatistics() {
        this.species.forEach(species => {
            species.age++;
            
            // Calculate average fitness
            const totalFitness = species.members.reduce((sum, car) => sum + car.fitness, 0);
            const newAverageFitness = totalFitness / species.members.length;
            
            // Check for improvement
            if (newAverageFitness > species.averageFitness) {
                species.stagnationCount = 0;
                species.bestFitness = Math.max(species.bestFitness, Math.max(...species.members.map(c => c.fitness)));
            } else {
                species.stagnationCount++;
            }
            
            species.averageFitness = newAverageFitness;
            
            // Mark for extinction if stagnant too long
            species.extinctionRisk = species.stagnationCount > this.config.stagnationThreshold;
        });
    }

    evolveSpecies() {
        this.species.forEach(species => {
            if (species.extinctionRisk && species.members.length > 1) {
                // Remove half of the worst performers
                species.members.sort((a, b) => b.fitness - a.fitness);
                species.members = species.members.slice(0, Math.ceil(species.members.length / 2));
                
                this.emit('extinctionEvent', {
                    species: species.id,
                    survivorCount: species.members.length
                });
            }
        });
    }

    createNewGeneration() {
        const newPopulation = [];
        const totalFitness = this.population.reduce((sum, car) => sum + car.fitness, 0);
        
        // Keep elite individuals
        const eliteCount = Math.floor(this.config.populationSize * this.config.elitePercentage);
        const elite = this.population.slice(0, eliteCount);
        
        elite.forEach(car => {
            const newCar = this.cloneCar(car);
            newCar.generation = this.currentGeneration + 1;
            newCar.age = car.age + 1;
            newPopulation.push(newCar);
        });
        
        // Fill remaining population through reproduction
        while (newPopulation.length < this.config.populationSize) {
            const parent1 = this.selectParent(totalFitness);
            const parent2 = this.selectParent(totalFitness);
            
            let offspring;
            if (Math.random() < this.config.crossoverRate && parent1 !== parent2) {
                offspring = this.crossover(parent1, parent2);
            } else {
                offspring = this.cloneCar(parent1);
            }
            
            // Apply mutation
            if (Math.random() < this.getMutationRate()) {
                this.mutate(offspring);
                offspring.mutations++;
            }
            
            offspring.generation = this.currentGeneration + 1;
            offspring.age = 0;
            offspring.parents = [parent1.id, parent2.id];
            
            newPopulation.push(offspring);
        }
        
        return newPopulation;
    }

    selectParent(totalFitness) {
        if (this.config.tournamentSize > 1) {
            return this.tournamentSelection();
        } else {
            return this.rouletteWheelSelection(totalFitness);
        }
    }

    tournamentSelection() {
        const tournament = [];
        
        for (let i = 0; i < this.config.tournamentSize; i++) {
            const randomIndex = Math.floor(Math.random() * this.population.length);
            tournament.push(this.population[randomIndex]);
        }
        
        tournament.sort((a, b) => b.fitness - a.fitness);
        return tournament[0];
    }

    rouletteWheelSelection(totalFitness) {
        if (totalFitness === 0) {
            return this.population[Math.floor(Math.random() * this.population.length)];
        }
        
        const randomValue = Math.random() * totalFitness;
        let currentSum = 0;
        
        for (let car of this.population) {
            currentSum += car.fitness;
            if (currentSum >= randomValue) {
                return car;
            }
        }
        
        return this.population[this.population.length - 1];
    }

    crossover(parent1, parent2) {
        const offspring = this.cloneCar(parent1);
        
        if (parent1.brain && parent2.brain) {
            offspring.brain = parent1.brain.crossover(parent2.brain);
            offspring.crossovers++;
        }
        
        return offspring;
    }

    mutate(car) {
        if (car.brain) {
            const mutationStrength = this.getMutationStrength();
            car.brain.mutate(this.getMutationRate(), mutationStrength);
        }
    }

    getMutationRate() {
        if (!this.config.adaptiveMutation) {
            return this.config.mutationRate;
        }
        
        // Adaptive mutation based on stagnation
        const stagnationFactor = Math.min(2.0, 1.0 + (this.performanceMetrics.stagnationCount / 10));
        return Math.min(0.5, this.config.mutationRate * stagnationFactor);
    }

    getMutationStrength() {
        // Adaptive mutation strength based on diversity
        const diversityFactor = Math.max(0.1, 1.0 - (this.performanceMetrics.speciesCount / 10));
        return 0.1 * diversityFactor;
    }

    cloneCar(car) {
        const newCar = new Car({
            id: this.generateCarId(),
            x: car.x,
            y: car.y,
            brain: car.brain ? car.brain.copy() : null,
            generation: car.generation,
            species: car.species,
            fitness: 0,
            age: 0,
            parents: car.parents,
            mutations: car.mutations,
            crossovers: car.crossovers
        });
        
        return newCar;
    }

    generateCarId() {
        return `car_${this.currentGeneration}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    // Tournament System
    startTournament(config = {}) {
        const tournament = {
            id: this.generateTournamentId(),
            name: config.name || `Tournament ${this.tournaments.length + 1}`,
            type: config.type || 'elimination', // 'elimination', 'round_robin', 'swiss'
            participants: config.participants || this.getTopPerformers(16),
            rounds: [],
            currentRound: 0,
            winner: null,
            status: 'active',
            startTime: Date.now(),
            endTime: null,
            prizes: config.prizes || { first: 1000, second: 500, third: 250 }
        };
        
        this.tournaments.push(tournament);
        this.currentTournament = tournament;
        
        this.initializeTournamentRounds(tournament);
        
        this.emit('tournamentStarted', tournament);
        
        return tournament;
    }

    initializeTournamentRounds(tournament) {
        switch (tournament.type) {
            case 'elimination':
                this.initializeEliminationRounds(tournament);
                break;
            case 'round_robin':
                this.initializeRoundRobinRounds(tournament);
                break;
            case 'swiss':
                this.initializeSwissRounds(tournament);
                break;
        }
    }

    initializeEliminationRounds(tournament) {
        let participants = [...tournament.participants];
        let roundNumber = 1;
        
        while (participants.length > 1) {
            const matches = [];
            
            for (let i = 0; i < participants.length; i += 2) {
                if (i + 1 < participants.length) {
                    matches.push({
                        id: `match_${roundNumber}_${i/2}`,
                        participant1: participants[i],
                        participant2: participants[i + 1],
                        winner: null,
                        scores: null,
                        status: 'pending'
                    });
                } else {
                    // Bye round
                    matches.push({
                        id: `match_${roundNumber}_bye`,
                        participant1: participants[i],
                        participant2: null,
                        winner: participants[i],
                        scores: null,
                        status: 'completed'
                    });
                }
            }
            
            tournament.rounds.push({
                number: roundNumber,
                name: this.getRoundName(roundNumber, participants.length),
                matches: matches,
                status: 'pending'
            });
            
            participants = Math.ceil(participants.length / 2);
            roundNumber++;
        }
    }

    getRoundName(roundNumber, participantCount) {
        if (participantCount <= 2) return 'Final';
        if (participantCount <= 4) return 'Semi-Final';
        if (participantCount <= 8) return 'Quarter-Final';
        return `Round ${roundNumber}`;
    }

    // Championship System
    startChampionship(config = {}) {
        const championship = {
            id: this.generateChampionshipId(),
            name: config.name || `Championship ${this.championships.length + 1}`,
            season: config.season || new Date().getFullYear(),
            tracks: config.tracks || this.generateChampionshipTracks(8),
            participants: config.participants || this.getTopPerformers(20),
            races: [],
            standings: [],
            currentRace: 0,
            status: 'active',
            startTime: Date.now(),
            endTime: null,
            pointsSystem: config.pointsSystem || [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]
        };
        
        this.championships.push(championship);
        this.currentChampionship = championship;
        
        this.initializeChampionshipStandings(championship);
        
        this.emit('championshipStarted', championship);
        
        return championship;
    }

    initializeChampionshipStandings(championship) {
        championship.standings = championship.participants.map(car => ({
            carId: car.id,
            car: car,
            points: 0,
            wins: 0,
            podiums: 0,
            races: 0,
            bestFinish: null,
            averageFinish: 0
        }));
    }

    // Performance Metrics
    updatePerformanceMetrics() {
        const fitnesses = this.population.map(car => car.fitness);
        
        this.performanceMetrics.bestFitness = Math.max(...fitnesses);
        this.performanceMetrics.averageFitness = fitnesses.reduce((sum, f) => sum + f, 0) / fitnesses.length;
        this.performanceMetrics.worstFitness = Math.min(...fitnesses);
        
        // Calculate standard deviation
        const variance = fitnesses.reduce((sum, f) => sum + Math.pow(f - this.performanceMetrics.averageFitness, 2), 0) / fitnesses.length;
        this.performanceMetrics.fitnessStdDev = Math.sqrt(variance);
        
        // Calculate improvement rate
        if (this.fitnessHistory.length > 1) {
            const previousBest = this.fitnessHistory[this.fitnessHistory.length - 2].bestFitness;
            this.performanceMetrics.improvementRate = this.performanceMetrics.bestFitness - previousBest;
        }
        
        this.performanceMetrics.speciesCount = this.species.length;
        
        // Update best overall fitness
        if (this.performanceMetrics.bestFitness > this.statistics.bestOverallFitness) {
            this.statistics.bestOverallFitness = this.performanceMetrics.bestFitness;
            
            // Add to hall of fame
            const champion = this.population.find(car => car.fitness === this.performanceMetrics.bestFitness);
            if (champion) {
                this.addToHallOfFame(champion);
            }
        }
    }

    checkStagnation() {
        if (this.fitnessHistory.length > 0) {
            const lastBest = this.fitnessHistory[this.fitnessHistory.length - 1].bestFitness;
            if (this.performanceMetrics.bestFitness <= lastBest) {
                this.performanceMetrics.stagnationCount++;
            } else {
                this.performanceMetrics.stagnationCount = 0;
            }
        }
    }

    // Utility Methods
    getTopPerformers(count) {
        return this.population
            .sort((a, b) => b.fitness - a.fitness)
            .slice(0, count);
    }

    addToHallOfFame(car) {
        const hallOfFameEntry = {
            car: this.cloneCar(car),
            generation: this.currentGeneration,
            fitness: car.fitness,
            timestamp: Date.now(),
            achievements: this.getCarAchievements(car)
        };
        
        this.hallOfFame.push(hallOfFameEntry);
        
        // Keep only top 10 in hall of fame
        this.hallOfFame.sort((a, b) => b.fitness - a.fitness);
        this.hallOfFame = this.hallOfFame.slice(0, 10);
        
        this.emit('championFound', hallOfFameEntry);
    }

    getCarAchievements(car) {
        const achievements = [];
        
        if (car.trackCompleted) achievements.push('Track Completed');
        if (car.fitness > 1000) achievements.push('High Performer');
        if (car.collisionCount === 0) achievements.push('Perfect Driver');
        if (car.averageSpeed > 50) achievements.push('Speed Demon');
        if (car.checkpointsReached >= 10) achievements.push('Checkpoint Master');
        
        return achievements;
    }

    recordEvolution() {
        const evolutionRecord = {
            generation: this.currentGeneration,
            timestamp: Date.now(),
            metrics: { ...this.performanceMetrics },
            populationSize: this.population.length,
            speciesCount: this.species.length,
            diversityIndex: this.calculateDiversityIndex(),
            champion: this.population[0] // Best performer
        };
        
        this.evolutionHistory.push(evolutionRecord);
        this.fitnessHistory.push({
            generation: this.currentGeneration,
            bestFitness: this.performanceMetrics.bestFitness,
            averageFitness: this.performanceMetrics.averageFitness,
            worstFitness: this.performanceMetrics.worstFitness
        });
        
        // Trim history to prevent memory issues
        if (this.evolutionHistory.length > 1000) {
            this.evolutionHistory = this.evolutionHistory.slice(-1000);
        }
        if (this.fitnessHistory.length > 1000) {
            this.fitnessHistory = this.fitnessHistory.slice(-1000);
        }
    }

    calculateDiversityIndex() {
        if (this.species.length <= 1) return 0;
        
        let diversitySum = 0;
        const totalPopulation = this.population.length;
        
        this.species.forEach(species => {
            const proportion = species.members.length / totalPopulation;
            if (proportion > 0) {
                diversitySum -= proportion * Math.log2(proportion);
            }
        });
        
        return diversitySum;
    }

    updateStatistics(generationTime) {
        this.statistics.totalGenerations++;
        this.statistics.averageGenerationTime = 
            (this.statistics.averageGenerationTime * (this.statistics.totalGenerations - 1) + generationTime) / 
            this.statistics.totalGenerations;
        
        if (this.performanceMetrics.stagnationCount > this.statistics.longestStagnation) {
            this.statistics.longestStagnation = this.performanceMetrics.stagnationCount;
        }
        
        if (this.performanceMetrics.improvementRate > this.statistics.fastestImprovement) {
            this.statistics.fastestImprovement = this.performanceMetrics.improvementRate;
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

    // Control Methods
    start() {
        this.isRunning = true;
        this.isPaused = false;
        this.emit('competitionStarted', { mode: this.currentMode });
    }

    pause() {
        this.isPaused = true;
        this.emit('competitionPaused', { generation: this.currentGeneration });
    }

    resume() {
        this.isPaused = false;
        this.emit('competitionResumed', { generation: this.currentGeneration });
    }

    stop() {
        this.isRunning = false;
        this.isPaused = false;
        this.emit('competitionStopped', { 
            generation: this.currentGeneration,
            statistics: this.statistics 
        });
    }

    reset() {
        this.currentGeneration = 0;
        this.population = [];
        this.species = [];
        this.evolutionHistory = [];
        this.fitnessHistory = [];
        this.performanceMetrics.stagnationCount = 0;
        
        this.initializePopulation();
        this.emit('competitionReset', {});
    }

    // Getter Methods
    getCurrentState() {
        return {
            generation: this.currentGeneration,
            mode: this.currentMode,
            isRunning: this.isRunning,
            isPaused: this.isPaused,
            population: this.population,
            species: this.species,
            metrics: this.performanceMetrics,
            statistics: this.statistics
        };
    }

    getLeaderboard(count = 10) {
        return this.population
            .sort((a, b) => b.fitness - a.fitness)
            .slice(0, count)
            .map((car, index) => ({
                rank: index + 1,
                car: car,
                fitness: car.fitness,
                generation: car.generation,
                species: car.species,
                achievements: this.getCarAchievements(car)
            }));
    }

    getEvolutionSummary() {
        return {
            totalGenerations: this.statistics.totalGenerations,
            bestFitness: this.statistics.bestOverallFitness,
            averageGenerationTime: this.statistics.averageGenerationTime,
            currentDiversity: this.calculateDiversityIndex(),
            stagnationCount: this.performanceMetrics.stagnationCount,
            speciesCount: this.performanceMetrics.speciesCount,
            hallOfFame: this.hallOfFame,
            recentProgress: this.fitnessHistory.slice(-10)
        };
    }

    // ID Generators
    generateTournamentId() {
        return `tournament_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    generateChampionshipId() {
        return `championship_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    generateChampionshipTracks(count) {
        const tracks = [];
        for (let i = 0; i < count; i++) {
            tracks.push({
                id: `track_${i}`,
                name: `Track ${i + 1}`,
                difficulty: Math.random(),
                type: ['circuit', 'oval', 'sprint'][Math.floor(Math.random() * 3)]
            });
        }
        return tracks;
    }

    // Event Handlers
    onGenerationComplete(data) {
        // Handle generation completion
    }

    onSpeciesEvolved(data) {
        // Handle species evolution
    }

    onChampionFound(data) {
        // Handle new champion
    }

    onExtinctionEvent(data) {
        this.statistics.extinctionEvents++;
    }

    onTournamentComplete(data) {
        this.statistics.totalCompetitions++;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CompetitionSystem;
}