// Split-flap lettering, as on an old airport board. Every tile turns through the alphabet until it reaches its letter.

const LETTERS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:/-²°×';

/** Replace the text of an element with tiles. The words stay readable for screen readers. */
export function createFlaps(element) {
  const text = element.textContent.trim();
  const spoken = Object.assign(document.createElement('span'), { className: 'visually-hidden', textContent: text });
  const board = Object.assign(document.createElement('span'), { className: 'flaps', ariaHidden: 'true' });
  const goal = [...text.toUpperCase()];
  const tiles = goal.map((letter) => { const tile = document.createElement('i'); tile.textContent = letter; board.append(tile); return tile; });
  element.replaceChildren(spoken, board);
  let timer = 0;
  return {
    /** Turn all tiles, starting after `delay` milliseconds. */
    run(delay = 0) {
      clearInterval(timer);
      let turn = -Math.round(delay / 55);
      timer = setInterval(() => {
        turn++;
        if (turn < 0) return;
        let busy = false;
        goal.forEach((letter, i) => {
          const left = 7 + (i % 5) * 2 + Math.floor(i / 2) - turn;
          if (left < 0) return;
          busy = true;
          const end = LETTERS.indexOf(letter);
          tiles[i].textContent = left === 0 || end < 0 ? letter : LETTERS[(end - left + LETTERS.length * 2) % LETTERS.length];
          tiles[i].className = left === 0 ? '' : left % 2 ? 'is-turning' : 'is-turning is-odd';
        });
        if (!busy) clearInterval(timer);
      }, 55);
    },
  };
}
