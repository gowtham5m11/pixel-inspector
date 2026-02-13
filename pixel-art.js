document.addEventListener('DOMContentLoaded', () => {
    const imageLoader = document.getElementById('imageLoader');
    const pixelCanvas = document.getElementById('pixelCanvas');
    const mainContent = document.querySelector('.main-content');
    const ctx = pixelCanvas.getContext('2d', { willReadFrequently: true });
    const imageSizeEl = document.getElementById('imageSize');
    const colorPaletteEl = document.getElementById('colorPalette');
    const hoverColorEl = document.getElementById('hoverColor');
    const zoomSlider = document.getElementById('zoomSlider');
    const zoomValue = document.getElementById('zoomValue');
    const viewOptions = document.getElementById('viewOptions');
    const colorPaletteHeader = document.getElementById('colorPaletteHeader');
    const navArrows = document.getElementById('nav-arrows');

    let originalImage = null;
    let currentScale = 1;
    let isPanning = false;
    let lastPanPosition = { x: 0, y: 0 };
    let lastHoveredPixel = { x: -1, y: -1 };

    // Use requestAnimationFrame for smooth hover effect
    let animationFrameId;

    imageLoader.addEventListener('change', handleImage, false);
    zoomSlider.addEventListener('input', (e) => {
        currentScale = parseInt(e.target.value, 10);
        zoomValue.textContent = currentScale;
        drawScaledImage();
    });

    function handleImage(e) {
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                // Set canvas dimensions to match the image
                originalImage = img;
                currentScale = 1;
                zoomSlider.value = 1;
                zoomValue.textContent = 1;
                drawScaledImage();
                // Analyze the pixels
                navArrows.style.display = 'grid';
                analyzeImage(img.width, img.height);
            };
            img.src = event.target.result;
        };
        if (e.target.files[0]) {
            reader.readAsDataURL(e.target.files[0]);
        }
    }

    function drawScaledImage() {
        if (!originalImage) return;

        const imgWidth = originalImage.width;
        const imgHeight = originalImage.height;

        pixelCanvas.width = imgWidth * currentScale;
        pixelCanvas.height = imgHeight * currentScale;

        // Disable smoothing to keep pixels sharp
        ctx.imageSmoothingEnabled = false;

        // Draw the image scaled up
        ctx.drawImage(originalImage, 0, 0, imgWidth, imgHeight, 0, 0, pixelCanvas.width, pixelCanvas.height);

        // Redraw hover border if a pixel is being hovered
        if (lastHoveredPixel.x !== -1) {
            drawHoverBorder(lastHoveredPixel.x, lastHoveredPixel.y);
        }
    }

    function drawHoverBorder(pixelX, pixelY) {
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.lineWidth = 1;
        // Use integer coordinates to avoid anti-aliasing on the border
        const x = Math.floor(pixelX * currentScale);
        const y = Math.floor(pixelY * currentScale);
        const size = Math.ceil(currentScale);

        ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
    }

    function analyzeImage(width, height) {
        // Display image size
        imageSizeEl.textContent = `Size: ${width}px x ${height}px`;

        const imageData = ctx.getImageData(0, 0, pixelCanvas.width, pixelCanvas.height);
        const data = imageData.data;
        const uniqueColors = new Set();

        // Loop through each pixel to find unique colors
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const hex = rgbToHex(r, g, b);
            uniqueColors.add(hex);
        }

        // Display the color palette
        displayPalette(uniqueColors);
        viewOptions.style.display = 'block';
        colorPaletteHeader.style.display = 'block';
    }

    function displayPalette(colors) {
        colorPaletteEl.innerHTML = ''; // Clear previous palette
        const sortedColors = Array.from(colors).sort();

        sortedColors.forEach(color => {
            const colorItem = document.createElement('div');
            colorItem.className = 'color-item';

            const swatch = document.createElement('div');
            swatch.className = 'color-swatch';
            swatch.style.backgroundColor = color;

            const code = document.createElement('span');
            code.textContent = color;

            colorItem.appendChild(swatch);
            colorItem.appendChild(code);
            colorPaletteEl.appendChild(colorItem);
        });
    }

    // Helper to convert RGB to Hex
    function rgbToHex(r, g, b) {
        return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
    }

    function handleMouseMove(e) {
        if (isPanning) {
            const dx = e.clientX - lastPanPosition.x;
            const dy = e.clientY - lastPanPosition.y;
            mainContent.scrollLeft -= dx;
            mainContent.scrollTop -= dy;
            lastPanPosition = { x: e.clientX, y: e.clientY };
            return; // Don't process hover if panning
        }

        const rect = pixelCanvas.getBoundingClientRect();
        const canvasX = e.clientX - rect.left;
        const canvasY = e.clientY - rect.top;

        // Adjust coordinates for canvas scaling
        const pixelX = Math.floor(canvasX / currentScale);
        const pixelY = Math.floor(canvasY / currentScale);

        // Check if mouse is within the image bounds
        if (pixelX < 0 || pixelX >= originalImage.width || pixelY < 0 || pixelY >= originalImage.height) {
            handleMouseOut();
            return;
        }

        if (pixelX !== lastHoveredPixel.x || pixelY !== lastHoveredPixel.y) {
            lastHoveredPixel = { x: pixelX, y: pixelY };
            
            // Redraw with new hover border
            drawScaledImage();

            const pixelData = ctx.getImageData(canvasX, canvasY, 1, 1).data;
            const hex = rgbToHex(pixelData[0], pixelData[1], pixelData[2]);

            hoverColorEl.textContent = hex;
            hoverColorEl.style.display = 'block';
        }

        hoverColorEl.style.left = `${e.clientX + 15}px`;
        hoverColorEl.style.top = `${e.clientY + 15}px`;
    }

    function handleMouseOut() {
        if (lastHoveredPixel.x !== -1) {
            lastHoveredPixel = { x: -1, y: -1 };
            drawScaledImage(); // Redraw to remove the border
        }
        hoverColorEl.style.display = 'none';
    }

    // Handle mouse hover on canvas
    pixelCanvas.addEventListener('mousemove', handleMouseMove);
    pixelCanvas.addEventListener('mouseout', handleMouseOut);

    // Panning listeners
    pixelCanvas.addEventListener('mousedown', (e) => {
        isPanning = true;
        lastPanPosition = { x: e.clientX, y: e.clientY };
        pixelCanvas.classList.add('grabbing');
    });
    window.addEventListener('mouseup', () => {
        isPanning = false;
        pixelCanvas.classList.remove('grabbing');
    });

    // Keyboard shortcuts for zooming
    window.addEventListener('keydown', (e) => {
        if (!originalImage) return; // Do nothing if no image is loaded

        let newScale = currentScale;
        if (e.key === '+' || e.key === '=') {
            e.preventDefault(); // Prevent browser zoom
            newScale = Math.min(20, currentScale + 1);
        } else if (e.key === '-') {
            e.preventDefault(); // Prevent browser zoom
            newScale = Math.max(1, currentScale - 1);
        }

        if (newScale !== currentScale) {
            currentScale = newScale;
            zoomSlider.value = currentScale;
            zoomValue.textContent = currentScale;
            drawScaledImage();
        }
    });

    // Arrow navigation listeners
    navArrows.addEventListener('click', (e) => {
        const scrollAmount = 50;
        const button = e.target.closest('.arrow'); // Find the button element
        if (!button) return; // Exit if the click was not on a button

        const targetId = button.id;
        if (targetId === 'arrow-up') {
            mainContent.scrollTop -= scrollAmount;
        } else if (targetId === 'arrow-down') {
            mainContent.scrollTop += scrollAmount;
        } else if (targetId === 'arrow-left') {
            mainContent.scrollLeft -= scrollAmount;
        } else if (targetId === 'arrow-right') {
            mainContent.scrollLeft += scrollAmount;
        }
    });
});