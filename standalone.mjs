import { readFileSync, writeFileSync } from "node:fs";
const read = (file) => readFileSync("dist/" + file, "utf8");
const html = read("index.html")
  .replace(/<link rel="(?:manifest|apple-touch-icon|icon)"[^>]*>/g, "")
  .replace(
    /<script type="module" crossorigin src="\/(.*?)"><\/script>/,
    (_, file) =>
      '<script type="module">' +
      read(file)
        .replace(
          /\/assets\/[\w-]+\.glb/g,
          (path) =>
            "data:model/gltf-binary;base64," +
            readFileSync("dist" + path).toString("base64"),
        )
        .replace(
          /\/assets\/(after-rain|daybreak|nocturne|traffic|voices|kitchen|wind|rain|current|leaves)-[\w-]+\.mp3/g,
          (path) =>
            "data:audio/mpeg;base64," +
            readFileSync("dist" + path).toString("base64"),
        )
        .replace(
          /\/assets\/((?:Hachi|Mugi|Sumi)Face|radiance)-[\w-]+\.png/g,
          (path) =>
            "data:image/png;base64," +
            readFileSync("dist" + path).toString("base64"),
        )
        .replace(
          /\/assets\/[\w-]+\.jpg/g,
          (path) =>
            "data:image/jpeg;base64," +
            readFileSync("dist" + path).toString("base64"),
        )
        .replaceAll("</script>", "<\\/script>") +
      "</script>",
  )
  .replace(
    /<link rel="stylesheet" crossorigin href="\/(.*?)"\s*\/?>/,
    (_, file) =>
      "<style>" +
      read(file).replace(
        /\/assets\/title-[\w-]+\.jpg/g,
        (path) =>
          "data:image/jpeg;base64," +
          readFileSync("dist" + path).toString("base64"),
      ) +
      "</style>",
  );
writeFileSync("Caitsith.html", html);
