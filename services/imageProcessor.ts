
const LOGO_HEIGHT = 60;
const LOGO_TEXT = 'Stampex2025';
const BORDER_DETECTION_TOLERANCE = 30; // How close to black a pixel must be to be considered part of a black border.

/**
 * Checks if a color is black or near-black within a given tolerance.
 * @param r - Red channel value (0-255)
 * @param g - Green channel value (0-255)
 * @param b - Blue channel value (0-255)
 * @param tolerance - The maximum value for R, G, and B to be considered "black".
 * @returns True if the color is within the black tolerance.
 */
function isBlack(r: number, g: number, b: number, tolerance = BORDER_DETECTION_TOLERANCE): boolean {
    return r < tolerance && g < tolerance && b < tolerance;
}

/**
 * A simple non-recursive flood fill algorithm to replace a target color on a canvas.
 * @param ctx - The 2D rendering context of the canvas to modify.
 * @param x - The starting x-coordinate for the fill.
 * @param y - The starting y-coordinate for the fill.
 * @param fillColor - The new color to apply as an [R, G, B, A] array.
 */
function floodFill(ctx: CanvasRenderingContext2D, x: number, y: number, fillColor: [number, number, number, number]) {
    const imageData = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
    const { width, height, data } = imageData;
    const stack: [number, number][] = [[x, y]];
    const startIndex = (y * width + x) * 4;
    const startR = data[startIndex];
    const startG = data[startIndex + 1];
    const startB = data[startIndex + 2];

    // If the start color is already the fill color, there's nothing to do.
    if (startR === fillColor[0] && startG === fillColor[1] && startB === fillColor[2]) {
        return;
    }

    // Only proceed if the starting pixel is within the black tolerance.
    if (!isBlack(startR, startG, startB)) {
        return;
    }

    while (stack.length) {
        const [cx, cy] = stack.pop()!;
        if (cx < 0 || cx >= width || cy < 0 || cy >= height) continue;

        const currentIndex = (cy * width + cx) * 4;
        const currentR = data[currentIndex];
        const currentG = data[currentIndex + 1];
        const currentB = data[currentIndex + 2];

        // If the current pixel is within the black tolerance, replace it and check its neighbors.
        if (isBlack(currentR, currentG, currentB)) {
            data[currentIndex] = fillColor[0];
            data[currentIndex + 1] = fillColor[1];
            data[currentIndex + 2] = fillColor[2];
            data[currentIndex + 3] = fillColor[3];

            stack.push([cx + 1, cy]);
            stack.push([cx - 1, cy]);
            stack.push([cx, cy + 1]);
            stack.push([cx, cy - 1]);
        }
    }
    ctx.putImageData(imageData, 0, 0);
}


/**
 * Processes a base64 encoded image for printing by correcting the border,
 * stitching a logo, and rotating it.
 * @param base64Image - The source image in base64 data URL format.
 * @returns A promise that resolves with the processed image as a base64 data URL.
 */
export function prepareImageForPrinting(base64Image: string): Promise<string> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            // Step 1: Border Correction
            const borderCanvas = document.createElement('canvas');
            borderCanvas.width = img.width;
            borderCanvas.height = img.height;
            const borderCtx = borderCanvas.getContext('2d');
            if (!borderCtx) return reject('Could not get canvas context for border correction');
            
            borderCtx.drawImage(img, 0, 0);

            // Check top-left corner pixel to see if a black border exists.
            const pixelData = borderCtx.getImageData(0, 0, 1, 1).data;
            if (isBlack(pixelData[0], pixelData[1], pixelData[2])) {
                // If black, flood-fill from all four corners with white to replace the border.
                const whiteColor: [number, number, number, number] = [255, 255, 255, 255];
                floodFill(borderCtx, 0, 0, whiteColor);
                floodFill(borderCtx, borderCanvas.width - 1, 0, whiteColor);
                floodFill(borderCtx, 0, borderCanvas.height - 1, whiteColor);
                floodFill(borderCtx, borderCanvas.width - 1, borderCanvas.height - 1, whiteColor);
            }

            // Step 2: Stitch Logo
            const stitchCanvas = document.createElement('canvas');
            stitchCanvas.width = borderCanvas.width;
            stitchCanvas.height = borderCanvas.height + LOGO_HEIGHT;
            const stitchCtx = stitchCanvas.getContext('2d');
            if (!stitchCtx) return reject('Could not get canvas context for stitching');

            // Add a white background for the entire composite image.
            stitchCtx.fillStyle = 'white';
            stitchCtx.fillRect(0, 0, stitchCanvas.width, stitchCanvas.height);
            
            // Draw the (potentially border-corrected) stamp image.
            stitchCtx.drawImage(borderCanvas, 0, 0);

            // Draw the logo text underneath.
            stitchCtx.font = 'bold 32px sans-serif';
            stitchCtx.fillStyle = 'black';
            stitchCtx.textAlign = 'center';
            stitchCtx.textBaseline = 'middle';
            stitchCtx.fillText(LOGO_TEXT, stitchCanvas.width / 2, borderCanvas.height + LOGO_HEIGHT / 2);

            // Step 3: Rotation
            const finalCanvas = document.createElement('canvas');
            finalCanvas.width = stitchCanvas.width;
            finalCanvas.height = stitchCanvas.height;
            const finalCtx = finalCanvas.getContext('2d');
            if (!finalCtx) return reject('Could not get canvas context for rotation');

            // Translate to the center, rotate 180 degrees, then translate back.
            finalCtx.translate(finalCanvas.width / 2, finalCanvas.height / 2);
            finalCtx.rotate(Math.PI); // 180 degrees in radians
            finalCtx.translate(-finalCanvas.width / 2, -finalCanvas.height / 2);

            // Draw the stitched image onto the rotated context.
            finalCtx.drawImage(stitchCanvas, 0, 0);

            resolve(finalCanvas.toDataURL('image/jpeg'));
        };
        img.onerror = (err) => reject(`Failed to load image for processing: ${err}`);
        img.src = base64Image;
    });
}
