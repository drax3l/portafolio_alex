/**
 * ==============================================================================
 * Perlin Noise Implementation
 * Based on Alex's Cálculo 2 research on Perlin Noise.
 * 
 * This is a mathematically correct implementation of Ken Perlin's Improved Noise
 * (2002) adapted for 2D, utilizing a permutation table, the 6t^5 - 15t^4 + 10t^3
 * fade curve, dot products of distance and gradient vectors, and linear
 * interpolation to generate smooth, continuous, C2-continuous pseudo-random
 * gradients.
 * ==============================================================================
 */

(function () {
    'use strict';

    // The permutation table (256 entries, doubled to 512 to avoid index wrapping)
    const P = new Uint8Array(512);
    const p = new Uint8Array(256);

    // Initialize the base permutation array with 0-255
    for (let i = 0; i < 256; i++) {
        p[i] = i;
    }

    /**
     * Simple Linear Congruential Generator (LCG) for deterministic shuffling
     * based on a seed.
     */
    class PRNG {
        constructor(seed) {
            this.seed = seed % 2147483647;
            if (this.seed <= 0) this.seed += 2147483646;
        }

        next() {
            this.seed = (this.seed * 16807) % 2147483647;
            return this.seed;
        }

        nextFloat() {
            return (this.next() - 1) / 2147483646;
        }
    }

    /**
     * Shuffles the permutation table deterministically based on the provided seed.
     * Uses the Fisher-Yates shuffle algorithm.
     *
     * @param {number} value - The numeric seed for the PRNG.
     */
    function seed(value) {
        const prng = new PRNG(value);
        
        // Fisher-Yates shuffle
        for (let i = 255; i > 0; i--) {
            const j = Math.floor(prng.nextFloat() * (i + 1));
            const temp = p[i];
            p[i] = p[j];
            p[j] = temp;
        }

        // Double the permutation table to 512 entries to avoid out-of-bounds errors 
        // when adding coordinates.
        for (let i = 0; i < 512; i++) {
            P[i] = p[i & 255];
        }
    }

    // Initialize with a default seed
    seed(0);

    /**
     * The fade function: f(t) = 6t^5 - 15t^4 + 10t^3
     * This provides C2 continuity (second derivative is zero at boundaries 0 and 1).
     * 
     * @param {number} t - The relative distance coordinate within the cell [0, 1].
     * @returns {number} The eased/faded coordinate.
     */
    function fade(t) {
        return t * t * t * (t * (t * 6 - 15) + 10);
    }

    /**
     * Linear interpolation (Lerp).
     * 
     * @param {number} t - The interpolation weight [0, 1].
     * @param {number} a - The starting value.
     * @param {number} b - The ending value.
     * @returns {number} The interpolated value.
     */
    function lerp(t, a, b) {
        return a + t * (b - a);
    }

    /**
     * Computes the dot product of the distance vector and the gradient vector 
     * derived from the hashed permutation table value.
     * For 2D, the gradients are (1,1), (-1,1), (1,-1), (-1,-1).
     * 
     * @param {number} hash - The hashed value from the permutation table.
     * @param {number} x - The x distance component from the grid corner.
     * @param {number} y - The y distance component from the grid corner.
     * @returns {number} The dot product.
     */
    function grad(hash, x, y) {
        const h = hash & 3; // Take the lower 2 bits to pick one of 4 directions
        switch(h) {
            case 0: return x + y;
            case 1: return -x + y;
            case 2: return x - y;
            case 3: return -x - y;
            default: return 0; // unreachable
        }
    }

    /**
     * Computes 2D Improved Perlin Noise for a given point (x, y).
     * 
     * @param {number} x - The x coordinate.
     * @param {number} y - The y coordinate.
     * @returns {number} Noise value in the range [-1.0, 1.0].
     */
    function perlin2D(x, y) {
        // 1. Find unit grid cell containing the point
        // Using bitwise AND 255 wraps the coordinate to [0, 255]
        const X = Math.floor(x) & 255;
        const Y = Math.floor(y) & 255;

        // 2. Find relative (fractional) x, y of point in the cell
        x -= Math.floor(x);
        y -= Math.floor(y);

        // 3. Compute fade curves for x, y
        const u = fade(x);
        const v = fade(y);

        // 4. Hash coordinates of the 4 square corners
        const A = P[X] + Y;
        const AA = P[A];
        const AB = P[A + 1];
        
        const B = P[X + 1] + Y;
        const BA = P[B];
        const BB = P[B + 1];

        // 5. Compute dot products of gradient vectors & distance vectors,
        // and 6. Interpolate between them using the fade curve (u, v)
        const res = lerp(v,
            lerp(u, grad(P[AA], x, y), grad(P[BA], x - 1, y)),
            lerp(u, grad(P[AB], x, y - 1), grad(P[BB], x - 1, y - 1))
        );

        // Return value is guaranteed to be within [-1, 1] due to the selected gradients.
        return res;
    }

    /**
     * Computes Fractal Brownian Motion (fBm) using Perlin Noise octaves.
     * This superimposes noise at varying frequencies and amplitudes.
     * 
     * @param {number} x - The x coordinate.
     * @param {number} y - The y coordinate.
     * @param {number} octaves - Number of noise layers (typically 4-8).
     * @param {number} persistence - How much the amplitude changes per octave (usually < 1.0).
     * @param {number} lacunarity - How much the frequency changes per octave (usually > 1.0).
     * @returns {number} Normalized noise value in the range [-1.0, 1.0].
     */
    function octavePerlin2D(x, y, octaves, persistence, lacunarity) {
        let total = 0;
        let frequency = 1;
        let amplitude = 1;
        let maxValue = 0; // Used for normalizing the result to [-1, 1]

        for (let i = 0; i < octaves; i++) {
            total += perlin2D(x * frequency, y * frequency) * amplitude;
            maxValue += amplitude;
            
            amplitude *= persistence;
            frequency *= lacunarity;
        }

        return total / maxValue;
    }

    // 8. Export as global `PerlinNoise` object on `window`
    window.PerlinNoise = {
        perlin2D: perlin2D,
        octavePerlin2D: octavePerlin2D,
        seed: seed
    };

})();
