const jsonCache = {};

async function getJson(url) {
    if (jsonCache[url])
        return jsonCache[url];

    jsonCache[url] = await fetch(url).then(r => r.ok ? r.json() : {}).catch(() => ({}));

    return jsonCache[url];
}

const fullscreen = (() => {
    const doc = document;
    const docEl = doc.documentElement;

    const { req, exit, el } = [
        { req: docEl.requestFullscreen, exit: doc.exitFullscreen, el: () => doc.fullscreenElement },
        { req: docEl.mozRequestFullScreen, exit: doc.mozCancelFullScreen, el: () => doc.mozFullScreenElement },
        { req: docEl.webkitRequestFullscreen, exit: doc.webkitExitFullscreen, el: () => doc.webkitFullscreenElement },
        { req: docEl.msRequestFullscreen, exit: doc.msExitFullscreen, el: () => doc.msFullscreenElement }
    ].find(api => api.req);

    return () => el() ? exit.call(doc) : req.call(docEl);
})();

const AudioUtils = {
    _isAudioFading: {},
    _audioFadeRafs: {},

    pause(audio, dur = 0.3) {
        if (this._isAudioFading[audio.id]) return;
        this._isAudioFading[audio.id] = true;

        dur *= 1000;

        const startVol = audio.volume;
        const start = performance.now();

        const fade = (time) => {
            const progress = Math.max(Math.min((time - start) / dur, 1), 0);

            audio.volume = startVol * (1 - progress);

            if (progress < 1) {
                this._audioFadeRafs[audio.id] = requestAnimationFrame(fade);
            } else {
                audio.pause();
                audio.volume = startVol;
                this._isAudioFading[audio.id] = false;
            }
        };

        this._audioFadeRafs[audio.id] = requestAnimationFrame(fade);
    },

    play(audio) {
        cancelAnimationFrame(this._audioFadeRafs[audio.id]);
        this._isAudioFading[audio.id] = false;
        audio.volume = audio.getAttribute("data-vol");
        audio.play();
    },

    crossfade(track1, track2, dur = 0.3) {
        dur *= 1000;

        const start = performance.now();
        const oldVol = track1.volume;
        const targetVol = track2.volume;

        track2.volume = 0;
        track2.play();

        return new Promise(resolve => {
            const fade = (time) => {
                const progress = Math.max(Math.min((time - start) / dur, 1), 0);

                track1.volume = oldVol * (1 - progress);
                track2.volume = targetVol * progress;

                if (progress < 1) {
                    requestAnimationFrame(fade);
                    return;
                }

                track1.pause();
                track1.volume = oldVol;
                track2.volume = targetVol;

                resolve();
            };

            requestAnimationFrame(fade);
        });
    }
};

export { jsonCache, getJson, fullscreen, AudioUtils };