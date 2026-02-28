/**
 * ========== CPU SCHEDULING SIMULATOR ==========
 * A comprehensive web application to simulate and visualize
 * different CPU scheduling algorithms with detailed analytics
 * 
 * Algorithms Implemented:
 * - First Come First Serve (FCFS)
 * - Shortest Job First (SJF - Non Preemptive)
 * - Priority Scheduling (Non Preemptive)
 * - Round Robin
 */

// ========== DATA MANAGEMENT ==========

class Process {
    /**
     * Initialize a process object
     * @param {string} id - Process ID
     * @param {number} arrivalTime - Time when process arrives
     * @param {number} burstTime - CPU burst time required
     * @param {number} priority - Priority level (lower = higher priority)
     */
    constructor(id, arrivalTime, burstTime, priority = 0) {
        this.id = id;
        this.arrivalTime = parseInt(arrivalTime);
        this.burstTime = parseInt(burstTime);
        this.priority = parseInt(priority);
        this.completionTime = 0;
        this.turnaroundTime = 0;
        this.waitingTime = 0;
    }
}

class Scheduler {
    /**
     * Initialize scheduler with processes
     * @param {Array<Process>} processes - List of processes to schedule
     * @param {string} algorithm - Selected scheduling algorithm
     * @param {number} timeQuantum - Time quantum for Round Robin (optional)
     */
    constructor(processes, algorithm, timeQuantum = 0) {
        this.processes = JSON.parse(JSON.stringify(processes)); // Deep copy
        this.algorithm = algorithm;
        this.timeQuantum = timeQuantum;
        this.ganttChart = [];
        this.currentTime = 0;
    }

    /**
     * ========== ALGORITHM IMPLEMENTATIONS ==========
     */

    /**
     * First Come First Serve (FCFS) Algorithm
     * Process: Execute processes in order of arrival time
     * Time Complexity: O(n log n) for sorting
     */
    fcfs() {
        // Sort by arrival time
        this.processes.sort((a, b) => a.arrivalTime - b.arrivalTime);

        this.currentTime = 0;

        for (let process of this.processes) {
            // If process arrives after current time, CPU is idle
            if (process.arrivalTime > this.currentTime) {
                this.currentTime = process.arrivalTime;
            }

            // Calculate completion time
            this.currentTime += process.burstTime;
            process.completionTime = this.currentTime;

            // Calculate turnaround time (completion time - arrival time)
            process.turnaroundTime = process.completionTime - process.arrivalTime;

            // Calculate waiting time (turnaround time - burst time)
            process.waitingTime = process.turnaroundTime - process.burstTime;

            // Add to Gantt chart
            this.ganttChart.push({
                process: process.id,
                startTime: this.currentTime - process.burstTime,
                endTime: this.currentTime
            });
        }
    }

    /**
     * Shortest Job First (SJF - Non Preemptive) Algorithm
     * Process: Execute process with shortest burst time next
     * Criteria: Among arrived processes, select one with minimum burst time
     * Time Complexity: O(n²)
     */
    sjf() {
        // Sort by arrival time initially
        let sortedByArrival = this.processes.sort((a, b) => a.arrivalTime - b.arrivalTime);
        let remaining = [...sortedByArrival];
        let scheduled = [];

        this.currentTime = 0;

        while (remaining.length > 0) {
            // Get all processes that have arrived by current time
            let available = remaining.filter(p => p.arrivalTime <= this.currentTime);

            if (available.length === 0) {
                // No process available, move time to next arrival
                this.currentTime = remaining[0].arrivalTime;
                available = remaining.filter(p => p.arrivalTime <= this.currentTime);
            }

            // Select process with minimum burst time
            let selected = available.reduce((min, p) =>
                p.burstTime < min.burstTime ? p : min
            );

            // Execute selected process
            this.currentTime += selected.burstTime;
            selected.completionTime = this.currentTime;
            selected.turnaroundTime = selected.completionTime - selected.arrivalTime;
            selected.waitingTime = selected.turnaroundTime - selected.burstTime;

            // Add to Gantt chart
            this.ganttChart.push({
                process: selected.id,
                startTime: this.currentTime - selected.burstTime,
                endTime: this.currentTime
            });

            // Remove from remaining and add to scheduled
            remaining = remaining.filter(p => p !== selected);
            scheduled.push(selected);
        }

        this.processes = scheduled;
    }

