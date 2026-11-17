// Lets plain `node` import the Lens's TypeScript modules unchanged.
//
// The Lens modules import each other WITHOUT a file extension
// (`import { Path } from "./SpareGeometry"`), which is what Lens Studio's
// compiler expects. Node (v24, type stripping on by default) resolves ESM
// specifiers literally and would not find "./SpareGeometry". This hook adds
// ".ts" to an extensionless relative import made from a .ts file, and
// nothing else. No dependencies; uses node's own module.registerHooks.
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    const fromTs = context.parentURL && context.parentURL.endsWith(".ts");
    const relative = specifier.startsWith("./") || specifier.startsWith("../");
    const last = specifier.split("/").pop();
    if (fromTs && relative && !last.includes(".")) {
      return nextResolve(specifier + ".ts", context);
    }
    return nextResolve(specifier, context);
  },
});
