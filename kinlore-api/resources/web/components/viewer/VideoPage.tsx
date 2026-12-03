import { LoaderCircle, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { fileUrl, getPlayback, type Moment } from '../../api';
import { formatDuration } from '../../lib/date';

const CENTER_HIDE_MS = 1500;
const HLS_TYPE = 'application/vnd.apple.mpegurl';

/** Safari (and iOS browsers) play HLS themselves; the others need hls.js. */
const playsHlsNatively = (video: HTMLVideoElement) => video.canPlayType(HLS_TYPE) !== '';

type Props = {
    moment: Moment;
    onToggleChrome: () => void;
    /** Where the time bar and mute go: a slot at the top of the viewer's bottom bar (shown and hidden with it). */
    controlsSlot: HTMLElement | null;
};

/**
 * The video page that is on screen (only the current page has a player), ported from MomentVideoPlayer.tsx.
 * It asks for a fresh signed HLS link each time it opens (links expire after 6 hours), and again on "Try again" or
 * when hls.js reports a fatal network error. Safari plays HLS natively; other browsers use hls.js.
 */
export const VideoPage = ({ moment, onToggleChrome, controlsSlot }: Props) => {
    const { t } = useTranslation();
    const videoRef = useRef<HTMLVideoElement>(null);
    const [link, setLink] = useState<{ attempt: number; url: string | null; failed: boolean }>({ attempt: 0, url: null, failed: false });
    const [playFailed, setPlayFailed] = useState(false);
    const [playing, setPlaying] = useState(false);
    const [waiting, setWaiting] = useState(false);
    const [muted, setMuted] = useState(false);
    const [time, setTime] = useState(0);
    const [duration, setDuration] = useState(moment.duration ?? 0);
    const [centerFlash, setCenterFlash] = useState(false);
    const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    // One automatic new link after a fatal network error (an expired link); after that, "Try again" is the user's.
    const autoRetried = useRef(false);
    // hls.js is loaded only when a video plays; Media Source Extensions are what it needs.
    const [supported] = useState(() => playsHlsNatively(document.createElement('video')) || 'MediaSource' in window || 'ManagedMediaSource' in window);
    const playable = moment.video_status !== 'processing' && moment.video_status !== 'failed';

    useEffect(() => {
        if (!playable) return;
        let active = true;
        getPlayback(moment.id).then(
            ({ hls_url }) => active && setLink((current) => ({ ...current, url: hls_url })),
            () => active && setLink((current) => ({ ...current, failed: true })),
        );
        return () => {
            active = false;
        };
    }, [moment.id, playable, link.attempt]);

    const newLink = useCallback(() => {
        setPlayFailed(false);
        setLink((current) => ({ attempt: current.attempt + 1, url: null, failed: false }));
    }, []);

    useEffect(() => {
        const video = videoRef.current;
        if (!link.url || !video) return;
        const play = () => void video.play().catch(() => {}); // Autoplay can be refused: the play button stays.
        if (playsHlsNatively(video)) {
            video.src = link.url;
            play();
            return () => {
                video.removeAttribute('src');
                video.load();
            };
        }
        const url = link.url;
        let hls: { destroy: () => void } | null = null;
        let active = true;
        // A separate file: Safari and pages without video never download hls.js.
        import('hls.js').then(
            ({ default: Hls }) => {
                if (!active) return;
                if (!Hls.isSupported()) return setPlayFailed(true);
                const player = new Hls();
                hls = player;
                player.on(Hls.Events.ERROR, (_event, data) => {
                    if (!data.fatal) return;
                    if (data.type === Hls.ErrorTypes.NETWORK_ERROR && !autoRetried.current) {
                        autoRetried.current = true;
                        newLink();
                    } else {
                        setPlayFailed(true);
                    }
                });
                player.loadSource(url);
                player.attachMedia(video);
                play();
            },
            () => active && setPlayFailed(true),
        );
        return () => {
            active = false;
            hls?.destroy();
        };
    }, [link.url, newLink]);

    useEffect(() => () => {
        if (hideTimer.current) clearTimeout(hideTimer.current);
    }, []);

    const flashCenter = () => {
        setCenterFlash(true);
        if (hideTimer.current) clearTimeout(hideTimer.current);
        hideTimer.current = setTimeout(() => setCenterFlash(false), CENTER_HIDE_MS);
    };

    const failed = link.failed || playFailed || !supported;
    const canPlay = !!link.url && !failed;
    const centerVisible = canPlay && !waiting && (!playing || centerFlash);

    const togglePlay = () => {
        const video = videoRef.current;
        if (!video) return;
        if (video.paused) {
            // At the end, play starts again from the beginning.
            if (video.ended) video.currentTime = 0;
            void video.play().catch(() => {});
        } else {
            video.pause();
        }
        flashCenter();
    };

    const toggleMute = () => {
        const video = videoRef.current;
        if (video) video.muted = !video.muted;
    };

    // A click on the video shows or hides the bars, and plays or pauses only when the centre button shows.
    const onAreaClick = () => {
        onToggleChrome();
        if (!canPlay) return;
        if (centerVisible) togglePlay();
        else flashCenter();
    };

    const retry = () => {
        autoRetried.current = false;
        newLink();
    };

    const message = (body: ReactNode) => (
        <div role="status" className="flex flex-col items-center gap-2 rounded-lg bg-overlay-scrim px-4 py-3 text-center text-on-media">
            {body}
        </div>
    );

    return (
        <div className="absolute inset-0 bg-media-canvas">
            <video
                ref={videoRef}
                poster={fileUrl(moment.id, 'medium')}
                playsInline
                aria-label={moment.description || t('tile.type.video')}
                className="h-full w-full object-contain"
                onClick={onAreaClick}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onWaiting={() => setWaiting(true)}
                onPlaying={() => setWaiting(false)}
                onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
                onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
                onDurationChange={(event) => {
                    const loaded = event.currentTarget.duration;
                    if (Number.isFinite(loaded) && loaded > 0) setDuration(loaded);
                }}
                onError={() => link.url && setPlayFailed(true)}
            />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
                <div className="pointer-events-auto">
                    {moment.video_status === 'processing' ? (
                        message(
                            <>
                                <p className="text-body">{t('viewer.video.processingTitle')}</p>
                                <p className="text-caption">{t('viewer.video.processingBody')}</p>
                            </>,
                        )
                    ) : moment.video_status === 'failed' ? (
                        message(<p className="text-body">{t('viewer.video.failed')}</p>)
                    ) : failed ? (
                        message(
                            <>
                                <p className="text-body">{t('viewer.video.playFailed')}</p>
                                <button
                                    type="button"
                                    onClick={retry}
                                    className="min-h-11 rounded-pill bg-surface px-4 text-callout text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-media"
                                >
                                    {t('common.tryAgain')}
                                </button>
                            </>,
                        )
                    ) : !link.url || waiting ? (
                        <LoaderCircle role="status" aria-label={t('viewer.video.loading')} size={40} className="animate-spin text-on-media motion-reduce:animate-none" />
                    ) : (
                        // Always in the page, so the keyboard can reach it; it shows while paused, after a click, or with focus.
                        <button
                            type="button"
                            onClick={togglePlay}
                            aria-label={playing ? t('viewer.video.pause') : t('viewer.video.play')}
                            className={`flex size-[72px] items-center justify-center rounded-full border border-on-media/20 bg-media-canvas/55 text-on-media transition-opacity duration-200 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-media ${centerVisible ? 'opacity-100' : 'opacity-0'}`}
                        >
                            {playing ? <Pause size={30} fill="currentColor" aria-hidden /> : <Play size={30} fill="currentColor" className="ml-[3px]" aria-hidden />}
                        </button>
                    )}
                </div>
            </div>
            {canPlay && controlsSlot
                ? createPortal(
                      <div className="flex items-center gap-2 rounded-pill bg-overlay-scrim pl-4 text-on-media">
                          <span className="text-caption tabular-nums">{formatDuration(time)}</span>
                          <input
                              type="range"
                              min={0}
                              max={Math.max(duration, 0)}
                              step="any"
                              value={Math.min(time, duration)}
                              onChange={(event) => {
                                  const video = videoRef.current;
                                  if (video) video.currentTime = Number(event.target.value);
                              }}
                              aria-label={t('viewer.video.position')}
                              aria-valuetext={t('viewer.video.positionValue', { current: formatDuration(time), total: formatDuration(duration) })}
                              className="h-11 min-w-0 flex-1 cursor-pointer accent-on-media"
                          />
                          <span className="text-caption tabular-nums">{formatDuration(duration)}</span>
                          <button
                              type="button"
                              onClick={toggleMute}
                              aria-label={muted ? t('viewer.video.unmute') : t('viewer.video.mute')}
                              className="flex size-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-on-media"
                          >
                              {muted ? <VolumeX size={22} aria-hidden /> : <Volume2 size={22} aria-hidden />}
                          </button>
                      </div>,
                      controlsSlot,
                  )
                : null}
        </div>
    );
};
