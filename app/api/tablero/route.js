import { loadBoard, publicError } from "../../../lib/board.mjs";

export const dynamic = "force-dynamic";

let inflight = null;

export async function GET() {
  try {
    if (!inflight) {
      inflight = loadBoard().finally(() => {
        inflight = null;
      });
    }
    const board = await inflight;
    return Response.json(board, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const safe = publicError(error);
    return Response.json({ error: safe.error }, { status: safe.status });
  }
}
