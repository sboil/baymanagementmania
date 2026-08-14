export class AssetLoader {
    constructor() {
        this.images = {};
        this.audio = {};
        this.total = 0;
        this.loaded = 0;
    }

    async loadImage(name, url) {
        this.total++;
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.src = url;
            img.onload = () => {
                this.images[name] = img;
                this.loaded++;
                resolve(img);
            };
            img.onerror = reject;
        });
    }

    async loadAudio(name, url) {
        this.total++;
        const audio = new Audio(url);
        audio.oncanplaythrough = () => {
            this.audio[name] = audio;
            this.loaded++;
        };
        this.audio[name] = audio;
        return audio;
    }

    getProgress() {
        return this.total === 0 ? 1 : this.loaded / this.total;
    }
}

export const assets = new AssetLoader();
