import Mux from '@mux/mux-node'

let muxVideoInstance: Mux['Video'] | null = null

export function getMuxVideo() {
  if (!muxVideoInstance) {
    const mux = new Mux(
      process.env.MUX_TOKEN_ID!,
      process.env.MUX_TOKEN_SECRET!,
    )
    muxVideoInstance = mux.Video
  }
  return muxVideoInstance
}
