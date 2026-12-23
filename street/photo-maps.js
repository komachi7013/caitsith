import * as T from "three";
import asphalt from "./maps/aggregate.jpg";
import castwall from "./maps/castwall.jpg";
import oak from "./maps/oakgrain.jpg";
import patina from "./maps/oxidation.jpg";
import grass from "./maps/meadow.jpg";
import denim from "./maps/weave.jpg";

// Linear data packed by scripts/pack-surfaces.py. One sampler per finish.
const loader = new T.TextureLoader();
export const [aggregate, concrete, wood, steel, meadow, weave] =
  await Promise.all(
    [asphalt, castwall, oak, patina, grass, denim].map(async (url) => {
      const tile = await loader.loadAsync(url);
      tile.wrapS = tile.wrapT = T.RepeatWrapping;
      tile.anisotropy = 4;
      return tile;
    }),
  );

// Scale in metres, contrast, roughness variation and height in metres.
export function photoFinish(name) {
  if (/bitumen|asphalt/i.test(name)) return [aggregate, 1.6, 1.25, 0.58, 0.003];
  if (/concrete|abutment|plaster|stucco/i.test(name))
    return [concrete, 2.45, 1.05, 0.47, 0.0035];
  if (/oak|timber|walnut|cedar|pine/i.test(name))
    return [wood, 1.18, 1.24, 0.45, 0.0014];
  if (/steel|iron|gunmetal|zinc|oxide/i.test(name))
    return [steel, 1.38, 0.64, 0.73, 0.001];
  if (name === "Pasture") return [meadow, 2.67, 1.62, 0.39, 0.007];
  if (/linen|loom|kilim|^(Parka|Selvage|Workwear|Ochre|Wool|Rib)$/i.test(name))
    return [weave, 0.34, 0.73, 0.28, 0.00052];
}
