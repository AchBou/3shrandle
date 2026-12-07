import fs from 'node:fs/promises'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'

/**
 * Dev-only API used by the back-office (#/admin):
 *   GET  /api/game   -> src/data/game.json
 *   PUT  /api/game   -> overwrite game.json (and delete photos nobody uses anymore)
 *   POST /api/photo  -> { id, dataUrl } saved as public/friends/<id>.webp
 * `apply: 'serve'` means none of this exists in the GitHub Pages build.
 */
export function adminPlugin(): Plugin {
  let root = process.cwd()
  const gameFile = () => path.join(root, 'src/data/game.json')
  const photoDir = () => path.join(root, 'public/friends')

  const readBody = (req: IncomingMessage) =>
    new Promise<string>((resolve, reject) => {
      let data = ''
      req.on('data', (c) => (data += c))
      req.on('end', () => resolve(data))
      req.on('error', reject)
    })

  const send = (res: ServerResponse, status: number, body: unknown) => {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(body))
  }

  return {
    name: '3shrandle-admin',
    apply: 'serve',
    configResolved(cfg) {
      root = cfg.root
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0]
        try {
          if (url === '/api/game' && req.method === 'GET') {
            return send(res, 200, JSON.parse(await fs.readFile(gameFile(), 'utf8')))
          }
          if (url === '/api/game' && req.method === 'PUT') {
            const game = JSON.parse(await readBody(req))
            if (!Array.isArray(game.friends) || !Array.isArray(game.attributes) || !game.settings) {
              return send(res, 400, { error: 'Invalid game data' })
            }
            await fs.writeFile(gameFile(), JSON.stringify(game, null, 2) + '\n')
            // Remove photos of deleted friends.
            const used = new Set<string>(game.friends.map((f: { photo?: string }) => f.photo?.split('?')[0]?.replace(/^friends\//, '')))
            for (const file of await fs.readdir(photoDir()).catch(() => [] as string[])) {
              if (file.endsWith('.webp') && !used.has(file)) await fs.unlink(path.join(photoDir(), file))
            }
            return send(res, 200, { ok: true })
          }
          if (url === '/api/photo' && req.method === 'POST') {
            const { id, dataUrl } = JSON.parse(await readBody(req)) as { id: string; dataUrl: string }
            if (!/^[a-z0-9-]+$/.test(id)) return send(res, 400, { error: 'Invalid id' })
            const match = /^data:image\/webp;base64,(.+)$/.exec(dataUrl)
            if (!match) return send(res, 400, { error: 'Expected a webp data URL' })
            await fs.mkdir(photoDir(), { recursive: true })
            await fs.writeFile(path.join(photoDir(), `${id}.webp`), Buffer.from(match[1]!, 'base64'))
            return send(res, 200, { photo: `friends/${id}.webp?v=${Date.now()}` })
          }
        } catch (e) {
          return send(res, 500, { error: String(e) })
        }
        next()
      })
    },
  }
}
