// usage: node dump_clone.js <clone dir>  -> prints the clone's data tables as JSON
const fs = require("fs"), path = require("path"), vm = require("vm");
const dir = process.argv[2], ctx = { window: {} }; vm.createContext(ctx);
for (const f of ["config", "ranks", "weapons", "armor", "enemies", "items"]) vm.runInContext(fs.readFileSync(path.join(dir, "data", f + ".js"), "utf8"), ctx);
process.stdout.write(JSON.stringify(ctx.window.TL_DATA));