    /**
     * Priority Scheduling (Non Preemptive) Algorithm
     * Process: Execute process with highest priority (lowest priority number)
     * Criteria: Among arrived processes, select one with minimum priority value
     * Time Complexity: O(n²)
     */
    priorityScheduling() {
        let sorted = this.processes.sort((a, b) => a.arrivalTime - b.arrivalTime);
        let remaining = [...sorted];
        let scheduled = [];

        this.currentTime = 0;

        while (remaining.length > 0) {
            // Get all processes that have arrived by current time
            let available = remaining.filter(p => p.arrivalTime <= this.currentTime);

            if (available.length === 0) {
                // No process available, move time to next arrival
                this.currentTime = remaining[0].arrivalTime;
                available = remaining.filter(p => p.arrivalTime <= this.currentTime);
            }

            // Select process with highest priority (lowest priority number)
            let selected = available.reduce((highest, p) =>
                p.priority < highest.priority ? p : highest
            );

            // Execute selected process
            this.currentTime += selected.burstTime;
            selected.completionTime = this.currentTime;
            selected.turnaroundTime = selected.completionTime - selected.arrivalTime;
            selected.waitingTime = selected.turnaroundTime - selected.burstTime;

            // Add to Gantt chart
            this.ganttChart.push({
                process: selected.id,
                startTime: this.currentTime - selected.burstTime,
                endTime: this.currentTime
            });

            // Remove from remaining and add to scheduled
            remaining = remaining.filter(p => p !== selected);
            scheduled.push(selected);
        }

        this.processes = scheduled;
    }

    /**
     * Round Robin (RR) Algorithm with Time Quantum
     * Process: Each process gets equal CPU time (time quantum)
     * If process needs more time, it goes to end of queue
     * Time Complexity: O(n) where n is sum of all burst times
     */
    roundRobin() {
        let queue = [...this.processes];
        let scheduled = {};
        
        // Initialize schedule tracking for each process
        queue.forEach(p => {
            scheduled[p.id] = {
                arrivalTime: p.arrivalTime,
                burstTime: p.burstTime,
                priority: p.priority,
                remainingTime: p.burstTime,
                completionTime: 0,
                hasCompleted: false
            };
        });

        this.currentTime = 0;
        let processQueue = [];

        // Initialize queue with processes that arrive at time 0
        queue.forEach(p => {
            if (p.arrivalTime === 0) {
                processQueue.push(p.id);
            }
        });

        while (processQueue.length > 0 || queue.some(p => !scheduled[p.id].hasCompleted)) {
            // Add newly arrived processes
            queue.forEach(p => {
                if (p.arrivalTime <= this.currentTime &&
                    !processQueue.includes(p.id) &&
                    !scheduled[p.id].hasCompleted) {
                    processQueue.push(p.id);
                }
            });

            if (processQueue.length === 0) {
                // No process in queue, move to next arrival time
                let nextArrival = queue.find(p =>
                    p.arrivalTime > this.currentTime &&
                    !scheduled[p.id].hasCompleted
                );
                if (nextArrival) {
                    this.currentTime = nextArrival.arrivalTime;
                    processQueue.push(nextArrival.id);
                }
                continue;
            }

            // Process the first process in queue
            let currentProcessId = processQueue.shift();
            let currentProcess = queue.find(p => p.id === currentProcessId);
            let startTime = this.currentTime;

            // Execute for time quantum or remaining burst time
            let executionTime = Math.min(this.timeQuantum, scheduled[currentProcessId].remainingTime);
            this.currentTime += executionTime;
            scheduled[currentProcessId].remainingTime -= executionTime;

            // Add to Gantt chart
            this.ganttChart.push({
                process: currentProcessId,
                startTime: startTime,
                endTime: this.currentTime
            });

            // If process not completed, add back to queue
            if (scheduled[currentProcessId].remainingTime > 0) {
                processQueue.push(currentProcessId);
            } else {
                // Process completed
                scheduled[currentProcessId].hasCompleted = true;
                scheduled[currentProcessId].completionTime = this.currentTime;
            }

            // Add newly arrived processes to queue
            queue.forEach(p => {
                if (p.arrivalTime <= this.currentTime &&
                    !processQueue.includes(p.id) &&
                    !scheduled[p.id].hasCompleted) {
                    processQueue.push(p.id);
                }
            });
        }

        // Update process objects with calculated times
        this.processes.forEach(p => {
            const sched = scheduled[p.id];
            p.completionTime = sched.completionTime;
            p.turnaroundTime = p.completionTime - p.arrivalTime;
            p.waitingTime = p.turnaroundTime - p.burstTime;
        });

        // Sort by arrival time for display
        this.processes.sort((a, b) => a.arrivalTime - b.arrivalTime);
    }

