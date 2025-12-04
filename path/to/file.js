// ... existing code ...

export const ReplayComposition = ({ replayData, prefetchedAvatarUrl }) => {
    const frame = useCurrentFrame();
    const { fps, durationInFrames } = useVideoConfig();

    if (!replayData || !replayData.frames || replayData.frames.length < 2) {
        return <AbsoluteFill style={{ backgroundColor: '#1a1a2e', color: 'white', justifyContent: 'center', alignItems: 'center' }}>Loading replay...</AbsoluteFill>;
    }

    const { frames, config } = replayData;
    const { currentUser } = config;
    const startTime = frames[0].timestamp;
    const gameEndTime = frames[frames.length - 1].timestamp;
    const gameEndFrame = Math.ceil(((gameEndTime - startTime) / 1000) * 30);

    const currentTimestamp = startTime + (frame / 30) * 1000;

    let frameIndex;
    if (frame < gameEndFrame) {
         frameIndex = frames.findIndex(f => f.timestamp >= currentTimestamp);
         if (frameIndex === -1) frameIndex = frames.length - 1; // Should not happen before gameEndFrame
    } else {
        frameIndex = frames.length - 1; // Freeze on the last frame
    }

    const currentFrameData = frames[frameIndex];
    const score = currentFrameData.score;
    const level = currentFrameData.level || 1;
    // isGameOver is true only on the very last frame of the game recording
    const isGameOver = frameIndex === frames.length - 1 && !currentFrameData.success;

    const showEndScreen = frame >= gameEndFrame;
    const isDuringEndScreen = frame >= gameEndFrame && frame < gameEndFrame + 90;

    // Filter for successful tap frames to generate audio cues
    const successFrames = frames.filter(f => f.success);

    // Background Music Volume Calculation
    const MAX_VOLUME = 0.3;
    const FADE_DURATION_FRAMES = 15 * fps;

    let musicVolume;

    if (durationInFrames <= 2 * FADE_DURATION_FRAMES) {
        // Short video, just fade in to the middle and out
        const midPoint = durationInFrames / 2;
        musicVolume = interpolate(
            frame,
            [0, midPoint, durationInFrames],
            [0, MAX_VOLUME, 0],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
        );
    } else {
        // Longer video, fade in, hold, fade out
        musicVolume = interpolate(
            frame,
            [0, FADE_DURATION_FRAMES, durationInFrames - FADE_DURATION_FRAMES, durationInFrames],
            [0, MAX_VOLUME, MAX_VOLUME, 0],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
        );
    }

    return (
        <AbsoluteFill style={{ backgroundColor: '#1a1a2e' }}>
            <StarfieldBackground />

            {/* Game Score (visible during gameplay) */}
            <AbsoluteFill style={{ padding: '20px', justifyContent: 'flex-start', alignItems: 'flex-start' }}>
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    width: '100%',
                    alignItems: 'center'
                }}>
                    {/* Top Left: PFP */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Avatar user={config.currentUser} prefetchedAvatarUrl={prefetchedAvatarUrl} />
                    </div>

                    {/* Top Right: Score (Number of taps) */}
                    <div style={{
                        fontSize: '40px',
                        fontWeight: 'bold',
                        color: 'white',
                        fontFamily: 'Arial, sans-serif',
                        textShadow: '0 2px 4px rgba(0,0,0,0.5)'
                    }}>
                        {score}
                    </div>
                </div>
            </AbsoluteFill>

            {/* Game Canvas */}
            <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
                <LevelDisplay key={`level-${level}`} level={level} isVisible={!showEndScreen || isDuringEndScreen} />
                <div style={{ width: '90%', height: 'auto', aspectRatio: '1 / 1' }}>
                    <GameCanvas frameData={currentFrameData} config={config} />
                </div>
            </AbsoluteFill>

            {/* End Screen Overlay */}
            {showEndScreen && <EndScreenOverlay score={score} level={level} user={currentUser} isGameOver={isGameOver} prefetchedAvatarUrl={prefetchedAvatarUrl} />}

            {/* Audio Effects & Music */}
            <Audio src={"/Infinite Orbit - Track 1 (Extended 2) - Sonauto.ogg"} volume={musicVolume} loop />
            <Audio src={"/start_sound.mp3"} volume={0.5} />

            {successFrames.map((f, i) => {
                const frameForAudio = Math.round(((f.timestamp - startTime) / 1000) * 30);
                // Play only if the success happens before the game ends
                if (frameForAudio < gameEndFrame) {
                   return (
                     <Sequence key={`success-${i}`} from={frameForAudio}>
                        <Audio src={"/success.mp3"} />
                     </Sequence>
                   );
                }
                return null;
            })}

            {isGameOver && (
                <Sequence from={gameEndFrame -1}>
                    <Audio src={"/fail.mp3"} />
                </Sequence>
            )}

        </AbsoluteFill>
    );
};

// ... existing code ...