export const AVATARS = [
  'cat',
  'frog',
  'robot',
  'rocket',
  'ghost',
  'crown',
  'star',
  'dice',
] as const;

export type AvatarName = (typeof AVATARS)[number];

const ICONS = {
  cat: ['#......#', '##....##', '########', '########', '##.##.##', '########', '.######.', '..####..'],
  frog: ['.##..##.', '########', '########', '#.#..#.#', '########', '#.####.#', '.######.', '..#..#..'],
  robot: ['...##...', '.######.', '########', '#.#..#.#', '########', '#.#..#.#', '.######.', '..#..#..'],
  rocket: ['...##...', '..####..', '..#..#..', '..####..', '..####..', '.######.', '..#..#..', '..#..#..'],
  ghost: ['..####..', '.######.', '########', '##.##.##', '########', '########', '########', '##.##.##'],
  crown: ['#..##..#', '##.##.##', '########', '########', '########', '#.#..#.#', '########', '########'],
  star: ['...##...', '...##...', '.######.', '########', '.######.', '..####..', '.##..##.', '##....##'],
  dice: ['########', '#......#', '#.#..#.#', '#......#', '#......#', '#.#..#.#', '#......#', '########'],
  backspace: ['...##...', '..###...', '.######.', '########', '########', '.######.', '..###...', '...##...'],
  clock: ['..####..', '.#....#.', '#..#...#', '#..#...#', '#..###.#', '#......#', '.#....#.', '..####..'],
  play: ['##......', '####....', '######..', '########', '########', '######..', '####....', '##......'],
  plus: ['...##...', '...##...', '...##...', '########', '########', '...##...', '...##...', '...##...'],
  close: ['##....##', '.##..##.', '..####..', '...##...', '..####..', '.##..##.', '##....##', '........'],
  check: ['........', '.......#', '......##', '.....##.', '#...##..', '##.##...', '.###....', '..#.....'],
  caretRight: ['##......', '.##.....', '..##....', '...##...', '..##....', '.##.....', '##......', '........'],
  caretLeft: ['......##', '.....##.', '....##..', '...##...', '....##..', '.....##.', '......##', '........'],
  trophy: [
    '..########..',
    '.##########.',
    '##.######.##',
    '##.######.##',
    '##.######.##',
    '.##########.',
    '..########..',
    '...######...',
    '....####....',
    '.....##.....',
    '....####....',
    '..########..',
  ],
} as const;

export type IconName = keyof typeof ICONS;

export function avatarName(index: number): AvatarName {
  const safe = ((index % AVATARS.length) + AVATARS.length) % AVATARS.length;
  return AVATARS[safe];
}

interface PixelIconProps {
  name: IconName;
  size?: number;
  className?: string;
  title?: string;
}

export function PixelIcon({ name, size = 24, className = '', title }: PixelIconProps) {
  const rows: readonly string[] = ICONS[name];
  const cols = Math.max(...rows.map((row) => row.length));

  return (
    <svg
      className={`pixel-icon ${className}`}
      viewBox={`0 0 ${cols} ${rows.length}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      focusable="false"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {rows.flatMap((row, y) =>
        [...row].map((cell, x) =>
          cell === '#' ? (
            <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />
          ) : null,
        ),
      )}
    </svg>
  );
}