    /**
     * Execute the selected scheduling algorithm
     */
    execute() {
        switch (this.algorithm) {
            case 'fcfs':
                this.fcfs();
                break;
            case 'sjf':
                this.sjf();
                break;
            case 'priority':
                this.priorityScheduling();
                break;
            case 'roundrobin':
                this.roundRobin();
                break;
            default:
                throw new Error('Unknown algorithm');
        }
    }

    /**
     * Calculate average waiting time
     */
    getAverageWaitingTime() {
        if (this.processes.length === 0) return 0;
        const total = this.processes.reduce((sum, p) => sum + p.waitingTime, 0);
        return (total / this.processes.length).toFixed(2);
    }

    /**
     * Calculate average turnaround time
     */
    getAverageTurnaroundTime() {
        if (this.processes.length === 0) return 0;
        const total = this.processes.reduce((sum, p) => sum + p.turnaroundTime, 0);
        return (total / this.processes.length).toFixed(2);
    }
}

// ========== UI MANAGEMENT ==========

class UIManager {
    constructor() {
        this.processes = [];
        this.currentProcessId = 1;

        // Cache DOM elements
        this.processTableBody = document.getElementById('processTableBody');
        this.addProcessBtn = document.getElementById('addProcessBtn');
        this.algorithmSelect = document.getElementById('algorithmSelect');
        this.timeQuantumGroup = document.getElementById('timeQuantumGroup');
        this.timeQuantum = document.getElementById('timeQuantum');
        this.calculateBtn = document.getElementById('calculateBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.resultsPanel = document.getElementById('resultsPanel');

        // Initialize event listeners
        this.initializeEventListeners();

        // Add initial process row
        this.addProcessRow();
    }

    /**
     * Initialize all event listeners
     */
    initializeEventListeners() {
        this.addProcessBtn.addEventListener('click', () => this.addProcessRow());
        this.algorithmSelect.addEventListener('change', () => this.handleAlgorithmChange());
        this.calculateBtn.addEventListener('click', () => this.handleCalculate());
        this.resetBtn.addEventListener('click', () => this.handleReset());
    }

    /**
     * Handle algorithm selection change
     * Show time quantum input only for Round Robin
     */
    handleAlgorithmChange() {
        const selected = this.algorithmSelect.value;
        if (selected === 'roundrobin') {
            this.timeQuantumGroup.style.display = 'block';
        } else {
            this.timeQuantumGroup.style.display = 'none';
        }
    }

    /**
     * Add a new process row to the table
     */
    addProcessRow() {
        const row = document.createElement('tr');
        const processId = `P${this.currentProcessId}`;
        this.currentProcessId++;

        row.innerHTML = `
            <td><input type="text" value="${processId}" disabled></td>
            <td><input type="number" class="arrival-time" min="0" value="0"></td>
            <td><input type="number" class="burst-time" min="1" value="5"></td>
            <td><input type="number" class="priority" min="0" value="0"></td>
            <td><button class="btn-delete">Delete</button></td>
        `;

        const deleteBtn = row.querySelector('.btn-delete');
        deleteBtn.addEventListener('click', () => {
            row.remove();
        });

        this.processTableBody.appendChild(row);
    }

    /**
     * Get all processes from the input table
     * @returns {Array<Process>} Array of Process objects
     */
    getProcessesFromTable() {
        const rows = this.processTableBody.querySelectorAll('tr');
        const processes = [];

        rows.forEach(row => {
            const cells = row.querySelectorAll('input');
            const id = cells[0].value;
            const arrivalTime = cells[1].value;
            const burstTime = cells[2].value;
            const priority = cells[3].value;

            // Validate inputs
            if (!this.validateInput(id, arrivalTime, burstTime)) {
                throw new Error(`Invalid input for process ${id}`);
            }

            processes.push(new Process(id, arrivalTime, burstTime, priority));
        });

        return processes;
    }

    /**
     * Validate process input values
     * @param {string} id - Process ID
     * @param {string} arrivalTime - Arrival time value
     * @param {string} burstTime - Burst time value
     * @returns {boolean} True if valid, False otherwise
     */
    validateInput(id, arrivalTime, burstTime) {
        if (!id || id.trim() === '') {
            alert('Process ID cannot be empty');
            return false;
        }

        if (arrivalTime === '' || isNaN(arrivalTime) || arrivalTime < 0) {
            alert(`Invalid arrival time for process ${id}`);
            return false;
        }

        if (burstTime === '' || isNaN(burstTime) || burstTime <= 0) {
            alert(`Burst time for process ${id} must be greater than 0`);
            return false;
        }

        return true;
    }

    /**
     * Handle calculate button click
     */
    handleCalculate() {
        try {
            // Get processes from table
            const processes = this.getProcessesFromTable();

            if (processes.length === 0) {
                alert('Please add at least one process');
                return;
            }

            // Get algorithm and time quantum
            const algorithm = this.algorithmSelect.value;
            const timeQuantum = algorithm === 'roundrobin' ?
                parseInt(this.timeQuantum.value) : 0;

            if (algorithm === 'roundrobin' && (timeQuantum <= 0 || isNaN(timeQuantum))) {
                alert('Please enter a valid time quantum');
                return;
            }

            // Create scheduler and execute
            const scheduler = new Scheduler(processes, algorithm, timeQuantum);
            scheduler.execute();

            // Display results
            this.displayResults(scheduler);
            this.displayGanttChart(scheduler);

            // Show results panel with animation
            this.resultsPanel.style.display = 'block';
            setTimeout(() => {
                this.resultsPanel.style.animation = 'fadeInRight 0.6s ease-out';
            }, 10);

        } catch (error) {
            alert('Error: ' + error.message);
            console.error(error);
        }
    }

    /**
     * Display results in the results table
     * @param {Scheduler} scheduler - Scheduler instance with results
     */
    displayResults(scheduler) {
        const resultsTableBody = document.getElementById('resultsTableBody');
        resultsTableBody.innerHTML = '';

        scheduler.processes.forEach(process => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${process.id}</td>
                <td>${process.arrivalTime}</td>
                <td>${process.burstTime}</td>
                <td>${process.completionTime}</td>
                <td>${process.turnaroundTime}</td>
                <td>${process.waitingTime}</td>
            `;
            resultsTableBody.appendChild(row);
        });

        // Update statistics
        document.getElementById('avgWaitingTime').textContent =
            scheduler.getAverageWaitingTime();
        document.getElementById('avgTurnaroundTime').textContent =
            scheduler.getAverageTurnaroundTime();
    }

    /**
     * Display Gantt Chart visualization
     * @param {Scheduler} scheduler - Scheduler instance with gantt chart data
     */
    displayGanttChart(scheduler) {
        const ganttChart = document.getElementById('ganttChart');
        const ganttTimeline = document.getElementById('ganttTimeline');

        ganttChart.innerHTML = '';
        ganttTimeline.innerHTML = '';

        if (scheduler.ganttChart.length === 0) {
            ganttChart.innerHTML = '<p>No scheduling data available</p>';
            return;
        }

        // Find total time
        const totalTime = Math.max(...scheduler.ganttChart.map(g => g.endTime));

        // Colors for different processes
        const colors = [
            '#667eea', '#f093fb', '#4facfe', '#43e97b',
            '#fa709a', '#30cfd0', '#a8edea', '#ff9a56'
        ];

        let colorIndex = 0;
        const processColors = {};

        // Create Gantt blocks
        scheduler.ganttChart.forEach((block, index) => {
            // Assign color to process
            if (!processColors[block.process]) {
                processColors[block.process] = colors[colorIndex % colors.length];
                colorIndex++;
            }

            const width = ((block.endTime - block.startTime) / totalTime) * 100;
            const blockElement = document.createElement('div');
            blockElement.className = 'gantt-block';
            blockElement.style.width = width + '%';
            blockElement.style.background = processColors[block.process];
            blockElement.textContent = block.process;
            blockElement.title = `${block.process}: ${block.startTime}-${block.endTime}`;

            ganttChart.appendChild(blockElement);
        });

        // Create timeline
        const timelineStep = Math.ceil(totalTime / 10);
        for (let i = 0; i <= totalTime; i += timelineStep) {
            const marker = document.createElement('div');
            marker.className = 'timeline-marker';
            marker.style.width = ((timelineStep / totalTime) * 100) + '%';
            marker.textContent = i;
            ganttTimeline.appendChild(marker);
        }

        // Add final time marker
        const finalMarker = document.createElement('div');
        finalMarker.className = 'timeline-marker';
        finalMarker.textContent = totalTime;
        ganttTimeline.appendChild(finalMarker);
    }

    /**
     * Handle reset button click
     */
    handleReset() {
        // Clear process table
        this.processTableBody.innerHTML = '';
        this.currentProcessId = 1;

        // Add initial empty row
        this.addProcessRow();

        // Hide results panel
        this.resultsPanel.style.display = 'none';

        // Reset algorithm to FCFS
        this.algorithmSelect.value = 'fcfs';
        this.timeQuantumGroup.style.display = 'none';

        // Reset time quantum
        this.timeQuantum.value = 2;
    }
}

// ========== INITIALIZATION ==========

/**
 * Initialize the application when DOM is loaded
 */
document.addEventListener('DOMContentLoaded', () => {
    const uiManager = new UIManager();
});
