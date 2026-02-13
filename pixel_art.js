const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const sizeEl = document.getElementById('size');
const colorsEl = document.getElementById('colors');
const clearButton = document.getElementById('clear-button');
const colorPicker = document.getElementById('color-picker');

const imageUrl = '29724bea77050ea1bbc34135285a9a7d.jpg';

const img = new Image();
img.crossOrigin = 'Anonymous';
img.src = imageUrl;

let selectedColor = '#000000';
let isDrawing = false;
const pixelSize = 10;
const canvasSize = 375;

img.onload = () => {
    canvas.width = canvasSize;
    canvas.height = canvasSize;

    ctx.drawImage(img, 0, 0, canvasSize, canvasSize);

    const imageData = ctx.getImageData(0, 0, canvasSize, canvasSize).data;
    const uniqueColors = new Set();

    for (let y = 0; y < canvasSize; y += pixelSize) {
        for (let x = 0; x < canvasSize; x += pixelSize) {
            const i = (y * canvasSize + x) * 4;
            const r = imageData[i];
            const g = imageData[i + 1];
            const b = imageData[i + 2];
            const color = `rgb(${r}, ${g}, ${b})`;

            uniqueColors.add(color);

            ctx.fillStyle = color;
            ctx.fillRect(x, y, pixelSize, pixelSize);
        }
    }

    sizeEl.textContent = `${canvasSize} x ${canvasSize}`;

    uniqueColors.forEach(color => {
        const li = document.createElement('li');
        const colorBox = document.createElement('div');
        colorBox.className = 'color-box';
        colorBox.style.backgroundColor = color;
        li.appendChild(colorBox);
        li.appendChild(document.createTextNode(color));
        colorsEl.appendChild(li);
    });
};

img.onerror = () => {
    console.error('Error loading image. Make sure the image is in the same directory and the file name is correct.');
    alert('Error loading image. Make sure the image is in the same directory and the file name is correct.');
};

function drawPixel(e) {
    if (!isDrawing) return;

    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / pixelSize) * pixelSize;
    const y = Math.floor((e.clientY - rect.top) / pixelSize) * pixelSize;

    ctx.fillStyle = selectedColor;
    ctx.fillRect(x, y, pixelSize, pixelSize);
}

canvas.addEventListener('mousedown', (e) => {
    isDrawing = true;
    drawPixel(e);
});

canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(e.clientX - rect.left);
    const y = Math.floor(e.clientY - rect.top);

    const pixelData = ctx.getImageData(x, y, 1, 1).data;
    const color = `rgb(${pixelData[0]}, ${pixelData[1]}, ${pixelData[2]})`;

    canvas.title = color;
    drawPixel(e);
});

window.addEventListener('mouseup', () => {
    isDrawing = false;
});

colorsEl.addEventListener('click', (e) => {
    if (e.target.classList.contains('color-box')) {
        selectedColor = e.target.style.backgroundColor;
    }
});

clearButton.addEventListener('click', () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
});

colorPicker.addEventListener('input', (e) => {
    selectedColor = e.target.value;
});