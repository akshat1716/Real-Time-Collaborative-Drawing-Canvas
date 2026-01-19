import React from 'react';

interface RemoteCursorProps {
    x: number;
    y: number;
    color: string;
    userName?: string;
}

export const RemoteCursor: React.FC<RemoteCursorProps> = ({ x, y, color, userName }) => {
    return (
        <div
            className="absolute top-0 left-0 pointer-events-none transition-transform duration-100 ease-linear z-50"
            style={{ transform: `translateX(${x}px) translateY(${y}px)` }}
        >
            <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                style={{ color }}
            >
                <path
                    d="M5.65376 12.3673H5.46026L5.31717 12.4976L0.500002 16.8829L0.500002 1.19138L18.4116 11.2335L12.1818 12.3673H5.65376Z"
                    fill="currentColor"
                    stroke="white"
                />
            </svg>
            {userName && (
                <div
                    className="absolute left-4 top-4 px-2 py-1 rounded-full text-xs font-bold text-white whitespace-nowrap shadow-sm"
                    style={{ backgroundColor: color }}
                >
                    {userName}
                </div>
            )}
        </div>
    );
};
