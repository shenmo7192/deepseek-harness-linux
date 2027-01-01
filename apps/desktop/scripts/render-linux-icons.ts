/**
 * Render the standard-size Linux hicolor icon set from `resources/icon.svg`.
 *
 * Desktop environments resolve icons by the standard `hicolor/<size>x<size>/apps`
 * directories; a single nonstandard bitmap (for example 1104 px) is ignored by
 * several icon themes and launchers. Each committed file is rasterized from the
 * vector source at its target size so small panels and large launchers both stay
 * crisp. Rerun `pnpm run render:linux-icons` in `apps/desktop` after changing the
 * vector source.
 */

import { mkdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

/** Freedesktop hicolor sizes bundled for Linux packages and desktop launchers. */
export const LINUX_ICON_SIZES = [16, 22, 24, 32, 36, 48, 64, 72, 96, 128, 192, 256, 512, 1024] as const

/** Vector source and committed output directory of the Linux icon set. */
export const LINUX_ICON_PATHS = {
  source: fileURLToPath(new URL('../resources/icon.svg', import.meta.url)),
  output: fileURLToPath(new URL('../resources/linux-icons', import.meta.url)),
} as const

/** Render one square PNG from the vector source at the requested pixel edge. */
export async function renderLinuxIcon(svg: Buffer, sourceEdge: number, size: number): Promise<Buffer> {
  return sharp(svg, { density: 72 * size / sourceEdge }).resize(size, size).png().toBuffer()
}

async function main(): Promise<void> {
  const svg = await readFile(LINUX_ICON_PATHS.source)
  const metadata = await sharp(svg).metadata()
  const sourceEdge = Math.max(metadata.width ?? 0, metadata.height ?? 0)
  if (sourceEdge === 0) throw new Error('linux icons: cannot read the vector source dimensions')
  await mkdir(LINUX_ICON_PATHS.output, { recursive: true })
  for (const size of LINUX_ICON_SIZES) {
    const file = resolve(LINUX_ICON_PATHS.output, `${size}x${size}.png`)
    await sharp(await renderLinuxIcon(svg, sourceEdge, size)).toFile(file)
  }
  console.info(`linux icons: wrote ${LINUX_ICON_SIZES.map(String).join(', ')} px PNGs to ${LINUX_ICON_PATHS.output}`)
}

if (process.argv[1] !== undefined && import.meta.filename === resolve(process.argv[1])) await main()
