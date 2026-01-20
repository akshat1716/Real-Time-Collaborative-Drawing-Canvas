import type { Point } from '../types/types';

/**
 * Implements the Ramer-Douglas-Peucker algorithm for path simplification.
 * Reduces the number of points in a curve while maintaining its shape.
 */
export class PathSimplifier {
    /**
     * Simplifies a path using Ramer-Douglas-Peucker algorithm.
     * @param points Array of points to simplify
     * @param tolerance Perpendicular distance tolerance (higher means more simplification)
     * @returns Simplified array of points
     */
    public static simplify(points: { x: number; y: number }[], tolerance: number = 2): { x: number; y: number }[] {
        if (points.length <= 2) return points;

        const sqTolerance = tolerance * tolerance;
        return this.simplifyDouglasPeucker(points, sqTolerance);
    }

    private static simplifyDouglasPeucker(points: { x: number; y: number }[], sqTolerance: number): { x: number; y: number }[] {
        const last = points.length - 1;
        const simplified: { x: number; y: number }[] = [points[0]];
        this.simplifyDPStep(points, 0, last, sqTolerance, simplified);
        simplified.push(points[last]);
        return simplified;
    }

    private static simplifyDPStep(
        points: { x: number; y: number }[],
        first: number,
        last: number,
        sqTolerance: number,
        simplified: { x: number; y: number }[]
    ) {
        let maxSqDist = sqTolerance;
        let index = 0;

        for (let i = first + 1; i < last; i++) {
            const sqDist = this.getSqSegDist(points[i], points[first], points[last]);
            if (sqDist > maxSqDist) {
                index = i;
                maxSqDist = sqDist;
            }
        }

        if (maxSqDist > sqTolerance) {
            if (index - first > 1) {
                this.simplifyDPStep(points, first, index, sqTolerance, simplified);
            }
            simplified.push(points[index]);
            if (last - index > 1) {
                this.simplifyDPStep(points, index, last, sqTolerance, simplified);
            }
        }
    }

    private static getSqSegDist(
        p: { x: number; y: number },
        p1: { x: number; y: number },
        p2: { x: number; y: number }
    ): number {
        let x = p1.x;
        let y = p1.y;
        let dx = p2.x - x;
        let dy = p2.y - y;

        if (dx !== 0 || dy !== 0) {
            const t = ((p.x - x) * dx + (p.y - y) * dy) / (dx * dx + dy * dy);
            if (t > 1) {
                x = p2.x;
                y = p2.y;
            } else if (t > 0) {
                x += dx * t;
                y += dy * t;
            }
        }

        dx = p.x - x;
        dy = p.y - y;

        return dx * dx + dy * dy;
    }
}
