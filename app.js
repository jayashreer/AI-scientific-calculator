// ----------------------------------------------------
// OmniMath AI - Application Logic Engine
// ----------------------------------------------------

document.addEventListener("DOMContentLoaded", () => {
    // --- State Variables ---
    let calcHistory = JSON.parse(localStorage.getItem("omnimath_history")) || [];
    let memoryValue = parseFloat(localStorage.getItem("omnimath_memory")) || 0;
    let lastAnswer = localStorage.getItem("omnimath_ans") || "0";
    let angleMode = localStorage.getItem("omnimath_angle_mode") || "RAD"; // RAD or DEG
    let geminiApiKey = localStorage.getItem("omnimath_gemini_key") || "";
    let selectedModel = localStorage.getItem("omnimath_model") || "gemini-2.5-flash";
    let activeTheme = localStorage.getItem("omnimath_theme") || "deep-space";
    let chatConversation = []; // Stores the current chat history
    let currentImageBase64 = null; // Stores uploaded image data if any

    // --- DOM Elements ---
    // Navigation
    const navButtons = document.querySelectorAll(".nav-btn");
    const contentPanels = document.querySelectorAll(".content-panel");
    const pageTitle = document.getElementById("page-title");
    const pageSubtitle = document.getElementById("page-subtitle");
    const sidebarStatusBadge = document.getElementById("sidebar-status-badge");
    const quickApiIndicator = document.getElementById("quick-api-indicator");
    const quickSettingsBtn = document.getElementById("quick-settings-btn");
    
    // Calculator Display & Inputs
    const calcInput = document.getElementById("calc-input");
    const calcPreview = document.getElementById("calc-preview");
    const calcResult = document.getElementById("calc-result");
    const angleModeBtn = document.getElementById("angle-mode-btn");
    const memoryIndicator = document.getElementById("memory-indicator");
    const calcEqualBtn = document.getElementById("calc-equal-btn");
    
    // Keypads
    const kbdTabButtons = document.querySelectorAll(".kbd-tab-btn");
    const kbdPanels = document.querySelectorAll(".kbd-panel");
    const insertButtons = document.querySelectorAll("[data-insert]");
    const actionButtons = document.querySelectorAll("[data-action]");

    // Grapher Elements
    const graphExpr = document.getElementById("graph-expr");
    const plotBtn = document.getElementById("plot-btn");
    const graphCanvas = document.getElementById("graph-canvas");
    const graphCoords = document.getElementById("graph-coords");
    const zoomInBtn = document.getElementById("zoom-in");
    const zoomOutBtn = document.getElementById("zoom-out");
    const zoomResetBtn = document.getElementById("zoom-reset");
    const presetButtons = document.querySelectorAll(".preset-btn");

    // Chatbot Elements
    const chatMessages = document.getElementById("chat-messages");
    const chatInput = document.getElementById("chat-input");
    const chatSendBtn = document.getElementById("chat-send-btn");
    const chatApiBanner = document.getElementById("chat-api-banner");
    const goToSettingsBannerBtn = document.getElementById("go-to-settings-banner-btn");
    const chipButtons = document.querySelectorAll(".chip-btn");
    const imageUploadInput = document.getElementById("image-upload");
    const imagePreviewContainer = document.getElementById("image-preview-container");
    const imagePreview = document.getElementById("image-preview");
    const cancelImageBtn = document.getElementById("cancel-image-btn");

    // History Elements
    const historyListContainer = document.getElementById("history-list-container");
    const clearHistoryBtn = document.getElementById("clear-history-btn");

    // Settings Elements
    const geminiKeyInput = document.getElementById("gemini-key-input");
    const toggleKeyVisibilityBtn = document.getElementById("toggle-key-visibility");
    const geminiModelSelect = document.getElementById("gemini-model-select");
    const saveApiBtn = document.getElementById("save-api-btn");
    const testApiBtn = document.getElementById("test-api-btn");
    const clearApiBtn = document.getElementById("clear-api-btn");
    const apiTestFeedback = document.getElementById("api-test-feedback");
    const themeOptions = document.querySelectorAll(".theme-option");

    // --- Interactive 2D Function Plotter Section State ---
    let canvasCtx = graphCanvas.getContext("2d");
    let graphScale = 40; // Pixels per math unit
    let originX = 0; // Relative to canvas center
    let originY = 0; // Relative to canvas center
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;

    // --- Initialize UI State ---
    applyTheme(activeTheme);
    updateApiStatusUI();
    updateMemoryIndicator();
    angleModeBtn.textContent = angleMode;
    geminiKeyInput.value = geminiApiKey;
    geminiModelSelect.value = selectedModel;
    renderHistory();
    initGraph();

    // Toggle Keyboard Tab Panels
    kbdTabButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            kbdTabButtons.forEach(b => b.classList.remove("active"));
            kbdPanels.forEach(p => p.classList.remove("active"));
            
            btn.classList.add("active");
            document.getElementById(`kbd-${btn.dataset.kbd}`).classList.add("active");
        });
    });

    // Toggle Sidebar Navigation Sections
    navButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const targetId = btn.dataset.target;
            
            // Update Active Nav Button
            navButtons.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            
            // Switch Panel Visibility
            contentPanels.forEach(p => p.classList.remove("active"));
            document.getElementById(targetId).classList.add("active");
            
            // Update Page Header Info
            updateHeaderInfo(targetId);

            // Re-render Graph to match container size if switching to calculator
            if (targetId === "calc-section") {
                resizeCanvas();
                drawGraph();
            }
        });
    });

    quickSettingsBtn.addEventListener("click", () => {
        document.getElementById("nav-settings").click();
    });

    goToSettingsBannerBtn.addEventListener("click", () => {
        document.getElementById("nav-settings").click();
    });

    function updateHeaderInfo(panelId) {
        if (panelId === "calc-section") {
            pageTitle.textContent = "Scientific Calculator & Plotter";
            pageSubtitle.textContent = "Advanced calculations and real-time 2D function plotting";
        } else if (panelId === "chat-section") {
            pageTitle.textContent = "AI Mathematical Assistant";
            pageSubtitle.textContent = "Solve calculus, physics, chemistry, and algebra problems with Gemini";
        } else if (panelId === "history-section") {
            pageTitle.textContent = "Calculation History Log";
            pageSubtitle.textContent = "Review past mathematical expressions, queries, and results";
        } else if (panelId === "settings-section") {
            pageTitle.textContent = "API Configurations & Themes";
            pageSubtitle.textContent = "Manage API integrations, model preferences, and color styles";
        }
    }

    // --- Themes System ---
    themeOptions.forEach(opt => {
        opt.addEventListener("click", () => {
            themeOptions.forEach(o => o.classList.remove("active"));
            opt.classList.add("active");
            applyTheme(opt.dataset.theme);
        });
    });

    function applyTheme(themeName) {
        document.documentElement.setAttribute("data-theme", themeName);
        activeTheme = themeName;
        localStorage.setItem("omnimath_theme", themeName);
        
        // Highlight correct option in Settings UI
        themeOptions.forEach(o => {
            if (o.dataset.theme === themeName) {
                o.classList.add("active");
            } else {
                o.classList.remove("active");
            }
        });
        
        // Redraw graph canvas to adapt to theme changes
        setTimeout(() => {
            if (graphCanvas) {
                drawGraph();
            }
        }, 100);
    }

    // --- API Configuration & Gemini Validation ---
    toggleKeyVisibilityBtn.addEventListener("click", () => {
        const type = geminiKeyInput.type === "password" ? "text" : "password";
        geminiKeyInput.type = type;
        const icon = toggleKeyVisibilityBtn.querySelector("i");
        icon.classList.toggle("fa-eye");
        icon.classList.toggle("fa-eye-slash");
    });

    saveApiBtn.addEventListener("click", () => {
        geminiApiKey = geminiKeyInput.value.trim();
        selectedModel = geminiModelSelect.value;
        
        localStorage.setItem("omnimath_gemini_key", geminiApiKey);
        localStorage.setItem("omnimath_model", selectedModel);
        
        showApiFeedback("Configuration saved successfully!", "success");
        updateApiStatusUI();
    });

    clearApiBtn.addEventListener("click", () => {
        geminiApiKey = "";
        geminiKeyInput.value = "";
        localStorage.removeItem("omnimath_gemini_key");
        
        showApiFeedback("API Key removed. Switched back to Local Evaluator mode.", "success");
        updateApiStatusUI();
    });

    testApiBtn.addEventListener("click", async () => {
        const keyToTest = geminiKeyInput.value.trim();
        if (!keyToTest) {
            showApiFeedback("Please enter an API Key to test.", "error");
            return;
        }

        showApiFeedback("Testing connection to Gemini API...", "success");
        
        try {
            const result = await testGeminiConnection(keyToTest, geminiModelSelect.value);
            if (result) {
                showApiFeedback("Connection Successful! Gemini API key is valid and responsive.", "success");
            } else {
                showApiFeedback("Connection Failed. Please check the validity of your API key.", "error");
            }
        } catch (e) {
            showApiFeedback(`Connection Error: ${e.message}`, "error");
        }
    });

    function showApiFeedback(message, type) {
        apiTestFeedback.className = `api-test-results ${type}`;
        apiTestFeedback.innerHTML = `<i class="fa-solid ${type === 'success' ? 'fa-circle-check' : 'fa-triangle-exclamation'}"></i> ${message}`;
    }

    function updateApiStatusUI() {
        if (geminiApiKey) {
            sidebarStatusBadge.className = "api-status-badge online";
            sidebarStatusBadge.querySelector(".status-text").textContent = "Gemini Connected";
            
            quickApiIndicator.className = "quick-api-indicator live";
            quickApiIndicator.querySelector("span").textContent = "Gemini AI Live";
            
            chatApiBanner.style.display = "none";
        } else {
            sidebarStatusBadge.className = "api-status-badge offline";
            sidebarStatusBadge.querySelector(".status-text").textContent = "Gemini Offline";
            
            quickApiIndicator.className = "quick-api-indicator";
            quickApiIndicator.querySelector("span").textContent = "Offline Evaluator";
            
            chatApiBanner.style.display = "flex";
        }
    }

    async function testGeminiConnection(apiKey, model) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const payload = {
            contents: [{ parts: [{ text: "Hello! Respond with exactly one word 'Connected'." }] }]
        };

        try {
            const response = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            if (!response.ok) return false;
            const data = await response.json();
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
            return text.toLowerCase().includes("connect");
        } catch (err) {
            console.error("Gemini API connection test error:", err);
            return false;
        }
    }

    // --- Calculator Engine Section ---
    // Handle Input Changes & Automatic Height Adjustment
    function insertAtCursor(val) {
        const start = calcInput.selectionStart;
        const end = calcInput.selectionEnd;
        const currentText = calcInput.value;
        
        calcInput.value = currentText.substring(0, start) + val + currentText.substring(end);
        
        // Reposition Cursor
        const newCursorPos = start + val.length;
        calcInput.setSelectionRange(newCursorPos, newCursorPos);
        calcInput.focus();
        
        autoResizeInput();
        updatePreview();
    }

    function autoResizeInput() {
        calcInput.style.height = "auto";
        calcInput.style.height = (calcInput.scrollHeight) + "px";
    }

    function updateMemoryIndicator() {
        if (memoryValue !== 0) {
            memoryIndicator.style.display = "inline-block";
            memoryIndicator.textContent = `M: ${math.format(memoryValue, { precision: 8 })}`;
        } else {
            memoryIndicator.style.display = "none";
        }
    }

    // Toggle Angle Mode (DEG/RAD)
    angleModeBtn.addEventListener("click", () => {
        angleMode = angleMode === "RAD" ? "DEG" : "RAD";
        localStorage.setItem("omnimath_angle_mode", angleMode);
        angleModeBtn.textContent = angleMode;
        updatePreview();
    });

    // Numeric and Math symbol button clicks
    insertButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const insertVal = btn.getAttribute("data-insert");
            if (insertVal === "ans") {
                insertAtCursor(lastAnswer);
            } else {
                insertAtCursor(insertVal);
            }
        });
    });

    // Action button clicks
    actionButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const action = btn.getAttribute("data-action");
            switch (action) {
                case "clear":
                    calcInput.value = "";
                    calcPreview.textContent = "";
                    calcResult.textContent = "0";
                    autoResizeInput();
                    break;
                case "backspace":
                    const start = calcInput.selectionStart;
                    const end = calcInput.selectionEnd;
                    const val = calcInput.value;
                    if (start === end && start > 0) {
                        calcInput.value = val.substring(0, start - 1) + val.substring(end);
                        calcInput.setSelectionRange(start - 1, start - 1);
                    } else {
                        calcInput.value = val.substring(0, start) + val.substring(end);
                        calcInput.setSelectionRange(start, start);
                    }
                    autoResizeInput();
                    updatePreview();
                    break;
                case "mc":
                    memoryValue = 0;
                    localStorage.removeItem("omnimath_memory");
                    updateMemoryIndicator();
                    break;
                case "mr":
                    insertAtCursor(memoryValue.toString());
                    break;
                case "m-plus":
                    evaluateMemoryChange(true);
                    break;
                case "m-minus":
                    evaluateMemoryChange(false);
                    break;
            }
        });
    });

    function evaluateMemoryChange(isAddition) {
        const expr = calcInput.value.trim();
        if (!expr) return;
        
        try {
            const scope = getMathEvaluationScope();
            const res = math.evaluate(expr, scope);
            if (typeof res === "number") {
                if (isAddition) memoryValue += res;
                else memoryValue -= res;
                localStorage.setItem("omnimath_memory", memoryValue);
                updateMemoryIndicator();
            }
        } catch (e) {
            console.error("Memory operator error:", e);
        }
    }

    // Build Math Scope respecting DEG/RAD Mode
    function getMathEvaluationScope() {
        const degToRad = (x) => x * (Math.PI / 180);
        const radToDeg = (x) => x * (180 / Math.PI);
        
        // Custom trigonometry scope for math.js evaluations
        return {
            sin: angleMode === "DEG" ? (x) => Math.sin(degToRad(x)) : (x) => Math.sin(x),
            cos: angleMode === "DEG" ? (x) => Math.cos(degToRad(x)) : (x) => Math.cos(x),
            tan: angleMode === "DEG" ? (x) => Math.tan(degToRad(x)) : (x) => Math.tan(x),
            asin: angleMode === "DEG" ? (x) => radToDeg(Math.asin(x)) : (x) => Math.asin(x),
            acos: angleMode === "DEG" ? (x) => radToDeg(Math.acos(x)) : (x) => Math.acos(x),
            atan: angleMode === "DEG" ? (x) => radToDeg(Math.atan(x)) : (x) => Math.atan(x),
            sinh: (x) => Math.sinh(x),
            cosh: (x) => Math.cosh(x),
            tanh: (x) => Math.tanh(x),
            log: (x) => Math.log10(x), // In standard calculator keys log is base 10
            ln: (x) => Math.log(x),    // natural log
            log2: (x) => Math.log2(x),
            abs: (x) => Math.abs(x),
            nthRoot: (val, root) => Math.pow(val, 1 / root),
            ans: parseFloat(lastAnswer),
            pi: Math.PI,
            e: Math.E
        };
    }

    function sanitizeExpression(expr) {
        // Pre-process brackets, multipliers
        // e.g. replacing 'pi' or math functions with format mathJS expects if needed
        return expr;
    }

    // Compute preview
    function updatePreview() {
        const expr = calcInput.value.trim();
        if (!expr) {
            calcPreview.textContent = "";
            return;
        }
        
        try {
            const scope = getMathEvaluationScope();
            const sanitized = sanitizeExpression(expr);
            const res = math.evaluate(sanitized, scope);
            
            if (res !== undefined && typeof res !== "function") {
                let formattedRes = math.format(res, { precision: 10 });
                // If is a complex number
                if (res.isComplex) {
                    formattedRes = res.toString();
                }
                calcPreview.textContent = `= ${formattedRes}`;
            } else {
                calcPreview.textContent = "";
            }
        } catch (e) {
            // Keep preview empty on errors
            calcPreview.textContent = "";
        }
    }

    // Evaluate main calculation
    calcEqualBtn.addEventListener("click", () => {
        const expr = calcInput.value.trim();
        if (!expr) return;
        
        try {
            const scope = getMathEvaluationScope();
            const sanitized = sanitizeExpression(expr);
            const res = math.evaluate(sanitized, scope);
            
            if (res !== undefined && typeof res !== "function") {
                let formattedRes = math.format(res, { precision: 12 });
                if (res.isComplex) {
                    formattedRes = res.toString();
                } else if (Array.isArray(res) || (res && res.type === "Matrix")) {
                    formattedRes = JSON.stringify(res);
                }
                
                calcResult.textContent = formattedRes;
                lastAnswer = formattedRes;
                localStorage.setItem("omnimath_ans", lastAnswer);
                
                // Add to history
                addHistoryItem(expr, formattedRes, "calculation");
                calcPreview.textContent = "";
            }
        } catch (e) {
            calcResult.textContent = "Error: " + e.message;
        }
    });

    // Key event listener for typing directly inside calculator
    calcInput.addEventListener("keydown", (e) => {
        // Allow enter key to trigger equal evaluate
        if (e.key === "Enter") {
            e.preventDefault();
            calcEqualBtn.click();
        }
    });
    function initGraph() {
        resizeCanvas();
        window.addEventListener("resize", resizeCanvas);
        
        // Canvas mouse drag pan controls
        graphCanvas.addEventListener("mousedown", (e) => {
            isDragging = true;
            dragStartX = e.clientX - originX;
            dragStartY = e.clientY - originY;
        });

        window.addEventListener("mouseup", () => {
            isDragging = false;
        });

        graphCanvas.addEventListener("mousemove", (e) => {
            const rect = graphCanvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            if (isDragging) {
                originX = e.clientX - dragStartX;
                originY = e.clientY - dragStartY;
                drawGraph();
            }

            // Draw coordinate readout under cursor
            updateGraphCoords(mouseX, mouseY);
        });

        // Mouse wheel zoom support
        graphCanvas.addEventListener("wheel", (e) => {
            e.preventDefault();
            const rect = graphCanvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            
            // Coordinate of mouse before zoom
            const mathX = (mouseX - (graphCanvas.width / 2 + originX)) / graphScale;
            const mathY = ((graphCanvas.height / 2 + originY) - mouseY) / graphScale;

            const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
            
            // Prevent excessive zoom
            if (graphScale * zoomFactor > 5 && graphScale * zoomFactor < 5000) {
                graphScale *= zoomFactor;
                // Adjust origin to zoom centered on mouse cursor
                originX = mouseX - graphCanvas.width / 2 - mathX * graphScale;
                originY = graphCanvas.height / 2 - mouseY - mathY * graphScale;
                drawGraph();
                updateGraphCoords(mouseX, mouseY);
            }
        });

        // Button Controls
        zoomInBtn.addEventListener("click", () => {
            graphScale *= 1.3;
            drawGraph();
        });
        zoomOutBtn.addEventListener("click", () => {
            if (graphScale > 6) {
                graphScale /= 1.3;
                drawGraph();
            }
        });
        zoomResetBtn.addEventListener("click", () => {
            graphScale = 40;
            originX = 0;
            originY = 0;
            drawGraph();
        });

        // Presets Clicking
        presetButtons.forEach(btn => {
            btn.addEventListener("click", () => {
                graphExpr.value = btn.getAttribute("data-expr");
                drawGraph();
            });
        });

        plotBtn.addEventListener("click", () => {
            drawGraph();
        });

        // Draw initially
        setTimeout(drawGraph, 200);
    }

    function resizeCanvas() {
        const container = graphCanvas.parentElement;
        const width = container.clientWidth;
        const height = container.clientHeight;
        
        // High DPI canvas support
        const dpr = window.devicePixelRatio || 1;
        graphCanvas.width = width * dpr;
        graphCanvas.height = height * dpr;
        canvasCtx.scale(dpr, dpr);
        
        // Set CSS size
        graphCanvas.style.width = width + "px";
        graphCanvas.style.height = height + "px";
    }

    function updateGraphCoords(canvasMouseX, canvasMouseY) {
        const centerX = graphCanvas.width / (2 * (window.devicePixelRatio || 1)) + originX;
        const centerY = graphCanvas.height / (2 * (window.devicePixelRatio || 1)) + originY;
        
        const mathX = (canvasMouseX - centerX) / graphScale;
        const mathY = (centerY - canvasMouseY) / graphScale;
        
        // Try to trace function curve value at this X
        const expr = graphExpr.value.trim();
        let fxValText = "";
        
        if (expr) {
            try {
                const scope = { x: mathX, pi: Math.PI, e: Math.E };
                const yVal = math.evaluate(expr, scope);
                if (typeof yVal === "number" && !isNaN(yVal)) {
                    fxValText = `, f(x): ${yVal.toFixed(3)}`;
                }
            } catch (e) {}
        }
        
        graphCoords.textContent = `x: ${mathX.toFixed(2)}, y: ${mathY.toFixed(2)}${fxValText}`;
    }

    function drawGraph() {
        const w = graphCanvas.width / (window.devicePixelRatio || 1);
        const h = graphCanvas.height / (window.devicePixelRatio || 1);
        
        // Clear canvas
        canvasCtx.clearRect(0, 0, w, h);
        
        const centerX = w / 2 + originX;
        const centerY = h / 2 + originY;
        
        // Theme Colors Resolution
        const styles = getComputedStyle(document.documentElement);
        const gridColor = styles.getPropertyValue("--border-color").trim() || "rgba(255, 255, 255, 0.08)";
        const axisColor = styles.getPropertyValue("--text-muted").trim() || "#64748b";
        const primaryColor = styles.getPropertyValue("--color-primary").trim() || "#00f2fe";
        const secondaryColor = styles.getPropertyValue("--color-secondary").trim() || "#9d4edd";
        const textColor = styles.getPropertyValue("--text-primary").trim() || "#ffffff";
        
        // Draw grid lines
        canvasCtx.strokeStyle = gridColor;
        canvasCtx.lineWidth = 1;
        canvasCtx.beginPath();
        
        // Grid spacing determines grid density based on zoom scale
        let mathGridSize = 1;
        if (graphScale < 15) mathGridSize = 5;
        if (graphScale < 5) mathGridSize = 10;
        if (graphScale > 100) mathGridSize = 0.5;
        if (graphScale > 300) mathGridSize = 0.1;
        if (graphScale > 1000) mathGridSize = 0.02;
        
        const pxGridSize = mathGridSize * graphScale;
        
        // Vertical grid lines (starting from center axis outwards)
        let xOffset = centerX % pxGridSize;
        for (let x = xOffset; x < w; x += pxGridSize) {
            canvasCtx.moveTo(x, 0);
            canvasCtx.lineTo(x, h);
        }
        
        // Horizontal grid lines
        let yOffset = centerY % pxGridSize;
        for (let y = yOffset; y < h; y += pxGridSize) {
            canvasCtx.moveTo(0, y);
            canvasCtx.lineTo(w, y);
        }
        canvasCtx.stroke();
        
        // Draw X and Y Axes
        canvasCtx.strokeStyle = axisColor;
        canvasCtx.lineWidth = 1.5;
        canvasCtx.beginPath();
        
        // Y Axis
        canvasCtx.moveTo(centerX, 0);
        canvasCtx.lineTo(centerX, h);
        
        // X Axis
        canvasCtx.moveTo(0, centerY);
        canvasCtx.lineTo(w, centerY);
        canvasCtx.stroke();
        
        // Draw grid ticks numbers
        canvasCtx.fillStyle = axisColor;
        canvasCtx.font = "10px Fira Code";
        canvasCtx.textAlign = "center";
        canvasCtx.textBaseline = "top";
        
        // Ticks on X axis
        let xStartMath = -centerX / graphScale;
        let xEndMath = (w - centerX) / graphScale;
        
        // Align to clean step intervals
        let tickStep = mathGridSize;
        let startTick = Math.ceil(xStartMath / tickStep) * tickStep;
        
        for (let mathX = startTick; mathX <= xEndMath; mathX += tickStep) {
            if (Math.abs(mathX) < 0.0001) continue; // Skip zero intersection
            const pxX = centerX + mathX * graphScale;
            canvasCtx.fillText(mathX.toFixed(tickStep < 1 ? 1 : 0), pxX, centerY + 5);
            
            // Draw small tick notch
            canvasCtx.beginPath();
            canvasCtx.moveTo(pxX, centerY - 3);
            canvasCtx.lineTo(pxX, centerY + 3);
            canvasCtx.strokeStyle = axisColor;
            canvasCtx.stroke();
        }
        
        // Ticks on Y axis
        canvasCtx.textAlign = "right";
        canvasCtx.textBaseline = "middle";
        let yStartMath = -(h - centerY) / graphScale;
        let yEndMath = centerY / graphScale;
        let startTickY = Math.ceil(yStartMath / tickStep) * tickStep;
        
        for (let mathY = startTickY; mathY <= yEndMath; mathY += tickStep) {
            if (Math.abs(mathY) < 0.0001) continue;
            const pxY = centerY - mathY * graphScale;
            canvasCtx.fillText(mathY.toFixed(tickStep < 1 ? 1 : 0), centerX - 6, pxY);
            
            canvasCtx.beginPath();
            canvasCtx.moveTo(centerX - 3, pxY);
            canvasCtx.lineTo(centerX + 3, pxY);
            canvasCtx.strokeStyle = axisColor;
            canvasCtx.stroke();
        }
        
        // Origin label
        canvasCtx.fillText("0", centerX - 6, centerY + 6);
        
        // --- Plot the math function ---
        const expr = graphExpr.value.trim();
        if (!expr) return;
        
        canvasCtx.strokeStyle = primaryColor;
        canvasCtx.lineWidth = 2.5;
        canvasCtx.shadowColor = primaryColor;
        canvasCtx.shadowBlur = 4;
        canvasCtx.beginPath();
        
        let first = true;
        
        // Plot values for each pixel column
        for (let pxX = 0; pxX < w; pxX++) {
            const mathX = (pxX - centerX) / graphScale;
            
            try {
                // Prepare Math expression evaluation context
                const scope = {
                    x: mathX,
                    pi: Math.PI,
                    e: Math.E,
                    sin: Math.sin,
                    cos: Math.cos,
                    tan: Math.tan,
                    log: Math.log10,
                    ln: Math.log,
                    exp: Math.exp,
                    sqrt: Math.sqrt,
                    abs: Math.abs
                };
                
                const mathY = math.evaluate(expr, scope);
                
                if (typeof mathY === "number" && !isNaN(mathY) && isFinite(mathY)) {
                    const pxY = centerY - mathY * graphScale;
                    
                    // Prevent connecting lines outside screen borders
                    if (pxY >= -100 && pxY <= h + 100) {
                        if (first) {
                            canvasCtx.moveTo(pxX, pxY);
                            first = false;
                        } else {
                            canvasCtx.lineTo(pxX, pxY);
                        }
                    } else {
                        first = true; // start new segment next valid point
                    }
                } else {
                    first = true;
                }
            } catch (err) {
                // Fail silently on evaluation errors during plotting loop
                first = true;
            }
        }
        
        canvasCtx.stroke();
        canvasCtx.shadowBlur = 0; // Reset shadow glow
    }

    // --- AI Math Chatbot Engine Section ---
    // Handle Input grow automatically
    chatInput.addEventListener("input", () => {
        chatInput.style.height = "auto";
        chatInput.style.height = (chatInput.scrollHeight) + "px";
        
        chatSendBtn.disabled = chatInput.value.trim() === "" && !currentImageBase64;
    });

    // Input text submit
    chatInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendChatMessage();
        }
    });

    chatSendBtn.addEventListener("click", () => {
        sendChatMessage();
    });

    // Handle Quick prompt chips selection
    chipButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const prompt = btn.getAttribute("data-prompt");
            chatInput.value = prompt;
            chatInput.focus();
            
            // Adjust input size and enable send btn
            chatInput.style.height = "auto";
            chatInput.style.height = (chatInput.scrollHeight) + "px";
            chatSendBtn.disabled = false;
        });
    });

    // Image upload trigger
    imageUploadInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        // Verify key is set since offline mode doesn't support OCR math parsing
        if (!geminiApiKey) {
            alert("An API Key is required to send images for mathematical analysis. Please set up your key in settings.");
            imageUploadInput.value = "";
            return;
        }

        const reader = new FileReader();
        reader.onload = (evt) => {
            currentImageBase64 = evt.target.result;
            imagePreview.src = currentImageBase64;
            imagePreviewContainer.style.display = "flex";
            chatSendBtn.disabled = false;
            
            // Highlight icon box
            imageUploadInput.parentElement.classList.add("selected");
        };
        reader.readAsDataURL(file);
    });

    cancelImageBtn.addEventListener("click", () => {
        currentImageBase64 = null;
        imageUploadInput.value = "";
        imagePreviewContainer.style.display = "none";
        chatUploadReset();
    });

    function chatUploadReset() {
        currentImageBase64 = null;
        imageUploadInput.value = "";
        imagePreviewContainer.style.display = "none";
        imageUploadInput.parentElement.classList.remove("selected");
        chatSendBtn.disabled = chatInput.value.trim() === "";
    }

    async function sendChatMessage() {
        const text = chatInput.value.trim();
        const image = currentImageBase64;
        
        if (!text && !image) return;

        // Reset input fields
        chatInput.value = "";
        chatInput.style.height = "auto";
        chatSendBtn.disabled = true;
        
        // Render User Message
        appendMessage("user", text, image);
        chatUploadReset();

        // Save conversation history locally
        chatConversation.push({
            role: "user",
            parts: [{ text: text }]
        });
        
        // Add image attachment in parts if present
        if (image) {
            // Extrapolate mime and base64
            const commaIndex = image.indexOf(",");
            const mime = image.substring(5, image.indexOf(";"));
            const base64Data = image.substring(commaIndex + 1);
            
            // The last element added has user parts. We insert image part.
            chatConversation[chatConversation.length - 1].parts.unshift({
                inlineData: {
                    mimeType: mime,
                    data: base64Data
                }
            });
        }

        // Show typing indicator
        const typingEl = showTypingIndicator();

        try {
            let replyText = "";
            if (geminiApiKey) {
                // AI Online Mode
                replyText = await fetchGeminiAIResponse();
            } else {
                // Local Math Parser Mode
                replyText = await processOfflineMathQuery(text);
            }
            
            // Hide typing indicator and append bot message
            typingEl.remove();
            appendMessage("bot", replyText);
            
            // Save bot reply
            chatConversation.push({
                role: "model",
                parts: [{ text: replyText }]
            });
            
            // Log history
            addHistoryItem(text.substring(0, 50) + (text.length > 50 ? "..." : ""), "AI Explanation", "query");
            
        } catch (e) {
            typingEl.remove();
            appendMessage("bot", `⚠️ Error generating response: ${e.message}`);
        }
    }

    function appendMessage(role, text, imageSrc = null) {
        const msgDiv = document.createElement("div");
        msgDiv.className = `message ${role}-message`;
        
        const avatarDiv = document.createElement("div");
        avatarDiv.className = "message-avatar";
        avatarDiv.innerHTML = role === "user" ? '<i class="fa-solid fa-user"></i>' : '<i class="fa-solid fa-robot"></i>';
        
        const contentDiv = document.createElement("div");
        contentDiv.className = "message-content";
        
        if (imageSrc) {
            const img = document.createElement("img");
            img.src = imageSrc;
            img.className = "message-image";
            contentDiv.appendChild(img);
        }
        
        if (text) {
            const textPara = document.createElement("div");
            
            if (role === "bot") {
                // Bot uses rich markdown
                textPara.innerHTML = marked.parse(text);
            } else {
                // User text stays raw plaintext
                const p = document.createElement("p");
                p.textContent = text;
                textPara.appendChild(p);
            }
            contentDiv.appendChild(textPara);
        }
        
        msgDiv.appendChild(avatarDiv);
        msgDiv.appendChild(contentDiv);
        chatMessages.appendChild(msgDiv);
        
        // Scroll to bottom
        chatMessages.scrollTop = chatMessages.scrollHeight;

        // Auto Typeset LaTeX elements using KaTeX inside message content
        if (role === "bot") {
            try {
                renderMathInElement(contentDiv, {
                    delimiters: [
                        { left: "$$", right: "$$", display: true },
                        { left: "$", right: "$", display: false },
                        { left: "\\(", right: "\\)", display: false },
                        { left: "\\[", right: "\\]", display: true }
                    ],
                    throwOnError: false
                });
            } catch (err) {
                console.error("KaTeX rendering error:", err);
            }
        }
    }

    function showTypingIndicator() {
        const msgDiv = document.createElement("div");
        msgDiv.className = "message bot-message typing-indicator-message";
        
        const avatarDiv = document.createElement("div");
        avatarDiv.className = "message-avatar";
        avatarDiv.innerHTML = '<i class="fa-solid fa-robot"></i>';
        
        const contentDiv = document.createElement("div");
        contentDiv.className = "message-content";
        contentDiv.innerHTML = `
            <div class="typing-indicator">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
        `;
        
        msgDiv.appendChild(avatarDiv);
        msgDiv.appendChild(contentDiv);
        chatMessages.appendChild(msgDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        return msgDiv;
    }

    // Connect Client side call to Google Gemini developer API
    async function fetchGeminiAIResponse() {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${geminiApiKey}`;
        
        // System instruction details
        const systemInstruction = {
            parts: [{
                text: "You are a world-class scientific math AI chatbot named OmniMath AI. You help users solve calculations, complex mathematical expressions, calculus, linear algebra, logic, physics, and chemistry equations. Explain step-by-step. Render ALL equations in standard LaTeX notation using single '$' for inline math equations (e.g. $y=mx+b$) and double '$$' for centered block equations (e.g. $$\\int_a^b f(x)dx = F(b)-F(a)$$). Be precise, encouraging, and clear."
            }]
        };

        // Format system instruction and contents according to the Gemini API requirements
        // System instruction is set as system_instruction query key or in payload depending on model version. 
        // For Gemini 1.5/2.5 generateContent, it is passed in the request body as "systemInstruction".
        const payload = {
            contents: chatConversation,
            systemInstruction: systemInstruction,
            generationConfig: {
                temperature: 0.15,
                maxOutputTokens: 2048
            }
        };

        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error?.message || `HTTP error ${response.status}`);
        }

        const data = await response.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || "Unable to extract response from Gemini.";
    }

    // Offline / Local Math Solver Mode
    function processOfflineMathQuery(query) {
        return new Promise((resolve) => {
            setTimeout(() => {
                const cleanedQuery = query.toLowerCase().trim();
                
                // 1. Try treating query as standard math expression
                try {
                    const scope = getMathEvaluationScope();
                    const mathRes = math.evaluate(query, scope);
                    if (mathRes !== undefined && typeof mathRes !== "function") {
                        const formatted = math.format(mathRes, { precision: 8 });
                        resolve(`### Offline Math Evaluator\nSolved expression locally:\n$$ ${query} = ${formatted} $$\n\nTo view full step-by-step mathematical proofs or solve text word problems, please configure your **Gemini API Key** in Settings.`);
                        return;
                    }
                } catch (e) {}

                // 2. Respond to text cues
                if (cleanedQuery.includes("hello") || cleanedQuery.includes("hi ") || cleanedQuery.includes("hey")) {
                    resolve("Hello! I am currently running in **Offline Math Evaluator** mode. I can solve direct mathematical operations (e.g., typing `5 * 4 + cos(45 deg)`). If you need detailed scientific guidance or steps, connect your API key in **Settings**.");
                    return;
                }
                
                if (cleanedQuery.includes("explain") || cleanedQuery.includes("why") || cleanedQuery.includes("derivative") || cleanedQuery.includes("integrate") || cleanedQuery.includes("solve")) {
                    resolve(`### Conceptual Question Detected
I noticed you are asking a conceptual question or derivation: *" ${query} "*.

Because I am currently running in **Offline Mode**, I cannot compute complex textual reasoning. 
Please get a **Free Gemini API Key** and paste it into the **API & Settings** tab to instantly solve this step-by-step!`);
                    return;
                }

                resolve(`### Local Parse Result
I couldn't evaluate: \`${query}\` as a simple math formula. 

*Hint:* Try checking brackets, typing \`sin(pi / 4)\` or inputting values. To unlock conversational math help, set up a **Gemini API Key** in Settings.`);
            }, 600);
        });
    }

    // --- Calculation History System Section ---
    function addHistoryItem(expression, result, type) {
        const newItem = {
            id: Date.now(),
            expr: expression,
            res: result,
            type: type,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        
        calcHistory.unshift(newItem);
        // Keep max 50 items
        if (calcHistory.length > 50) calcHistory.pop();
        
        localStorage.setItem("omnimath_history", JSON.stringify(calcHistory));
        renderHistory();
    }

    function renderHistory() {
        if (!historyListContainer) return;
        
        if (calcHistory.length === 0) {
            historyListContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fa-solid fa-folder-open"></i>
                    <p>No calculation history yet. Start calculating to see items here!</p>
                </div>
            `;
            return;
        }

        historyListContainer.innerHTML = "";
        calcHistory.forEach(item => {
            const hDiv = document.createElement("div");
            hDiv.className = "history-item";
            hDiv.dataset.expr = item.expr;
            hDiv.dataset.res = item.res;
            
            hDiv.innerHTML = `
                <div class="history-item-details">
                    <span class="history-item-type">${item.type} • ${item.timestamp}</span>
                    <span class="history-item-expr">${item.expr}</span>
                    <span class="history-item-res">${item.res}</span>
                </div>
                <div class="history-action-icons">
                    <i class="fa-solid fa-arrow-turn-up" title="Insert into calculator" style="color: var(--color-primary);"></i>
                </div>
            `;
            
            // Add click event to load back into calculator
            hDiv.addEventListener("click", () => {
                if (item.type === "calculation") {
                    calcInput.value = item.expr;
                    calcResult.textContent = item.res;
                    autoResizeInput();
                    document.getElementById("nav-calc").click();
                } else {
                    // Chat query -> load query to chatbot
                    chatInput.value = item.expr;
                    chatInput.focus();
                    chatSendBtn.disabled = false;
                    document.getElementById("nav-chat").click();
                }
            });
            
            historyListContainer.appendChild(hDiv);
        });
    }

    clearHistoryBtn.addEventListener("click", () => {
        if (confirm("Are you sure you want to clear your calculation history?")) {
            calcHistory = [];
            localStorage.removeItem("omnimath_history");
            renderHistory();
        }
    });
});
