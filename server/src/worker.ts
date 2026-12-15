import { httpServerHandler } from 'cloudflare:node';
import { env as cfEnv } from 'cloudflare:workers';
import { createApp } from './app.js';
import { setWorkerEnv } from './config/env.js';
import {
  createWorkerRequestMiddleware,
  type WorkerBindings,
} from './workerRuntime.js';

setWorkerEnv(cfEnv);

const app = createApp({
  beforeApi: createWorkerRequestMiddleware(() => cfEnv as WorkerBindings),
});
app.listen(4000);

const nodeHandler = httpServerHandler({ port: 4000 });

export default {
  async fetch(
    request: Request,
    workerEnv: WorkerBindings,
    ctx: ExecutionContext,
  ): Promise<Response> {
    setWorkerEnv(workerEnv);
    return nodeHandler.fetch(request, workerEnv, ctx);
  },
};
