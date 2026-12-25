import { defineConfig } from "vite";
import { appendDetail, hasDetail, detailReady } from "./crowd-build.mjs";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { MeshoptEncoder } from "meshoptimizer/encoder";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const extension = "EXT_meshopt_compression";
const align = (n) => (n + 3) & ~3;

// Keep vertex order, skin weights, morph targets, face order and every
// texture byte intact. INDICES avoids the cyclic rotation of TRIANGLES.
function pack(glb, detail) {
  const start = 20 + glb.readUInt32LE(12);
  const doc = JSON.parse(glb.toString("utf8", 20, start));
  if (doc.buffers.length !== 1 || doc.extensionsUsed?.includes(extension))
    return glb;
  const original = glb.subarray(start+8);
  const bin = detail ? appendDetail(doc, original) : original;
  const chunks = [];
  let size = 0,
    decoded = 0;
  const layouts = new Map();
  for (const a of doc.accessors) {
    const v = doc.bufferViews[a.bufferView];
    if (!v || a.sparse) continue;
    const stride = v.byteStride || v.byteLength / a.count;
    if (Number.isInteger(stride) && stride * a.count === v.byteLength)
      layouts.set(v, { stride, count: a.count });
  }
  for (const v of doc.bufferViews) {
    const { stride, count } = layouts.get(v) || {};
    const offset = v.byteOffset || 0;
    const raw = bin.subarray(offset, offset + v.byteLength);
    const mode = v.target === 34963 ? "INDICES" : "ATTRIBUTES";
    let bytes = raw;
    v.byteOffset = size;
    if (
      raw.length >= 512 &&
      (mode === "INDICES"
        ? [2, 4].includes(stride)
        : stride % 4 === 0 && stride <= 256)
    ) {
      const encoded = MeshoptEncoder.encodeGltfBuffer(raw, count, stride, mode);
      if (encoded.length + 192 < raw.length) {
        const restored = Buffer.alloc(raw.length);
        MeshoptDecoder.decodeGltfBuffer(restored, count, stride, encoded, mode);
        if (!raw.equals(restored)) throw Error("Non-lossless GLB encoding");
        bytes = encoded;
        v.extensions = {
          ...v.extensions,
          [extension]: {
            buffer: 0,
            byteOffset: size,
            byteLength: bytes.length,
            byteStride: stride,
            count,
            mode,
          },
        };
        v.buffer = 1;
        v.byteOffset = decoded;
        decoded += align(raw.length);
      }
    }
    chunks.push(bytes, Buffer.alloc(align(bytes.length) - bytes.length));
    size += align(bytes.length);
  }
  if (!decoded) return glb;
  doc.buffers[0].byteLength = size;
  doc.buffers.push({
    byteLength: decoded,
    extensions: { [extension]: { fallback: true } },
  });
  for (const k of ["extensionsUsed", "extensionsRequired"])
    (doc[k] ??= []).push(extension);
  const json = Buffer.from(JSON.stringify(doc));
  const header = Buffer.from(glb.subarray(0, 20));
  header.writeUInt32LE(28 + align(json.length) + size, 8);
  header.writeUInt32LE(align(json.length), 12);
  const binary = Buffer.from(glb.subarray(start, start + 8));
  binary.writeUInt32LE(size);
  const result = Buffer.concat([
    header,
    json,
    Buffer.alloc(align(json.length) - json.length, 32),
    binary,
    ...chunks,
  ]);
  return result.length < glb.length ? result : glb;
}

export default defineConfig({
  plugins: [
    {
      name: "distance-indices-dev",
      apply: "serve",
      configureServer(server) {
        const cache=new Map();
        server.middlewares.use(async (req,res,next)=>{
          const url=new URL(req.url,"http://localhost");
          const path=url.pathname;
          if(req.method!=="GET" || url.searchParams.has("url") || url.searchParams.has("import") ||
            !/^\/(cast|strays)\/[A-Za-z]+\.glb$/.test(path) || !hasDetail(basename(path)))return next();
          try {
            const source=await readFile("."+path);
            await Promise.all([detailReady,MeshoptEncoder.ready,MeshoptDecoder.ready]);
            if(!cache.get(path)?.source.equals(source)) cache.set(path,{source,body:pack(source,true)});
            const {body}=cache.get(path);
            res.setHeader("Content-Type","model/gltf-binary");
            res.setHeader("Content-Length",body.length);
            res.end(body);
          } catch(e) {next(e)}
        });
      },
    },
    {
      name: "lossless-models",
      apply: "build",
      enforce: "pre",
      async load(id) {
        if (!id.endsWith(".glb?url")) return;
        const path = id.slice(0, -4);
        await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready,detailReady]);
        const source = pack(await readFile(path),hasDetail(basename(path)));
        const ref = this.emitFile({
          type: "asset",
          name: basename(path),
          source,
        });
        return "export default import.meta.ROLLUP_FILE_URL_" + ref;
      },
      resolveFileUrl({ fileName }) {
        if (fileName.endsWith(".glb")) return JSON.stringify("/" + fileName);
      },
    },
  ],
});
