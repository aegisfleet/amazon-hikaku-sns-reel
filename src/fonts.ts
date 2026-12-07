import {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';

let loaded: Promise<void> | null = null;

const loadFonts = (): Promise<void> => {
  if (!loaded) {
    const faces = [
      new FontFace(
        'M PLUS Rounded 1c',
        `url(${staticFile('fonts/MPLUSRounded1c-Regular.ttf')})`,
        {weight: '400'},
      ),
      new FontFace(
        'M PLUS Rounded 1c',
        `url(${staticFile('fonts/MPLUSRounded1c-Bold.ttf')})`,
        {weight: '700'},
      ),
      new FontFace(
        'M PLUS Rounded 1c',
        `url(${staticFile('fonts/MPLUSRounded1c-ExtraBold.ttf')})`,
        {weight: '800'},
      ),
    ];
    loaded = Promise.all(
      faces.map(async (face) => {
        const loadedFace = await face.load();
        document.fonts.add(loadedFace);
      }),
    ).then(() => undefined);
  }
  return loaded;
};

/** Blocks rendering until the bundled M PLUS Rounded 1c faces are ready. */
export const useLoadFonts = () => {
  const [handle] = useState(() => delayRender('Loading M PLUS Rounded 1c'));
  useEffect(() => {
    loadFonts()
      .then(() => continueRender(handle))
      .catch(() => continueRender(handle));
  }, [handle]);
};
