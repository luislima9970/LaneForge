const effectsBaseUrl = "/effects";

export function getEffectAssetUrls(effectId: string) {
    const folder = `${effectsBaseUrl}/${encodeURIComponent(effectId)}`;

    return {
        sheetUrl: `${folder}/sheet.png`,
        animationUrl: `${folder}/animation.json`,
    };
}

