/**
 * Utility to play a "streak increase" celebration sound using the Web Audio API.
 * This mimics the most popular and universally recognized streak sound
 * (a fast, bright, plucky marimba-like ascending major arpeggio).
 */

// Cache the AudioContext so we don't hit the 6-context mobile connection limit
let audioCtx: AudioContext | null = null;

export function playSuccessSound() {
  try {
    const windowAudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!windowAudioContext) return;
    
    if (!audioCtx) {
      audioCtx = new windowAudioContext();
    }

    // Required for strict mobile browsers (iOS Safari): 
    // The context often starts in a 'suspended' state and MUST be "resumed" inside a user interaction.
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    const ctx = audioCtx;

    // Create a master gain for overall volume control
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.6;
    masterGain.connect(ctx.destination);
    
    // Plucky, percussive sound similar to a marimba or xylophone
    const playPluck = (
      frequency: number, 
      startTime: number, 
      duration: number, 
      type: OscillatorType = "sine",
      isSparkle: boolean = false
    ) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(frequency, ctx.currentTime + startTime);

      // Sharp attack, fast exponential decay for that "plumb/pluck" effect
      gainNode.gain.setValueAtTime(0, ctx.currentTime + startTime);
      gainNode.gain.linearRampToValueAtTime(isSparkle ? 0.2 : 1.0, ctx.currentTime + startTime + 0.015);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startTime + duration);

      osc.connect(gainNode);
      gainNode.connect(masterGain);

      osc.start(ctx.currentTime + startTime);
      osc.stop(ctx.currentTime + startTime + duration);
    };

    // The iconic "Streak Up" sound:
    // A rapid, bubbly, rising major arpeggio.
    // Progression: C5, E5, G5, C6
    
    // 1. Base warm plucky tones (sine waves)
    playPluck(523.25, 0.00, 0.4, "sine");    // C5
    playPluck(659.25, 0.08, 0.4, "sine");    // E5
    playPluck(783.99, 0.16, 0.4, "sine");    // G5
    playPluck(1046.50, 0.24, 0.8, "sine");   // C6 (Held slightly longer)

    // 2. Layered with bright high-end "sparkle" for the gamified UI feel (triangle)
    playPluck(1046.50, 0.00, 0.3, "triangle", true);  // C6
    playPluck(1318.51, 0.08, 0.3, "triangle", true);  // E6
    playPluck(1567.98, 0.16, 0.3, "triangle", true);  // G6
    playPluck(2093.00, 0.24, 0.8, "triangle", true);  // C7

  } catch {
    // Silently fail if audio can't play
  }
}
