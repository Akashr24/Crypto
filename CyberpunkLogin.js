(function () {
    let scale = 1;
    const SCALE_STEP = 0.1;
    const MAX_SCALE = 2.0;
    const MIN_SCALE = 0.5;

    const glassCard = document.getElementById('glass-card');
    const zoomInBtn = document.getElementById('zoom-in');
    const zoomOutBtn = document.getElementById('zoom-out');
    const loginForm = document.getElementById('login-form');
    const loginWrapper = document.getElementById('login-wrapper');
    const cipherWrapper = document.getElementById('cipher-wrapper');
    const canvasContainer = document.getElementById('canvas-container');

    // --- ZOOM CONTROLS ---
    function updateScale() {
        if (glassCard) {
            glassCard.style.setProperty('--scale-factor', scale);
        }
    }

    if (zoomInBtn) {
        zoomInBtn.addEventListener('click', function () {
            if (scale < MAX_SCALE) {
                scale = parseFloat((scale + SCALE_STEP).toFixed(2));
                updateScale();
            }
        });
    }

    if (zoomOutBtn) {
        zoomOutBtn.addEventListener('click', function () {
            if (scale > MIN_SCALE) {
                scale = parseFloat((scale - SCALE_STEP).toFixed(2));
                updateScale();
            }
        });
    }

    // --- DRAGGING LOGIC ---
    let isDragging = false;
    let dragPos = { startX: 0, startY: 0, initialLeft: 0, initialTop: 0 };

    function handleDragStart(e) {
        if (e.target.closest('button') || e.target.closest('a') || e.target.closest('input')) return;
        if (!glassCard) return;

        isDragging = true;
        glassCard.classList.add('dragging');

        const clientX = e.type === 'touchstart' ? e.touches[0].clientX : e.clientX;
        const clientY = e.type === 'touchstart' ? e.touches[0].clientY : e.clientY;

        if (window.getComputedStyle(glassCard).position !== 'absolute') {
            glassCard.style.position = 'absolute';
            glassCard.style.margin = '0';
            glassCard.style.left = glassCard.offsetLeft + 'px';
            glassCard.style.top = glassCard.offsetTop + 'px';
        }

        dragPos = {
            startX: clientX,
            startY: clientY,
            initialLeft: glassCard.offsetLeft,
            initialTop: glassCard.offsetTop
        };
    }

    function handleDrag(e) {
        if (!isDragging || !glassCard) return;
        if (e.cancelable) e.preventDefault();

        const clientX = e.type === 'touchmove' ? e.touches[0].clientX : e.clientX;
        const clientY = e.type === 'touchmove' ? e.touches[0].clientY : e.clientY;

        const diffX = clientX - dragPos.startX;
        const diffY = clientY - dragPos.startY;

        glassCard.style.left = dragPos.initialLeft + diffX + 'px';
        glassCard.style.top = dragPos.initialTop + diffY + 'px';
    }

    function handleDragEnd() {
        if (!isDragging) return;
        isDragging = false;
        if (glassCard) {
            glassCard.classList.remove('dragging');
        }
    }

    if (glassCard) {
        glassCard.addEventListener('mousedown', handleDragStart);
        glassCard.addEventListener('touchstart', handleDragStart);
    }

    document.addEventListener('mousemove', handleDrag);
    document.addEventListener('mouseup', handleDragEnd);
    document.addEventListener('touchmove', handleDrag, { passive: false });
    document.addEventListener('touchend', handleDragEnd);

    // --- LOGIN FORM SUBMIT ---
    if (loginForm) {
        loginForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;

            if (username.trim() && password.trim()) {
                loginWrapper.style.display = 'none';
                cipherWrapper.style.display = 'block';
                if (window.renderPlayfairMatrix) {
                    window.renderPlayfairMatrix();
                }
            }
        });
    }

    // --- THREE.JS BACKGROUND SCENE ---
    if (typeof THREE !== 'undefined' && canvasContainer) {
        const scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x020208, 0.018);

        const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        camera.position.z = 0;

        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        canvasContainer.appendChild(renderer.domElement);

        function createNumberTexture(char) {
            const canvas = document.createElement('canvas');
            canvas.width = 64;
            canvas.height = 64;
            const ctx = canvas.getContext('2d');

            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, 64, 64);

            ctx.font = 'Bold 48px monospace';
            ctx.fillStyle = '#00f0ff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.shadowColor = '#00f0ff';
            ctx.shadowBlur = 10;
            ctx.fillText(char, 32, 32);

            return new THREE.CanvasTexture(canvas);
        }

        const numberTextures = [];
        for (let i = 0; i <= 9; i++) {
            numberTextures.push(createNumberTexture(i.toString()));
        }

        const particleCount = 1200;
        const particleGeometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);

        const tunnelRadius = 12;
        const tunnelLength = 200;

        for (let i = 0; i < particleCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = tunnelRadius + (Math.random() - 0.5) * 4;

            const z = -Math.random() * tunnelLength;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;

            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;

            const mixRatio = Math.random();
            colors[i * 3] = THREE.MathUtils.lerp(0.0, 0.44, mixRatio);
            colors[i * 3 + 1] = THREE.MathUtils.lerp(0.94, 0.0, mixRatio);
            colors[i * 3 + 2] = 1.0;
        }

        particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const particleMaterial = new THREE.PointsMaterial({
            size: 1.2,
            map: numberTextures[Math.floor(Math.random() * numberTextures.length)],
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            vertexColors: true
        });

        const particleSystem = new THREE.Points(particleGeometry, particleMaterial);
        scene.add(particleSystem);

        const lightningCount = 6;
        const lightningGroup = new THREE.Group();
        scene.add(lightningGroup);

        function createLightningPath() {
            const points = [];
            const segments = 12;
            let currentZ = 0;
            let currentAngle = Math.random() * Math.PI * 2;

            for (let i = 0; i <= segments; i++) {
                currentAngle += (Math.random() - 0.5) * 0.5;
                const r = tunnelRadius - 0.5 + (Math.random() - 0.5) * 1.5;

                const x = Math.cos(currentAngle) * r;
                const y = Math.sin(currentAngle) * r;
                const z = currentZ;

                points.push(new THREE.Vector3(x, y, z));
                currentZ -= tunnelLength / segments;
            }
            return points;
        }

        const lightningMaterials = [];
        for (let i = 0; i < lightningCount; i++) {
            const points = createLightningPath();
            const geometry = new THREE.BufferGeometry().setFromPoints(points);

            const mat = new THREE.LineBasicMaterial({
                color: Math.random() > 0.5 ? 0x00f0ff : 0x7000ff,
                transparent: true,
                opacity: Math.random() * 0.8 + 0.2,
                linewidth: 2
            });

            lightningMaterials.push(mat);
            const line = new THREE.Line(geometry, mat);
            lightningGroup.add(line);
        }

        let mouseX = 0;
        let mouseY = 0;

        function handleMouseMove(e) {
            mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
            mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
        }
        window.addEventListener('mousemove', handleMouseMove);

        const speed = 0.6;
        let animationFrameId;

        function animate() {
            animationFrameId = requestAnimationFrame(animate);

            const posAttr = particleGeometry.attributes.position;
            for (let i = 0; i < particleCount; i++) {
                let z = posAttr.getZ(i);
                z += speed;

                if (z > 5) {
                    z = -tunnelLength;
                }
                posAttr.setZ(i, z);
            }
            posAttr.needsUpdate = true;

            particleSystem.rotation.z += 0.002;
            lightningGroup.rotation.z -= 0.001;

            lightningMaterials.forEach((mat) => {
                if (Math.random() > 0.7) {
                    mat.opacity = Math.random() * 0.9 + 0.1;
                }
            });

            camera.position.x += (mouseX * 1.5 - camera.position.x) * 0.05;
            camera.position.y += (-mouseY * 1.5 - camera.position.y) * 0.05;
            camera.lookAt(0, 0, -50);

            renderer.render(scene, camera);
        }

        animate();

        window.addEventListener('resize', function () {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }
})();
