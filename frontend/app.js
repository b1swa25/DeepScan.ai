document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-upload');
    
    const uploadCard = document.getElementById('upload-card');
    const processingCard = document.getElementById('processing-card');
    const resultsCard = document.getElementById('results-card');
    
    const btnReset = document.getElementById('btn-reset');

    // Force hide processing and results on initialization to prevent UI bleeding
    processingCard.classList.add('hidden');
    resultsCard.classList.add('hidden');

    const btnHistory = document.getElementById('btn-history');
    const historySidebar = document.getElementById('history-sidebar');
    const historyOverlay = document.getElementById('history-overlay');
    const btnCloseHistory = document.getElementById('btn-close-history');
    const historyList = document.getElementById('history-list');
    const btnExport = document.getElementById('btn-export');

    // Export PDF listener
    if(btnExport) {
        btnExport.addEventListener('click', () => {
            window.print();
        });
    }

    // Sidebar event listeners
    if(btnHistory && historySidebar && btnCloseHistory && historyOverlay) {
        btnHistory.addEventListener('click', (e) => {
            e.preventDefault();
            historySidebar.classList.remove('closed');
            historyOverlay.classList.remove('hidden');
        });

        btnCloseHistory.addEventListener('click', () => {
            historySidebar.classList.add('closed');
            historyOverlay.classList.add('hidden');
        });
        
        historyOverlay.addEventListener('click', () => {
            historySidebar.classList.add('closed');
            historyOverlay.classList.add('hidden');
        });
    }

    // Steps
    const stepExtract = document.getElementById('step-extract');
    const progExtract = document.getElementById('progress-extract');
    const stepDetect = document.getElementById('step-detect');
    const progDetect = document.getElementById('progress-detect');
    const stepAi = document.getElementById('step-ai');
    const progAi = document.getElementById('progress-ai');

    // Results
    const mainResult = document.getElementById('main-result');
    const valArtifacts = document.getElementById('val-artifacts');
    const valLighting = document.getElementById('val-lighting');
    const valBlinking = document.getElementById('val-blinking');

    // Drag and Drop Events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
    });

    dropZone.addEventListener('drop', handleDrop, false);
    fileInput.addEventListener('change', handleFileSelect, false);

    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        if(files.length) handleFiles(files[0]);
    }

    function handleFileSelect(e) {
        const files = e.target.files;
        if(files.length) handleFiles(files[0]);
    }

    function handleFiles(file) {
        // Basic validation
        const validTypes = ['video/mp4', 'image/jpeg', 'image/png', 'audio/wav'];
        if (!validTypes.includes(file.type)) {
            alert('Invalid file format. Please upload MP4, JPG, PNG, or WAV.');
            return;
        }

        if (file.size > 50 * 1024 * 1024) {
            alert('File too large. Max size is 50MB.');
            return;
        }

        startProcessingWorkflow(file);
    }

    async function startProcessingWorkflow(file) {
        // Hide upload, show processing
        uploadCard.classList.add('hidden');
        processingCard.classList.remove('hidden');

        // Create FormData to send the file
        const formData = new FormData();
        formData.append('file', file);

        try {
            // Start the extraction step UI immediately to give feedback
            stepExtract.classList.add('active');
            
            // 1. Upload the file to get a task ID
            const response = await fetch('http://127.0.0.1:8000/api/upload', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) throw new Error(`Server responded with status: ${response.status}`);
            const data = await response.json();
            const fileId = data.file_id;

            // 2. Connect via WebSockets to stream progress
            const wsUrl = `ws://127.0.0.1:8000/ws/analyze/${encodeURIComponent(fileId)}`;
            const ws = new WebSocket(wsUrl);

            ws.onmessage = (event) => {
                const message = JSON.parse(event.data);
                
                if (message.error) {
                    throw new Error(message.error);
                }

                if (message.step) {
                    // Update appropriate progress bar based on the state machine
                    if (message.step === 'extract') {
                        progExtract.style.width = message.progress + '%';
                        if (message.progress === 100) {
                            stepExtract.classList.replace('active', 'completed');
                            stepDetect.classList.add('active');
                        }
                    } 
                    else if (message.step === 'detect') {
                        progDetect.style.width = message.progress + '%';
                        if (message.progress === 100) {
                            stepDetect.classList.replace('active', 'completed');
                            stepAi.classList.add('active');
                        }
                    } 
                    else if (message.step === 'ai') {
                        progAi.style.width = message.progress + '%';
                        if (message.progress === 100) {
                            stepAi.classList.replace('active', 'completed');
                        }
                    }
                }

                // 3. Final Result parsing
                if (message.result) {
                    ws.close();
                    setTimeout(() => showRealResults(message), 800);
                }
            };
            
            ws.onerror = (err) => {
                console.error("WebSocket Error:", err);
                throw new Error("WebSocket Connection Failed.");
            };

        } catch (error) {
            console.error(error);
            alert("Analysis failed. Please ensure the backend server is running on http://127.0.0.1:8000.\nError: " + error.message);
            
            // Reset UI on failure
            resultsCard.classList.add('hidden');
            uploadCard.classList.remove('hidden');
            fileInput.value = '';
            [stepExtract, stepDetect, stepAi].forEach(step => step.classList.remove('active', 'completed'));
            [progExtract, progDetect, progAi].forEach(prog => prog.style.width = '0%');
        }
    }

    // Attach to the actual file input change since we don't have a form submit button explicitly in the HTML
    fileInput.addEventListener('change', (e) => {
        if(e.target.files.length) {
            handleFiles(e.target.files[0]);
        }
    });

    function showRealResults(data) {
        // Hide processing, show results container
        processingCard.classList.add('hidden');
        resultsCard.classList.remove('hidden');
        mainResult.className = 'result-main'; // Reset classes

        const isFake = data.is_fake;
        mainResult.classList.add(isFake ? 'result-scan-fake' : 'result-scan-real');

        // Dynamically inject the result header and score with the new crimson glow aesthetics
        mainResult.innerHTML = `
            <div class="status-badge ${isFake ? 'fake-badge' : 'real-badge'}">
                ${isFake ? 'DEEPFAKE DETECTED' : 'AUTHENTIC MEDIA'}
            </div>
            <div class="probability-score ${isFake ? 'fake-score' : 'real-score'}">
                ${formatProb(data.probability)}
            </div>
            <p style="color: var(--text-muted); text-transform: uppercase; font-size: 0.9rem; letter-spacing: 1px;">Confidence Score</p>
        `;

        // Update the metric boxes
        document.getElementById('val-artifacts').textContent = formatProb(data.metrics.artifacts);
        document.getElementById('val-lighting').textContent = formatProb(data.metrics.lighting);
        document.getElementById('val-blinking').textContent = formatProb(data.metrics.blinking);
        
        // Inject AI Analysis Text
        const metricsGrid = document.querySelector('.metrics-grid');
        let analysisBox = document.getElementById('analysis-text-box');
        if(!analysisBox) {
            analysisBox = document.createElement('div');
            analysisBox.id = 'analysis-text-box';
            analysisBox.className = 'ai-analysis-box';
            metricsGrid.parentNode.insertBefore(analysisBox, metricsGrid.nextSibling);
        }
        analysisBox.innerHTML = `
            <h4><i class="fa-solid fa-microchip"></i> AI Analysis Report</h4>
            <p>${data.analysis_text || 'No detailed analysis available for this asset.'}</p>
            
            <div class="analysis-graph mt-4">
                <div class="graph-item">
                    <div class="graph-label-row">
                        <span>Facial Artifacts Detection</span>
                        <span>${formatProb(data.metrics.artifacts)}</span>
                    </div>
                    <div class="graph-bar-bg">
                        <div class="graph-bar-fill ${data.metrics.artifacts > 70 ? 'bar-high' : data.metrics.artifacts > 30 ? 'bar-mid' : 'bar-low'}" style="width: ${data.metrics.artifacts}%"></div>
                    </div>
                </div>

                <div class="graph-item">
                    <div class="graph-label-row">
                        <span>Lighting & Shadow Consistency</span>
                        <span>${formatProb(data.metrics.lighting)}</span>
                    </div>
                    <div class="graph-bar-bg">
                        <div class="graph-bar-fill ${data.metrics.lighting > 70 ? 'bar-high' : data.metrics.lighting > 30 ? 'bar-mid' : 'bar-low'}" style="width: ${data.metrics.lighting}%"></div>
                    </div>
                </div>

                <div class="graph-item">
                    <div class="graph-label-row">
                        <span>Physiological Landmark Analysis</span>
                        <span>${formatProb(data.metrics.blinking)}</span>
                    </div>
                    <div class="graph-bar-bg">
                        <div class="graph-bar-fill ${data.metrics.blinking > 70 ? 'bar-high' : data.metrics.blinking > 30 ? 'bar-mid' : 'bar-low'}" style="width: ${data.metrics.blinking}%"></div>
                    </div>
                </div>

                <!-- Main Pie Chart Aggregate -->
                <div class="circular-chart-container" style="margin-top: 2rem;">
                    <div class="circular-chart-wrapper">
                        <svg viewBox="0 0 64 64" class="circular-chart pie-chart">
                            <circle class="circle ${isFake ? 'circle-fake' : 'circle-real'}" cx="32" cy="32" r="16" 
                                style="stroke-dasharray: ${data.probability} 100; stroke-width: 32;"
                                transform="rotate(-90 32 32)" />
                            <text x="32" y="36" class="percentage" style="font-size: 14px; fill: white; text-shadow: 0 2px 4px rgba(0,0,0,0.5); font-weight: 800;">${formatProb(data.probability)}</text>
                        </svg>
                    </div>
                    <div class="circular-chart-info" style="text-align: left;">
                        <h3 style="color: var(--text-primary); margin-bottom: 0.5rem; font-size: 1.2rem;">Aggregate Risk Assessment</h3>
                        <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 1rem;">The final determination based on ensemble neural analysis.</p>
                        <div style="padding: 0.8rem 1.5rem; border-radius: 8px; background: ${isFake ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)'}; border: 1px solid ${isFake ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)'};">
                            <span style="font-weight: 800; color: ${isFake ? '#ef4444' : '#10b981'}; text-transform: uppercase; letter-spacing: 2px;">
                                Status: ${isFake ? 'DEEPFAKE' : 'AUTHENTIC'}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            ${data.metric_crops && data.metric_crops.length > 0 ? `
            <h4 style="margin-top: 2rem;"><i class="fa-solid fa-crop"></i> AI Ensemble Multi-Crop Matrix</h4>
            <div class="crop-grid mt-2">
                ${data.metric_crops.map((src, i) => `
                    <div class="crop-item">
                        <img src="${src}" alt="Geometric Slice ${i+1}" />
                        <div class="crop-label">Slice ${i===0 ? 'Full' : i===1 ? 'TL' : i===2 ? 'TR' : i===3 ? 'BL' : i===4 ? 'BR' : 'Center'}</div>
                    </div>
                `).join('')}
            </div>
            ` : ''}

            <h4 style="margin-top: 2rem;"><i class="fa-solid fa-circle-info"></i> Classification Legend</h4>
            <table class="ai-breakdown-table mt-2" style="font-size: 0.8rem;">
                <thead>
                    <tr>
                        <th>Confidence Score</th>
                        <th>Classification</th>
                        <th>Description</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><strong>0% - 40%</strong></td>
                        <td>Authentic Media</td>
                        <td>High probability that the media is untampered and original.</td>
                    </tr>
                    <tr>
                        <td><strong>41% - 60%</strong></td>
                        <td>Suspicious / Review</td>
                        <td>Minor anomalies detected. Manual review is recommended.</td>
                    </tr>
                    <tr>
                        <td><strong>61% - 100%</strong></td>
                        <td>AI Generated</td>
                        <td>Strong evidence of digital manipulation or AI generation.</td>
                    </tr>
                </tbody>
            </table>
        `;

        // Save to History (Check if it was passed a fileName property from a history reload, otherwise use current input)
        if (!data.fileName && fileInput.files[0]) {
            saveToHistory(data, fileInput.files[0].name);
        }
    }

    btnReset.addEventListener('click', () => {
        // Reset UI
        resultsCard.classList.add('hidden');
        mainResult.innerHTML = '';
        mainResult.className = 'result-display'; // strip extra classes
        uploadCard.classList.remove('hidden');
        fileInput.value = '';
        
        // Reset metrics text to default state
        document.getElementById('val-artifacts').textContent = '--%';
        document.getElementById('val-lighting').textContent = '--%';
        document.getElementById('val-blinking').textContent = '--%';

        const analysisBox = document.getElementById('analysis-text-box');
        if(analysisBox) analysisBox.remove();

        // Reset progress steps
        [stepExtract, stepDetect, stepAi].forEach(step => {
            step.classList.remove('active', 'completed');
        });
        [progExtract, progDetect, progAi].forEach(prog => {
            prog.style.width = '0%';
        });
    });

    // Helper formatting function
    function formatProb(pct) {
        return Number(pct).toFixed(1) + '%';
    }

    // --- History Persistence Logic ---
    function saveToHistory(data, fileName) {
        let history = JSON.parse(localStorage.getItem('scanHistory')) || [];
        const newRecord = {
            id: Date.now(),
            fileName: fileName,
            isFake: data.is_fake,
            probability: data.probability,
            analysis_text: data.analysis_text,
            metric_crops: data.metric_crops,
            metrics: data.metrics,
            date: new Date().toISOString()
        };
        history.unshift(newRecord);
        if (history.length > 20) history.pop();
        localStorage.setItem('scanHistory', JSON.stringify(history));
        loadHistory();
    }

    function loadHistory() {
        if(!historyList) return;
        let history = JSON.parse(localStorage.getItem('scanHistory')) || [];
        historyList.innerHTML = '';
        if (history.length === 0) {
            historyList.innerHTML = '<div class="history-item" style="justify-content:center;color:var(--text-muted);">No recent scans.</div>';
            return;
        }

        history.forEach(item => {
            const dateStr = new Date(item.date).toLocaleString([], {month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'});
            const el = document.createElement('div');
            el.className = 'history-item';
            el.innerHTML = `
                <div class="history-icon ${item.isFake ? 'fake-score' : 'real-score'}">
                    <i class="fa-solid ${item.isFake ? 'fa-triangle-exclamation' : 'fa-circle-check'}"></i>
                </div>
                <div class="history-details">
                    <div class="history-filename">${item.fileName}</div>
                    <div class="history-date">${dateStr}</div>
                </div>
                <div class="history-score ${item.isFake ? 'fake-score' : 'real-score'}">
                    ${formatProb(item.probability)}
                </div>
            `;
            el.addEventListener('click', () => {
                historySidebar.classList.add('closed');
                historyOverlay.classList.add('hidden');
                showRealResults(item);
            });
            historyList.appendChild(el);
        });
    }

    // Load history on initialization
    loadHistory();
    
    // Clear History handler
    const btnClearHistory = document.getElementById('btn-clear-history');
    if(btnClearHistory) {
        btnClearHistory.addEventListener('click', () => {
            localStorage.removeItem('scanHistory');
            loadHistory();
        });
    }

});
