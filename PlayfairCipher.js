(function () {
    const keyInput = document.getElementById('key');
    const inputText = document.getElementById('inputText');
    const encryptBtn = document.getElementById('encrypt-btn');
    const decryptBtn = document.getElementById('decrypt-btn');
    const clearBtn = document.getElementById('clear-btn');
    const copyBtn = document.getElementById('copy-btn');
    const logoutBtn = document.getElementById('logout-btn');

    const statusEl = document.getElementById('status');
    const resultDisplay = document.getElementById('result-display');
    const matrixGrid = document.getElementById('matrix-grid');
    const pairsContainer = document.getElementById('pairs-container');
    const stepsContainer = document.getElementById('steps-container');

    const loginWrapper = document.getElementById('login-wrapper');
    const cipherWrapper = document.getElementById('cipher-wrapper');

    function cleanText(text) {
        return text
            .toUpperCase()
            .replace(/[^A-Z]/g, '')
            .replace(/J/g, 'I');
    }

    function createMatrix(secretKey) {
        const alphabet = 'ABCDEFGHIKLMNOPQRSTUVWXYZ';
        let characters = '';
        const cleanedKey = cleanText(secretKey);
        const combined = cleanedKey + alphabet;
        const used = new Set();

        for (let char of combined) {
            if (!used.has(char)) {
                used.add(char);
                characters += char;
            }
        }

        const grid = [];
        for (let row = 0; row < 5; row++) {
            grid.push(characters.slice(row * 5, row * 5 + 5).split(''));
        }
        return grid;
    }

    function renderMatrixGrid() {
        if (!matrixGrid) return;
        const secretKey = keyInput ? keyInput.value : 'MONARCHY';
        const grid = createMatrix(secretKey);

        matrixGrid.innerHTML = '';
        for (let row = 0; row < 5; row++) {
            for (let col = 0; col < 5; col++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.textContent = grid[row][col];
                matrixGrid.appendChild(cell);
            }
        }
    }

    window.renderPlayfairMatrix = renderMatrixGrid;

    if (keyInput) {
        keyInput.addEventListener('input', renderMatrixGrid);
    }

    function getPositions(grid) {
        const positions = {};
        for (let r = 0; r < 5; r++) {
            for (let c = 0; c < 5; c++) {
                positions[grid[r][c]] = { row: r, col: c };
            }
        }
        return positions;
    }

    function prepareText(text) {
        const cleaned = cleanText(text);
        const digraphs = [];
        let i = 0;

        while (i < cleaned.length) {
            const first = cleaned[i];
            const second = cleaned[i + 1];

            if (!second) {
                digraphs.push(first + 'X');
                i++;
                continue;
            }

            if (first === second) {
                digraphs.push(first + 'X');
                i++;
                continue;
            }

            digraphs.push(first + second);
            i += 2;
        }

        return digraphs;
    }

    function transformPair(pair, grid, decrypt = false) {
        const positions = getPositions(grid);
        const first = positions[pair[0]];
        const second = positions[pair[1]];

        let res = '';
        let rule = '';

        if (first.row === second.row) {
            const shift = decrypt ? -1 : 1;
            const newFirstCol = (first.col + shift + 5) % 5;
            const newSecondCol = (second.col + shift + 5) % 5;

            res = grid[first.row][newFirstCol] + grid[second.row][newSecondCol];
            rule = decrypt ? 'Same row → move left' : 'Same row → move right';
        } else if (first.col === second.col) {
            const shift = decrypt ? -1 : 1;
            const newFirstRow = (first.row + shift + 5) % 5;
            const newSecondRow = (second.row + shift + 5) % 5;

            res = grid[newFirstRow][first.col] + grid[newSecondRow][second.col];
            rule = decrypt ? 'Same column → move up' : 'Same column → move down';
        } else {
            res = grid[first.row][second.col] + grid[second.row][first.col];
            rule = 'Rectangle → swap columns';
        }

        return { result: res, rule };
    }

    function setStatus(message, isError = false) {
        if (!statusEl) return;
        if (!message) {
            statusEl.style.display = 'none';
            statusEl.textContent = '';
            return;
        }
        statusEl.style.display = 'block';
        statusEl.textContent = message;
        if (isError) {
            statusEl.classList.add('error');
        } else {
            statusEl.classList.remove('error');
        }
    }

    function processCipher(decrypt = false) {
        const key = keyInput.value;
        const text = inputText.value;

        if (!key.trim()) {
            setStatus('Please enter a secret key.', true);
            return;
        }

        if (!text.trim()) {
            setStatus('Please enter some text.', true);
            return;
        }

        const grid = createMatrix(key);
        renderMatrixGrid();

        const digraphs = prepareText(text);

        pairsContainer.innerHTML = '';
        if (digraphs.length === 0) {
            pairsContainer.innerHTML = '<span>No text processed yet.</span>';
        } else {
            digraphs.forEach(pair => {
                const span = document.createElement('span');
                span.className = 'pair';
                span.textContent = pair;
                pairsContainer.appendChild(span);
            });
        }

        let output = '';
        stepsContainer.innerHTML = '';

        digraphs.forEach((pair, idx) => {
            const transformation = transformPair(pair, grid, decrypt);
            output += transformation.result;

            const stepDiv = document.createElement('div');
            stepDiv.className = 'step';

            const numDiv = document.createElement('div');
            numDiv.className = 'step-number';
            numDiv.textContent = String(idx + 1).padStart(2, '0');

            const pairDiv = document.createElement('div');
            pairDiv.className = 'step-pair';
            pairDiv.textContent = pair;

            const ruleDiv = document.createElement('div');
            ruleDiv.className = 'step-rule';
            ruleDiv.textContent = transformation.rule;

            const outDiv = document.createElement('div');
            outDiv.className = 'step-output';
            outDiv.textContent = transformation.result;

            stepDiv.appendChild(numDiv);
            stepDiv.appendChild(pairDiv);
            stepDiv.appendChild(ruleDiv);
            stepDiv.appendChild(outDiv);

            stepsContainer.appendChild(stepDiv);
        });

        resultDisplay.textContent = output;
        setStatus(
            `${decrypt ? 'Decryption' : 'Encryption'} completed successfully. ${digraphs.length} digraph(s) processed.`,
            false
        );
    }

    if (encryptBtn) {
        encryptBtn.addEventListener('click', function () {
            processCipher(false);
        });
    }

    if (decryptBtn) {
        decryptBtn.addEventListener('click', function () {
            processCipher(true);
        });
    }

    if (clearBtn) {
        clearBtn.addEventListener('click', function () {
            inputText.value = '';
            resultDisplay.textContent = '—';
            pairsContainer.innerHTML = '<span>No text processed yet.</span>';
            stepsContainer.innerHTML = '<div>Run encryption or decryption to see the steps.</div>';
            setStatus('', false);
        });
    }

    if (copyBtn) {
        copyBtn.addEventListener('click', async function () {
            const resText = resultDisplay.textContent;
            if (resText === '—' || !resText) {
                setStatus('There is no result to copy.', true);
                return;
            }

            try {
                await navigator.clipboard.writeText(resText);
                setStatus('Result copied to clipboard.', false);
            } catch {
                setStatus('Unable to copy the result.', true);
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', function () {
            cipherWrapper.style.display = 'none';
            loginWrapper.style.display = 'block';
        });
    }

    // Initial matrix render
    renderMatrixGrid();
})();
