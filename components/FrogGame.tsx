"use client";
import { useEffect, useRef, useState } from 'react';

const TILE_SIZE = 40;
const ROWS = 13;
const COLS = 13;
const WIDTH = TILE_SIZE * COLS;
const HEIGHT = TILE_SIZE * ROWS;

export default function FrogGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'PLAYING' | 'DEAD' | 'WON'>('PLAYING');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // --- GAME STATE & ENTITIES ---
    let frog = { x: 6 * TILE_SIZE, y: 12 * TILE_SIZE, width: TILE_SIZE - 4, height: TILE_SIZE - 4 };
    
    // Lanes: { y, speed, items: [{x, width}], type }
    const lanes = [
      { y: 1 * TILE_SIZE, speed: 0, items: [], type: 'WIN' }, // Lilly pads
      { y: 2 * TILE_SIZE, speed: 2, items: [{x: 0, width: 120}, {x: 250, width: 120}], type: 'WATER' }, // Logs
      { y: 3 * TILE_SIZE, speed: -1.5, items: [{x: 50, width: 80}, {x: 300, width: 80}], type: 'WATER' },
      { y: 4 * TILE_SIZE, speed: 2.5, items: [{x: 100, width: 100}, {x: 400, width: 100}], type: 'WATER' },
      { y: 5 * TILE_SIZE, speed: 0, items: [], type: 'GRASS' }, // Safe zone
      { y: 6 * TILE_SIZE, speed: 3, items: [{x: 0, width: TILE_SIZE}], type: 'SNAKE' }, // Moving snake lane
      { y: 7 * TILE_SIZE, speed: 0, items: [], type: 'GRASS' }, // Safe zone
      { y: 8 * TILE_SIZE, speed: -3, items: [{x: 100, width: TILE_SIZE}, {x: 350, width: TILE_SIZE}], type: 'ROAD' }, // Cars
      { y: 9 * TILE_SIZE, speed: 2, items: [{x: 50, width: TILE_SIZE}], type: 'ROAD' },
      { y: 10 * TILE_SIZE, speed: -2, items: [{x: 200, width: TILE_SIZE * 2}], type: 'ROAD' }, // Truck
      { y: 11 * TILE_SIZE, speed: 1.5, items: [{x: 0, width: TILE_SIZE}, {x: 250, width: TILE_SIZE}], type: 'ROAD' },
      { y: 12 * TILE_SIZE, speed: 0, items: [], type: 'GRASS' } // Start zone
    ];

    let animationId: number;
    let isDead = false;
    let isWon = false;

    // --- INPUT HANDLING ---
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isDead || isWon) return;
      const step = TILE_SIZE;
      if (e.key === 'ArrowUp' && frog.y > 0) frog.y -= step;
      if (e.key === 'ArrowDown' && frog.y < HEIGHT - TILE_SIZE) frog.y += step;
      if (e.key === 'ArrowLeft' && frog.x > 0) frog.x -= step;
      if (e.key === 'ArrowRight' && frog.x < WIDTH - TILE_SIZE) frog.x += step;
    };
    window.addEventListener('keydown', handleKeyDown);

    // --- GAME LOOP ---
    const update = () => {
      if (isDead || isWon) return;

      // Move lane items
      lanes.forEach(lane => {
        lane.items.forEach(item => {
          item.x += lane.speed;
          if (lane.speed > 0 && item.x > WIDTH) item.x = -item.width;
          if (lane.speed < 0 && item.x + item.width < 0) item.x = WIDTH;
        });
      });

      // Collision Detection
      let onLog = false;
      const currentLane = lanes.find(l => l.y === frog.y);

      if (currentLane) {
        if (currentLane.type === 'WIN') {
          isWon = true;
          setGameState('WON');
        }

        if (currentLane.type === 'ROAD' || currentLane.type === 'SNAKE') {
          currentLane.items.forEach(item => {
            // AABB Collision
            if (frog.x < item.x + item.width && frog.x + frog.width > item.x) {
              isDead = true;
            }
          });
        }

        if (currentLane.type === 'WATER') {
          currentLane.items.forEach(log => {
            if (frog.x + frog.width / 2 > log.x && frog.x + frog.width / 2 < log.x + log.width) {
              onLog = true;
              frog.x += currentLane.speed; // Move frog with the log
            }
          });
          if (!onLog) isDead = true; // Fell in water
        }
      }

      // Keep frog in bounds if on a log
      if (frog.x < 0) frog.x = 0;
      if (frog.x + frog.width > WIDTH) frog.x = WIDTH - frog.width;

      if (isDead) setGameState('DEAD');
    };

    const draw = () => {
      // Clear Canvas
      ctx.fillStyle = '#111';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Draw Lanes
      lanes.forEach(lane => {
        ctx.fillStyle = 
          lane.type === 'WATER' ? '#1E3A8A' : 
          lane.type === 'ROAD' ? '#333' : 
          lane.type === 'WIN' ? '#064E3B' : '#166534'; // Grass
        ctx.fillRect(0, lane.y, WIDTH, TILE_SIZE);

        // Draw items
        lane.items.forEach(item => {
          ctx.fillStyle = 
            lane.type === 'WATER' ? '#78350F' : // Brown Logs
            lane.type === 'SNAKE' ? '#10B981' : // Green Snake
            '#EF4444'; // Red Cars
          ctx.fillRect(item.x, lane.y + 2, item.width, TILE_SIZE - 4);
        });
      });

      // Draw Frog (8-bit style lime square)
      ctx.fillStyle = '#A3E635';
      ctx.fillRect(frog.x + 2, frog.y + 2, frog.width, frog.height);
    };

    const loop = () => {
      update();
      draw();
      animationId = requestAnimationFrame(loop);
    };

    loop();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      cancelAnimationFrame(animationId);
    };
  }, [gameState]);

  const resetGame = () => {
    setGameState('PLAYING');
  };

  return (
    <div className="flex flex-col items-center">
      <h1 className="text-3xl mb-4 text-green-400">8-BIT FROGGER</h1>
      <div className="relative">
        <canvas 
          ref={canvasRef} 
          width={WIDTH} 
          height={HEIGHT} 
          className="border-4 border-white shadow-[0_0_20px_rgba(255,255,255,0.2)]"
        />
        
        {/* Overlays for Death/Win */}
        {gameState === 'DEAD' && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-center p-4">
            <h2 className="text-red-500 text-xl leading-8 mb-6">you are a loser and you died, try again</h2>
            <button onClick={resetGame} className="px-6 py-3 bg-white text-black hover:bg-gray-300 transition-colors uppercase text-sm">
              Restart
            </button>
          </div>
        )}
        
        {gameState === 'WON' && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-center p-4">
            <h2 className="text-yellow-400 text-2xl mb-6">YOU WIN!</h2>
            <button onClick={resetGame} className="px-6 py-3 bg-white text-black hover:bg-gray-300 transition-colors uppercase text-sm">
              Play Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}